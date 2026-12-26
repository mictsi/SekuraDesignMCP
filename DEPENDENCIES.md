# Dependency baseline for Sekura 3.3.1

The direct dependency versions and Node 26 requirement carry forward from 3.2.3.
On 26 December 2026 the lockfile moved the transitive Hono dependency from
4.13.24 to 4.13.28 within the existing MCP SDK range. The full `npm audit`
then reported zero vulnerabilities. The direct dependency review below
records when those packages were last selected.

Reviewed on **10 December 2026**. Use `npm ci` to reproduce this release's
`package-lock.json`. Registry metadata was checked for all 23 direct packages.

## Selection policy

- Use each package's latest stable release; exclude prereleases.
- Use **Node 26 only**, at least **26.15.0** and below 27. Docker and `.nvmrc`
  pin 26.15.0, CI and release jobs use 26, and Node typings track 26.
- Keep related runtime/compiler packages aligned, including Angular 22.3.3,
  Vue and its SFC compiler, and React with React DOM.
- Update transitive packages through supported parent ranges. No forced
  overrides are needed. Unchanged direct versions were already latest.

Node 26 (Lithium) is active LTS. The pinned release is the latest Node 26 release
on the review date and includes the current upstream security fixes. See the
[Node release schedule](https://nodejs.org/en/about/previous-releases) and
[26.15.0 release notes](https://nodejs.org/en/blog/release/v26.15.0).
Angular 22 is the latest stable major; see its
[support schedule](https://angular.dev/reference/releases).

## Security review

The previous tree had one critical affected package: cross-spawn. The updated
lockfile resolves it to **7.1.2**, fixing the Windows command/argument injection
advisories:

- [Batch-file command injection](https://github.com/advisories/GHSA-ghv9-86vm-4v8m)
- [Backslash/quote argument injection](https://github.com/advisories/GHSA-m6qr-m48x-3xhh)
- [Command-name injection](https://github.com/advisories/GHSA-w3gc-668g-rf8f)

The full updated dependency tree reports **zero npm audit vulnerabilities**.
This describes the npm audit result, not private GitHub alert inventories that
the connected GitHub tool cannot read.

## Direct package versions

| Package | Previous resolved | 3.2.3 resolved | Channel |
|---|---|---|---|
| `@modelcontextprotocol/sdk` | `1.32.2` | `1.32.2` | Stable |
| `express` | `5.3.0` | `5.3.0` | Stable |
| `parse5` | `8.1.0` | `8.1.1` | Stable |
| `zod` | `4.6.7` | `4.6.7` | Stable |
| `@angular/common` | `21.2.26` | `22.3.3` | Stable |
| `@angular/compiler` | `21.2.26` | `22.3.3` | Stable |
| `@angular/core` | `21.2.26` | `22.3.3` | Stable |
| `@angular/platform-browser` | `21.2.26` | `22.3.3` | Stable |
| `@angular/platform-server` | `21.2.26` | `22.3.3` | Stable |
| `@figma/plugin-typings` | `1.142.0` | `1.143.0` | Stable |
| `@types/express` | `5.0.6` | `5.0.6` | Stable |
| `@types/node` | `24.19.2` | `26.6.12` | Node 26 types |
| `@types/react` | `19.3.0` | `19.3.3` | Stable |
| `@types/react-dom` | `19.3.0` | `19.3.0` | Stable |
| `@vue/compiler-sfc` | `3.5.45` | `3.5.47` | Stable |
| `axe-core` | `4.14.0` | `4.14.1` | Stable |
| `esbuild` | `0.28.2` | `0.28.2` | Stable |
| `playwright-core` | `1.65.0` | `1.66.0` | Stable |
| `react` | `19.3.1` | `19.3.1` | Stable |
| `react-dom` | `19.3.1` | `19.3.1` | Stable |
| `svelte` | `5.57.3` | `5.60.2` | Stable |
| `typescript` | `7.0.2` | `7.0.2` | Stable |
| `vue` | `3.5.45` | `3.5.47` | Stable |

Metadata was read from `https://registry.npmjs.org/<package>` using each
package's `dist-tags.latest`. `npm outdated` should have no remaining entries.

## Apply the runtime update

Use `nvm install && nvm use` before installing source dependencies. The local
launcher rejects other Node majors and older patches than `.nvmrc`.
Rebuild and recreate containers to replace their runtime:

```bash
docker compose build --pull
docker compose up -d --force-recreate
docker compose exec sekura-design-mcp node --version
```

The last command should report `v26.15.0`. Published application images must
also be rebuilt; source changes do not replace already running containers.

## Consumer toolchains

The repository's TypeScript 7 compiler builds its server, controllers and
framework-recipe fixtures. It does **not** prescribe the compiler version for
every consuming framework application. In particular, Angular 22 applications
must use the TypeScript range in the
[Angular compatibility matrix](https://angular.dev/reference/versions):
TypeScript 6.0, below 6.1. The repository checks Angular template parsing, TypeScript recipe wrappers and
an actual Angular server render plus browser hydration. It does not run a full
Angular `ngc` application build for every generated recipe.

Generated `@sekura/behaviours` remains dependency-free. Generated `@sekura/react`
keeps its existing supported React peer range; its build and browser checks use
the selected React release above. Both artifacts take their package version from
the root package manifest.

The 11 remaining GitHub Actions used by CI and release workflows were checked against
their upstream releases on 10 December 2026. Existing major-version references
already select the current stable major; no action-version changes were needed.
The 3.1 update moved `actions/setup-dotnet` from v4 to
[v6](https://github.com/actions/setup-dotnet/releases/tag/v6.0.0). The .NET
validation target remains the LTS 10.0 line. Hosted GitHub runners satisfy the
updated action runtime; self-hosted runners must meet the action's documented
runner requirements.

## Reproduce and review an update

```bash
nvm install
nvm use
npm ci
npm run build
npm run check:deps
npm ls --all
npm audit
```

`check:deps` rejects prerelease dependencies in declarations and the lockfile,
checks the Node-26-only runtime and reviewed Angular stable line, and checks runtime/action
references. Runtime Node checks exclude `@types/node` metadata; type packages do
not add a runtime major to the supported-node matrix. It is an offline policy gate; it does not query upstream to certify
that versions are still the newest. Recheck the official support schedules before
changing its explicit LTS window.

After dependency updates, install the browser revisions required by the resolved
Playwright package, then run `npm run verify` with the .NET 10 SDK and browser
system libraries available. The lockfile, package declarations, runtime pins and
generated release assets belong in the same reviewed change.
