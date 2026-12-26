#!/usr/bin/env bash
#
# Sekura Design System — task runner.
#
#   ./run.sh build          Compile, emit CSS, build the sample, build the image
#   ./run.sh start          Start the MCP server and the sample site
#   ./run.sh start-build    Build, then start  (alias: startandbuild)
#   ./run.sh stop           Stop everything
#   ./run.sh restart        Stop, then start
#   ./run.sh logs [target]  Follow logs
#   ./run.sh build --image  Container only — needs Docker and nothing else
#   ./run.sh status         What is running, and whether it is healthy
#   ./run.sh verify         Run every build gate
#   ./run.sh clean          Remove build output, container and image
#
# Runs the MCP server in Docker when Docker is available and falls back to a
# local Node process when it is not, so the script works the same either way.

set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")"

# ------------------------------------------------------------------ #
# Configuration — override any of these from the environment.
# ------------------------------------------------------------------ #
# Version comes from package.json so the tag cannot drift.
SEKURA_VERSION="$(node -p "require('./package.json').version" 2>/dev/null || echo latest)"
IMAGE="${SEKURA_IMAGE:-sekura-design-mcp:${SEKURA_VERSION}}"
CONTAINER="${SEKURA_CONTAINER:-sekura-design-mcp}"
# Settings come from .env, which is gitignored. Copy .env.example to start.
# Anything already exported wins, so `SEKURA_PORT=9000 ./run.sh start` still
# works for a one-off without editing the file.
ENV_FILE="${SEKURA_ENV_FILE:-.env}"
if [[ -f "$ENV_FILE" ]]; then
  while IFS= read -r line || [[ -n "$line" ]]; do
    [[ "$line" =~ ^[[:space:]]*# ]] && continue
    [[ "$line" =~ ^[[:space:]]*$ ]] && continue
    [[ "$line" != *=* ]] && continue
    key="${line%%=*}"; key="${key//[[:space:]]/}"
    val="${line#*=}"
    # Only set what the caller has not already exported.
    [[ -n "${!key+x}" ]] && continue
    # NODE_ENV=production makes npm omit devDependencies, so exporting it here
    # would strip the compiler out of the next install and break the build with
    # a "tsc: not found" that points nowhere near the cause. The container gets
    # it from the Dockerfile, which is where it belongs.
    # Printed with printf rather than warn(): this loader runs before the
    # output helpers are defined, and calling one here would abort the script
    # on the very line meant to keep it working.
    if [[ "$key" == "NODE_ENV" ]]; then
      printf '    Ignoring NODE_ENV from %s — it would make npm skip devDependencies.\n' "$ENV_FILE" >&2
      continue
    fi
    # Strip one layer of surrounding quotes, if present.
    val="${val%\"}"; val="${val#\"}"; val="${val%\'}"; val="${val#\'}"
    export "$key=$val"
  done < "$ENV_FILE"
fi

MCP_PORT="${SEKURA_PORT:-8080}"
# Publishing under a path. BASE_PATH is where the server listens; EXTERNAL_URL is
# what it puts in generated links. See README, "Publishing under a path".
BASE_PATH="${SEKURA_BASE_PATH:-}"
EXTERNAL_URL="${SEKURA_EXTERNAL_URL:-}"
# Normalised once: leading slash, no trailing slash, empty for the root.
BASE_PATH="$(printf '%s' "$BASE_PATH" | sed -E 's#/+$##; s#^([^/])#/\1#')"
[[ "$BASE_PATH" == "/" ]] && BASE_PATH=""

RUN_DIR=".run"
LOCAL_PID="$RUN_DIR/mcp.pid"
LOCAL_LOG="$RUN_DIR/mcp.log"

# ------------------------------------------------------------------ #
# Output
# ------------------------------------------------------------------ #
if [[ -t 1 && -z "${NO_COLOR:-}" ]]; then
  BOLD=$'\033[1m'; DIM=$'\033[2m'; RED=$'\033[31m'; GREEN=$'\033[32m'
  YELLOW=$'\033[33m'; BLUE=$'\033[34m'; RESET=$'\033[0m'
else
  BOLD=""; DIM=""; RED=""; GREEN=""; YELLOW=""; BLUE=""; RESET=""
fi

step() { printf '%s\n' "${BLUE}${BOLD}==>${RESET} ${BOLD}$*${RESET}"; }
info() { printf '    %s\n' "$*"; }
ok()   { printf '    %s%s%s\n' "$GREEN" "$*" "$RESET"; }
warn() { printf '    %s%s%s\n' "$YELLOW" "$*" "$RESET"; }
die()  { printf '%s\n' "${RED}${BOLD}error:${RESET} $*" >&2; exit 1; }

# ------------------------------------------------------------------ #
# Environment probing
# ------------------------------------------------------------------ #
have_docker() { command -v docker >/dev/null 2>&1 && docker info >/dev/null 2>&1; }

need_node() {
  command -v node >/dev/null 2>&1 || die "node is not installed."
  node <<'NODE' || die "Node $(cat .nvmrc) or newer on the same major is required (found $(node -v))."
const fs = require('node:fs');
const [requiredMajor, requiredMinor, requiredPatch] = fs.readFileSync('.nvmrc', 'utf8').trim().split('.').map(Number);
const [major, minor, patch] = process.versions.node.split('.').map(Number);
process.exit(major === requiredMajor && (minor > requiredMinor || (minor === requiredMinor && patch >= requiredPatch)) ? 0 : 1);
NODE
}

deps_match_lock() {
  node <<'NODE'
const fs = require('node:fs');
const lock = JSON.parse(fs.readFileSync('package-lock.json', 'utf8'));
for (const [path, entry] of Object.entries(lock.packages)) {
  if (!path || !entry.version) continue;
  let actual;
  try {
    actual = JSON.parse(fs.readFileSync(`${path}/package.json`, 'utf8')).version;
  } catch {
    // npm legitimately omits optional packages for other CPUs and platforms.
    if (entry.optional) continue;
    process.exit(1);
  }
  if (actual !== entry.version) process.exit(1);
}
NODE
}

need_deps() {
  # A compiler can still be present after the lockfile changes. Check the
  # installed tree, including transitive updates such as Dependabot's Hono.
  if [[ -d node_modules && -x node_modules/.bin/tsc ]] && deps_match_lock; then
    return 0
  fi
  if [[ -d node_modules ]]; then
    warn "Dependencies differ from package-lock.json — reinstalling."
  else
    step "Installing dependencies"
  fi
  NODE_ENV=development npm ci --include=dev
  deps_match_lock || die "Install finished but dependencies do not match package-lock.json."
}

install_browsers() {
  step "Installing matching browser engines"
  # Use the locked Playwright CLI; npx playwright can fetch a different release.
  if node node_modules/playwright-core/cli.js install chromium firefox webkit >"$RUN_DIR/playwright-install.log" 2>&1; then
    ok "Chromium, Firefox and WebKit ready"
  else
    tail -n 30 "$RUN_DIR/playwright-install.log" | sed 's/^/    /'
    die "Browser install failed. See $RUN_DIR/playwright-install.log."
  fi
}

# True when the named container exists in any state.
container_exists() {
  [[ -n "$(docker ps -aq -f "name=^${CONTAINER}$" 2>/dev/null)" ]]
}
container_running() {
  [[ -n "$(docker ps -q -f "name=^${CONTAINER}$" 2>/dev/null)" ]]
}
image_exists() {
  [[ -n "$(docker images -q "$IMAGE" 2>/dev/null)" ]]
}

# True when a pid file points at a live process.
pid_alive() {
  local file="$1"
  [[ -f "$file" ]] || return 1
  local pid
  pid="$(cat "$file" 2>/dev/null || true)"
  [[ -n "$pid" ]] && kill -0 "$pid" 2>/dev/null
}

stop_pidfile() {
  local file="$1" label="$2"
  if pid_alive "$file"; then
    local pid; pid="$(cat "$file")"
    kill "$pid" 2>/dev/null || true
    # Give it a moment to shut down cleanly before insisting.
    for _ in $(seq 1 20); do
      kill -0 "$pid" 2>/dev/null || break
      sleep 0.1
    done
    kill -9 "$pid" 2>/dev/null || true
    ok "Stopped $label (pid $pid)"
  else
    info "$label was not running"
  fi
  rm -f "$file"
}

wait_for_http() {
  local url="$1" label="$2" tries="${3:-40}"
  for _ in $(seq 1 "$tries"); do
    if curl -fsS -o /dev/null "$url" 2>/dev/null; then return 0; fi
    sleep 0.25
  done
  return 1
}

port_in_use() {
  local port="$1"
  curl -fsS -o /dev/null --max-time 1 "http://127.0.0.1:${port}/" 2>/dev/null
}

# Launch a fully detached background process and record its pid.
#
# All three streams are redirected and the process is put in its own session.
# Without that it inherits the caller's stdout, which keeps the pipe open —
# so a CI job or tool invoking `run.sh start` hangs or gets a stray exit code
# even though the server came up fine.
spawn_detached() {
  local pidfile="$1" logfile="$2"; shift 2
  if command -v setsid >/dev/null 2>&1; then
    setsid "$@" >"$logfile" 2>&1 </dev/null &
  else
    nohup "$@" >"$logfile" 2>&1 </dev/null &
  fi
  echo $! >"$pidfile"
  disown 2>/dev/null || true
}

# ------------------------------------------------------------------ #
# Commands
# ------------------------------------------------------------------ #

build_image() {
  mkdir -p "$RUN_DIR"
  step "Building the Docker image"
  info "Self-contained: it compiles and runs its own gates inside the image."
  # docker writes its progress to stderr, so capture both streams and only
  # surface them if the build actually fails.
  if docker build -t "$IMAGE" . >"$RUN_DIR/docker-build.log" 2>&1; then
    ok "Built $IMAGE ($(docker images "$IMAGE" --format '{{.Size}}'))"
  else
    printf '\n%s\n' "${RED}Docker build failed:${RESET}"
    tail -n 40 "$RUN_DIR/docker-build.log" | sed 's/^/    /'
    die "See $RUN_DIR/docker-build.log for the full output."
  fi
}

cmd_build() {
  # --image       Build only the container. Needs Docker and nothing else — no
  #               Node, no TypeScript, no browser. The Dockerfile compiles and
  #               runs its own gates inside the image, so the host toolchain is
  #               not involved at all.
  # --no-browser  Everything except the checks that drive a real browser. Those
  #               are the only reason Playwright is needed; the rest of the
  #               build does not touch it.
  local image_only="no" skip_browser="no"
  while [[ $# -gt 0 ]]; do
    case "$1" in
      --image|--image-only|--docker)  image_only="yes" ;;
      --no-browser|--skip-browser)    skip_browser="yes" ;;
      *) die "Unknown option for build: $1 (try --image or --no-browser)" ;;
    esac
    shift
  done

  if [[ "$image_only" == "yes" ]]; then
    have_docker || die "--image needs Docker, and Docker is not available."
    build_image
    printf '\n%sImage built.%s Run %s./run.sh start%s\n' "$GREEN$BOLD" "$RESET" "$BOLD" "$RESET"
    return 0
  fi

  need_node
  need_deps
  mkdir -p "$RUN_DIR"
  if [[ "$skip_browser" != "yes" ]]; then install_browsers; fi

  step "Compiling TypeScript"
  npm run --silent build
  ok "dist/ written"

  step "Running build gates"
  # Gates, not reports: a palette that breaks a declared WCAG pairing, or a
  # stylesheet with a structural error, must not produce an artefact. Both
  # scripts exit non-zero on failure, and `set -e` stops the build.
  node dist/scripts/test-color.js | sed -n -E '/passed|✗/s/^/    /p'
  node dist/scripts/audit-contrast.js \
    | sed -n -E '/^(PASS|FAIL)|^All |pairings failed/s/^/    /p'
  node dist/scripts/lint-css.js \
    | sed -n -E '/^All |issue\(s\)|^  \[/s/^/    /p'
  node dist/scripts/smoke.js | sed -n -E '/passed|failed/s/^/    /p'
  node dist/scripts/test-mcp.js
  node dist/scripts/test-integration.js | sed -n -E '/passed|failed/s/^/    /p'
  node src/scripts/test-request.mjs | sed -n -E '/passed|failed/s/^/    /p'

  step "Building the behaviour package"
  # Framework-agnostic keyboard and ARIA implementations. Zero dependencies.
  npx tsc -p tsconfig.behaviours.json
  node dist/scripts/build-behaviours.js | sed -n -E '/iife.min|Zero dep/s/^ */    /p'

  npm run --silent test:compatibility

  if [[ "$skip_browser" == "yes" ]]; then
    warn "Skipped the behaviour contracts (--no-browser)."
  else
    step "Testing behaviour contracts"
    # Real key presses against a real DOM. This is what stops the specification
    # and the implementation drifting apart. The only step that needs a browser,
    # along with the RTL check below.
    node dist/scripts/test-behaviours.js | sed -n -E '/passed|✗/s/^/    /p'
  fi

  step "Emitting stylesheets"
  npm run --silent emit:css | sed -n -E '/sekura\.css|Wrote/s/^ */    /p'

  step "Building the native React package"
  npm run --silent build:react

  if [[ "$skip_browser" == "yes" ]]; then
    warn "Skipped the design-tool kit (--no-browser; its CSS capture uses Chromium)."
  else
    step "Building the design-tool kit"
    npm run --silent build:design-kit
  fi

  step "Building the documentation site"
  # Generated from the design system's own data, so the docs cannot drift from
  # the system they document. Consumes the stylesheet just emitted, not a stale
  # copy.
  node dist/scripts/build-site.js | sed -n -E '/^Built /s/^/    /p'
  node dist/scripts/verify-sample.js | sed -n -E '/^All |error\(s\)|^  ✗/s/^/    /p'
  if [[ "$skip_browser" == "yes" ]]; then
    warn "Skipped the RTL regression (--no-browser)."
  else
    node dist/scripts/test-rtl.js | sed -n -E '/passed|✗/s/^/    /p'
    npm run --silent test:browsers | sed -n -E '/Cross-browser workflows:|failed/s/^/    /p'
    npm run --silent test:design
    npm run --silent test:redesign
    npm run --silent test:completion
    npm run --silent test:navigation
    npm run --silent test:review
  fi

  if have_docker; then
    build_image
  else
    warn "Docker is unavailable — skipped the image build."
    warn "'start' will fall back to running the server with Node."
  fi

  printf '\n%sBuild complete.%s Run %s./run.sh start%s\n' "$GREEN$BOLD" "$RESET" "$BOLD" "$RESET"
}

# Why the health probe failed, in the order worth checking. "did not become
# healthy" on its own is not something anyone can act on.
diagnose_unhealthy() {
  local url="$1" source="$2"
  printf '    %sProbed:%s %s\n' "$BOLD" "$RESET" "$url"

  if printf '%s' "$source" | grep -qE 'listening on http://(127\.|localhost|\[?::1)'; then
    printf '    %sHOST is a loopback address.%s\n' "$YELLOW$BOLD" "$RESET"
    printf '    A published port forwards to the container external interface, and a\n'
    printf '    loopback address is not on it — so nothing on the host can connect, even\n'
    printf '    though the container own health check passes and Docker reports it\n'
    printf '    healthy. Set HOST=0.0.0.0 in %s unless you use --network host.\n' "$ENV_FILE"
    return
  fi

  local banner_path
  banner_path="$(printf '%s' "$source" | sed -n 's|.*listening on http://[^/]*\(/[^ ]*\)/mcp.*|\1|p' | head -1)"
  if [[ -n "$banner_path" && "$banner_path" != "$BASE_PATH" ]]; then
    printf '    %sPath mismatch: server is under %s, probe used %s.%s\n' \
      "$YELLOW$BOLD" "$banner_path" "${BASE_PATH:-/}" "$RESET"
    printf '    SEKURA_BASE_PATH disagrees between the server and this script.\n'
    return
  fi

  printf '    Things worth checking:\n'
  printf '      - HOST must be 0.0.0.0 in a container, not a loopback address\n'
  printf '      - SEKURA_PORT (published) must map to PORT (internal, 8080)\n'
  printf '      - nothing else already holds port %s\n' "$MCP_PORT"
}

start_mcp_docker() {
  if container_running; then
    info "MCP server already running"
    return 0
  fi
  # A stopped container with the old config would silently ignore new settings.
  container_exists && docker rm -f "$CONTAINER" >/dev/null 2>&1 || true

  image_exists || die "Image $IMAGE not found. Run: ./run.sh build"

  # The whole file goes in, rather than re-listing settings here where they
  # would drift from .env.example.
  local env_args=()
  [[ -f "$ENV_FILE" ]] && env_args+=(--env-file "$ENV_FILE")

  docker run -d \
    --name "$CONTAINER" \
    --restart unless-stopped \
    -p "${MCP_PORT}:8080" \
    "${env_args[@]}" \
    -e SEKURA_BASE_PATH="${BASE_PATH:-/}" \
    -e SEKURA_EXTERNAL_URL="$EXTERNAL_URL" \
    "$IMAGE" >/dev/null

  if wait_for_http "http://127.0.0.1:${MCP_PORT}${BASE_PATH}/health" "MCP server"; then
    ok "MCP server  http://localhost:${MCP_PORT}${BASE_PATH}/mcp   (Docker)"
  else
    printf '\n%s\n' "${RED}MCP server did not become healthy.${RESET}"
    local logs
    logs="$(docker logs --tail 30 "$CONTAINER" 2>&1 || true)"
    printf '%s\n' "$logs" | sed 's/^/    /'
    printf '\n'
    diagnose_unhealthy "http://127.0.0.1:${MCP_PORT}${BASE_PATH}/health" "$logs"
    die "Startup failed."
  fi
}

start_mcp_local() {
  if pid_alive "$LOCAL_PID"; then
    info "MCP server already running"
    return 0
  fi
  need_node
  [[ -f dist/index.js ]] || die "dist/ is missing. Run: ./run.sh build"

  mkdir -p "$RUN_DIR"
  SEKURA_MCP_TRANSPORT=http PORT="$MCP_PORT" \
  SEKURA_BASE_PATH="${BASE_PATH:-/}" SEKURA_EXTERNAL_URL="$EXTERNAL_URL" \
    spawn_detached "$LOCAL_PID" "$LOCAL_LOG" node dist/index.js

  if wait_for_http "http://127.0.0.1:${MCP_PORT}${BASE_PATH}/health" "MCP server"; then
    ok "MCP server  http://localhost:${MCP_PORT}${BASE_PATH}/mcp   (Node, pid $(cat "$LOCAL_PID"))"
  else
    printf '\n%s\n' "${RED}MCP server did not become healthy.${RESET}"
    local logs
    logs="$(tail -n 30 "$LOCAL_LOG" 2>/dev/null || true)"
    printf '%s\n' "$logs" | sed 's/^/    /'
    printf '\n'
    diagnose_unhealthy "http://127.0.0.1:${MCP_PORT}${BASE_PATH}/health" "$logs"
    stop_pidfile "$LOCAL_PID" "MCP server"
    die "Startup failed."
  fi
}

# Kept for `./run.sh sample`: a standalone docs server on its own port, for
# iterating on the site without the MCP server running. `./run.sh start` no
# longer launches it — the server publishes /docs on its own port, and a second
# copy on 4173 is both a duplicate and a contradiction of "one port, one path".

cmd_start() {
  mkdir -p "$RUN_DIR"
  step "Starting"

  if have_docker; then
    start_mcp_docker
  else
    warn "Docker unavailable — starting the MCP server with Node instead."
    start_mcp_local
  fi

  cat <<EOF

${BOLD}Ready.${RESET}

  MCP endpoint   ${BOLD}http://localhost:${MCP_PORT}${BASE_PATH}/mcp${RESET}
  Health         http://localhost:${MCP_PORT}${BASE_PATH}/health
  Manifest       http://localhost:${MCP_PORT}${BASE_PATH}/manifest.json
  Tokens (CSS)   http://localhost:${MCP_PORT}${BASE_PATH}/tokens.css
  Stylesheet     http://localhost:${MCP_PORT}${BASE_PATH}/css/sekura.css
  Documentation  ${BOLD}http://localhost:${MCP_PORT}${BASE_PATH}/docs/${RESET}

  Connect a client:
    ${DIM}claude mcp add --transport http sekura-design http://localhost:${MCP_PORT}${BASE_PATH}/mcp${RESET}

  Publish under a path:
    ${DIM}SEKURA_BASE_PATH=/design-system ./run.sh start${RESET}

  ${DIM}./run.sh logs${RESET}    follow logs
  ${DIM}./run.sh status${RESET}  check health
  ${DIM}./run.sh stop${RESET}    stop everything
EOF
}

cmd_stop() {
  step "Stopping"

  if have_docker && container_exists; then
    docker rm -f "$CONTAINER" >/dev/null 2>&1 || true
    ok "Stopped and removed container $CONTAINER"
  else
    stop_pidfile "$LOCAL_PID" "MCP server"
  fi

  ok "All stopped"
}

cmd_restart() {
  cmd_stop
  printf '\n'
  cmd_start
}

cmd_logs() {
  local target="${1:-all}"
  local follow="-f"
  [[ "${2:-}" == "--no-follow" || "${1:-}" == "--no-follow" ]] && follow=""
  [[ "${1:-}" == "--no-follow" ]] && target="all"

  case "$target" in
    server|mcp|all)
      local hint=""
      [[ -n "$follow" ]] && hint=" (Ctrl+C to stop)"
      if have_docker && container_exists; then
        step "Container logs${hint}"
        exec docker logs ${follow} --tail 100 "$CONTAINER"
      elif [[ -f "$LOCAL_LOG" ]]; then
        step "MCP server logs${hint}"
        exec tail ${follow} -n 100 "$LOCAL_LOG"
      else
        die "Nothing is running. Start it with: ./run.sh start"
      fi
      ;;
    *)
      die "Unknown log target '$target'. Use: server | sample"
      ;;
  esac
}

cmd_status() {
  step "Status"

  # --- MCP server ---
  local running="no" where="-"
  if have_docker && container_running; then
    running="yes"; where="Docker ($CONTAINER)"
  elif pid_alive "$LOCAL_PID"; then
    running="yes"; where="Node (pid $(cat "$LOCAL_PID"))"
  fi

  if [[ "$running" == "yes" ]]; then
    ok "MCP server   running — $where"
    local health
    health="$(curl -fsS --max-time 3 "http://127.0.0.1:${MCP_PORT}${BASE_PATH}/health" 2>/dev/null || true)"
    if [[ -n "$health" ]]; then
      # /health re-runs the contrast audit, so this is a real check rather than
      # just "the process is up".
      if command -v node >/dev/null 2>&1; then
        node -e '
          let d; try { d = JSON.parse(process.argv[1]); } catch { process.exit(0); }
          const c = d.contentCounts || {};
          console.log("    status        " + d.status);
          console.log("    content       " + c.components + " components, " + c.foundations +
                      " foundations, " + c.patterns + " patterns, " + c.layouts + " layouts");
          console.log("    tokens        " + c.semanticTokens + " across " + c.themes + " themes");
          console.log("    contrast      " + (d.contrastAudit.passing
                        ? "all declared pairings satisfied"
                        : d.contrastAudit.failures + " FAILING"));
        ' "$health"
      fi
    else
      warn "  health endpoint did not respond"
    fi
  else
    info "MCP server   not running"
  fi

  # --- Artefacts ---
  printf '\n'
  [[ -d dist ]]          && ok "dist/         built"          || info "dist/         missing"
  [[ -d dist-css ]]      && ok "dist-css/     built"          || info "dist-css/     missing"
  [[ -d dist-js ]]       && ok "dist-js/      built"          || info "dist-js/      missing"
  [[ -d dist-react ]]    && ok "dist-react/   built"          || info "dist-react/   missing"
  [[ -d dist-design-kit ]] && ok "design kit    built"        || info "design kit    missing"
  [[ -f sample/index.html ]] && ok "sample/       built"      || info "sample/       missing"
  if have_docker; then
    if image_exists; then
      ok "image         $IMAGE ($(docker images "$IMAGE" --format '{{.Size}}'))"
    else
      info "image         not built"
    fi
  fi
}

cmd_verify() {
  need_node
  need_deps
  step "Running every gate"
  npm run --silent verify
}

cmd_clean() {
  local assume_yes="no" deep="no"
  for arg in "$@"; do
    case "$arg" in
      -y|--yes) assume_yes="yes" ;;
      --all|--deep) deep="yes" ;;
      *) die "Unknown option for clean: $arg" ;;
    esac
  done

  printf '%s\n' "${BOLD}This will remove:${RESET}"
  info "running container and the $IMAGE image"
  info "dist/  dist-css/  dist-js/  dist-react/  dist-design-kit/  .run/"
  info "generated documentation pages (sample/*.html and sample/assets/sekura.css)"
  [[ "$deep" == "yes" ]] && warn "node_modules/ and package-lock.json  (--all)"
  printf '\n'
  info "Source is untouched: src/, sample/pages/, sample/assets/{app,docs,icons}"
  printf '\n'

  if [[ "$assume_yes" != "yes" ]]; then
    read -r -p "Continue? [y/N] " reply
    [[ "$reply" =~ ^[Yy]$ ]] || { info "Cancelled."; exit 0; }
  fi

  step "Cleaning"

  if have_docker; then
    container_exists && docker rm -f "$CONTAINER" >/dev/null 2>&1 && ok "Removed container" || true
    image_exists && docker rmi -f "$IMAGE" >/dev/null 2>&1 && ok "Removed image" || true
  fi

  stop_pidfile "$LOCAL_PID" "MCP server" >/dev/null 2>&1 || true

  rm -rf dist dist-css dist-js dist-react dist-design-kit "$RUN_DIR"
  ok "Removed build output and .run/"

  # Only the generated pages — the fragments they are built from stay.
  rm -f sample/*.html sample/assets/sekura.css
  ok "Removed generated documentation output"

  if [[ "$deep" == "yes" ]]; then
    rm -rf node_modules package-lock.json
    ok "Removed node_modules/ and package-lock.json"
  fi

  printf '\n%sClean.%s Rebuild with %s./run.sh build%s\n' "$GREEN$BOLD" "$RESET" "$BOLD" "$RESET"
}

cmd_help() {
  cat <<EOF
${BOLD}Sekura Design System${RESET} — task runner

${BOLD}USAGE${RESET}
  ./run.sh <command> [options]

${BOLD}COMMANDS${RESET}
  ${BOLD}build${RESET} [options]    Compile, run gates, emit CSS, build the docs and the image
    ${DIM}--image${RESET}            Only the container. Needs Docker and nothing else
    ${DIM}--no-browser${RESET}       Skip browser tests and the design-tool kit
  ${BOLD}start${RESET}              Start the server — MCP, health and docs on one port
  ${BOLD}start-build${RESET}        Build, then start          ${DIM}(alias: startandbuild, bs)${RESET}
  ${BOLD}restart${RESET}            Stop, then start
  ${BOLD}stop${RESET}               Stop the server
  ${BOLD}logs${RESET}               Follow the server log
  ${BOLD}status${RESET}             What is running, plus a live contrast-audit check
  ${BOLD}verify${RESET}             Run every gate without starting anything
  ${BOLD}clean${RESET} [-y] [--all] Remove build output, container and image
  ${BOLD}help${RESET}               This message

${BOLD}OPTIONS${RESET}
  clean -y, --yes      Skip the confirmation prompt
  clean --all          Also remove node_modules/ and package-lock.json
  logs --no-follow     Print recent logs and exit

${BOLD}ENVIRONMENT${RESET}
  Settings are read from ${BOLD}.env${RESET} — copy .env.example to start. Anything already
  exported wins, so SEKURA_PORT=9000 ./run.sh start works without editing it.

  SEKURA_PORT          Published port           ${DIM}(host side, default 8080)${RESET}
  SEKURA_IMAGE         Docker image tag         ${DIM}(default sekura-design-mcp:<package.json version>)${RESET}
  SEKURA_CONTAINER     Container name           ${DIM}(default sekura-design-mcp)${RESET}
  NO_COLOR             Disable coloured output

${BOLD}EXAMPLES${RESET}
  ./run.sh start-build           ${DIM}# first run: build everything and start${RESET}
  ./run.sh logs sample           ${DIM}# follow the sample site log${RESET}
  SEKURA_PORT=9000 ./run.sh start
  ./run.sh clean --all -y

The MCP server runs in Docker when Docker is available, and falls back to a
local Node process when it is not.
EOF
}

# ------------------------------------------------------------------ #
# Dispatch
# ------------------------------------------------------------------ #
main() {
  local cmd="${1:-help}"
  shift || true

  case "$cmd" in
    build)                          cmd_build "$@" ;;
    start)                          cmd_start "$@" ;;
    start-build|startandbuild|start_and_build|buildstart|bs)
                                    cmd_build "$@"; printf '\n'; cmd_start ;;
    restart)                        cmd_restart "$@" ;;
    stop)                           cmd_stop "$@" ;;
    logs|log)                       cmd_logs "$@" ;;
    status|ps)                      cmd_status "$@" ;;
    verify|check|test)              cmd_verify "$@" ;;
    clean)                          cmd_clean "$@" ;;
    help|-h|--help)                 cmd_help ;;
    *)
      printf '%s\n\n' "${RED}Unknown command: $cmd${RESET}" >&2
      cmd_help >&2
      exit 1
      ;;
  esac
}

main "$@"
