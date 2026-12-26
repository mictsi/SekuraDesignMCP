# Changelog

All notable changes are recorded here. This project follows
[Semantic Versioning](https://semver.org/).

The version in `package.json` is the single source of truth — the server, the
documentation site, the behaviours bundle and the container tag all derive from
it, and `npm run check:version` fails the build if a literal drifts back in.

## [3.3.1] — 2026-12-26

- Keep date ranges, segmented labels, field hints, status messages and action rows readable at narrow widths. Correct invalid and disabled styles, broken images and preview links.
- Connect component previews to local actions, including keyboard menus, file downloads, undo, validation, pagination, retries and slow loading. Separate preview notifications from application notifications.
- Preserve focus during responsive grid changes and asynchronous updates. Fix recovery, validation and state transitions across the ten application examples, grid, workbench, form lab and product workflows.
- Test the 103 component pages in the review suite. Exercise 97 live previews at two widths with four themes and three densities. Check the six page-level scaffolds as markup.
- Add a tagged 3.3.0 compatibility baseline and MCP migration path. Update the transitive Hono dependency to 4.13.28.

## [3.3.0] — 2026-12-26

- Document searchable form choices, live filtering and ownership in UI copy across the site and MCP. Try the owner and reviewer fields in the form lab and refine project results while the filters stay open.
- Repair nested theme text and surfaces, focus, selection, progress, disabled controls, terminal copy and syntax colors. Expand the contrast contract to 113 pairs per theme.
- Align controls, labels, descriptions, actions and feedback. Keep project tables usable on small screens with labelled cards and visible record actions.
- Add seven grid components and 25 product components, including time-zone scheduling, document tools, background jobs and review of AI-generated drafts.
- Connect the project examples across pages, add recoverable bulk actions, saved views, sign-in verification and scoped open items.
- Publish layout CSS, correct component classes and dependencies, expose design guidance through MCP and add migration support for v3.2.x.
- Expand React and Figma coverage to 13 families. Add browser, contrast, modular CSS and workflow checks to the verification pipeline.

## [3.2.3] — 2026-12-10

- Update every direct dependency to its latest stable release, including Angular 22.3.3, parse5, Figma typings, React typings, Vue, Svelte, axe-core and Playwright. Refresh transitive dependencies, resolving the cross-spawn Windows injection advisories.
- Require Node 26 only: pin Docker and `.nvmrc` to 26.15.0 LTS, align Node types and the local launcher, and run CI/release jobs exclusively on Node 26. Document the runtime and Angular toolchain upgrade.
- Wait for responsive media-query updates before checking mobile actions in the latest WebKit regression tests.
- Remove GitHub Pages deployment and its dedicated site upload from the release workflow. Keep the verified documentation archive and container-served documentation.

## [3.2.2] — 2026-11-06

- Refresh all npm dependencies within the supported release lines, including the MCP SDK, parse5, Angular 21 LTS, Vue, Svelte and Playwright. Keep related compiler/runtime declarations aligned.
- Resolve the body-parser denial-of-service advisory with 2.4.0 and four fast-uri advisories with 3.1.9 through supported parent ranges; no overrides required.
- Update all Docker stages and `.nvmrc` to Node 24.22.2 LTS, retaining the CVE-2026-111497 fix introduced in 24.22.1. Compose refreshes pinned base images during builds.
- Update dependency and migration documentation for the security maintenance release.

## [3.2.1] — 2026-10-18

- Remove default Workspace identity from example navigation, headings, breadcrumbs, onboarding and runtime updates; retain compatible URLs, IDs and saved-data keys.
- Strengthen MCP identity guidance and warn when old Workspace labels appear in markup. Add coverage for generated examples and runtime navigation.

- Add identity cleanup to the upgrade documentation and every MCP migration path, including runtime checks and compatibility guidance for existing applications.

## [3.2.0] — 2026-10-17

### Reliability and interaction

- Separate editable numeric/date drafts from valid committed values; parse locale
  grouping, decimal separators and localized digits without silently committing
  malformed text. Share date/range bounds across typed, calendar and programmatic
  updates, render disabled-date reasons as text and deliver one change callback
  per accepted calendar action.
- Make strict tag suggestions keyboard-operable, reject disabled tabs/segments,
  put calendar Escape and cleanup in the shared overlay stack, and preserve
  focused/hovered toast content with a FIFO overflow queue and one paused timer.
  The samples use the same toast controller as consuming applications.
- Keep theme choices and controls synchronized when device storage is unavailable.
  Filter token contents links and the current-section marker with visible content.
- Bound markup validation input, tree and naming work; improve static accessible
  name checks and return explicit incomplete-validation errors. Composite alpha
  backgrounds over a disclosed backdrop for contrast checks.

### Product, samples and design handoff

- Give the Workspace a dedicated application frame, scoped page search, a fixed
  desktop Pages rail and responsive modal navigation. Group secondary mobile
  document actions and preserve visible focus when resizing. Navigation keeps
  **no width controls**, handles, reset buttons or remembered user widths.
- Lead component pages with examples and separate API maturity, implementation,
  native framework support and design-kit coverage. Theme/density and applicable
  disabled-state previews update copyable markup. Stable markup links,
  find-in-page revelation where supported and print output expose the reference.
- Add task entry points, product-focused Settings copy, an editing/commitment
  pattern, consistent announcement urgency and permission-discoverability guidance.
  Form lab compares conflicting drafts and checks uncertain save acknowledgments
  before an explicit retry.
- Add `DESIGN-HANDOFF.md`, generated design-kit coverage/field-order metadata and
  the audit-to-implementation mapping in `SYSTEM-REVIEW-3.2.0.md`. Figma fields
  keep label → hint → control → error in resting and invalid variants.

### Developer and delivery contracts

- Move Angular enhancement to `afterNextRender`; add real Angular SSR/hydration
  and .NET Blazor Server lifecycle fixtures. Add `defineAutoEnhanceElement()` for
  DOM-owned Blazor cleanup, and share complete ID-reference scoping across recipes
  and runtime. Preserve the existing enhancement/disposal APIs.
- Ship actual normal/minified CommonJS behavior bundles and correct normal/min
  type declarations. Test the packed and installed artifact in ESM and CJS
  consumers. Align the additional Angular test dependencies on the existing LTS
  patch; retain the reviewed Node LTS and stable-package baseline.
- Resolve release tags to one existing commit; reuse verified site/packages,
  build the image from those artifacts, probe the exact multi-platform candidate
  digest and promote it only after the image checks. Release policy fixtures are
  local checks; live Actions and image publication remain release execution.
- Distinguish Node type-package metadata from runtimes exercised in CI.

### HTTP and export upgrade notes

- Local HTTP now defaults to loopback. Proxy trust defaults off; explicit peer
  lists, Host/Origin allowlists and external-URL configuration define the request
  boundary. Docker keeps its explicit all-interface container binding. Read
  `MIGRATION.md` and the updated `.env.example` before redeploying.
- Resolve artifacts from the installed package or an explicit absolute root.
  Stable asset URLs revalidate. Health returns 503 when required CSS/behavior
  artifacts are absent or a declared contrast pair fails. Generated HTTP
  scaffolds point at fetchable stylesheet and behavior paths.
- Share exact emitted CSS scale names across discovery, exports, lint and docs;
  correct the existing skip-link/loading-overlay token typos. Include missing
  alpha primitives in DTCG/Figma exports. DTCG uses 2025.10 structured values and
  explicitly projects minimum fluid type sizes with the original CSS retained.
  Native exports state their partial/uncompiled scope.
- Add v3.1.0/v3.1.x migration discovery and a recorded 3.1 public-name baseline;
  retain v2 and v3.0 paths, earlier resource aliases and rollback guidance. The
  source patch applies to GitHub main commit `115375177e0aff5e8dbadf39bdb55d0b10948f2c`.

## 3.1.0 — 2026-10-17

### Navigation and samples

- Group the documentation sidebar by the existing component categories, render
  nested branches recursively, open the exact current path and retain visible
  search with category context on mobile.
- Remove navigation width inputs, reset controls and remembered-width behavior
  entirely. Navigation uses the system width token; mobile drawer and navigation
  open/close controls remain.
- Scope responsive drawer CSS to `sk-side-nav--drawer`; keep local Settings
  navigation in flow. Add working collapsed-rail expansion and breadcrumb
  overflow recipes with native links.
- Add opt-in owned submenus to `createMenu`, with desktop cascade, mobile
  drilldown/Back, RTL keys, focusable `aria-disabled` commands, a shared active
  dismissal stack and focus handoff before application command callbacks.
- Add opt-in tree navigation with stable IDs, independent current-route state,
  label activation, chevron disclosure, loaded-node filter/restore/reveal and
  cancelable pending expansion. Preserve legacy selection and tri-state modes.
- Update the workspace Pages drawer, detail Share/Export flow, Settings sections
  and canonical component examples. Regenerate matching sample assets.
- Use zero-duration transitions for reduced motion so submenu panel visibility
  and focus return settle synchronously, including the mobile Back action.
- Include the visible keyboard hint in the search button's accessible name.
  Let sample comparison controls wrap as whole controls and reserve room for
  complete action labels. Align native input line metrics with padding in
  Firefox while preserving automatic height and enlarged-text growth.

### MCP, compatibility and release tooling

- Add `hierarchical-navigation`, `action-submenus` and `navigation-tree` patterns
  through the existing MCP tools. Preserve reference-recipe framework output.
- Expose optional runtime purpose, state ownership, conditional requirements,
  identity and capabilities in parsed component/behavior responses. Validate
  sidebar behavior only when its markup uses the relevant feature.
- Add separate v2 and v3.0 upgrade paths, optional migration source selection,
  new migration resources and a public-name baseline captured from the v3.0.0
  tag. Preserve existing tools, required inputs and migration resource addresses.
- Add navigation regression tests to npm verification, CI and `run.sh build`.
- Refresh dependencies to verified LTS releases where a project provides an LTS
  track, and latest stable releases otherwise; record the decision in
  `DEPENDENCIES.md`. Pin the default Node runtime/container to 24.22.0 LTS.

Migration actions: add the explicit primary-drawer modifier, remove width UI,
update skip-disabled menu expectations and delayed command-focus workarounds.
Submenus and route activation are additive opt-ins. Read `MIGRATION.md` before
replacing application assets; public-name retention is not a claim that every
consumer override or interaction assumption is unchanged.

## 3.0.3 — 2026-10-06

- Explicitly make Navigation width controls, width/collapse preferences and Workspace UI optional in MCP prompts, foundations, sidebar contracts and migration guidance.
- Preserve application-specific names and intentional existing features when adopting the shared navigation design.

## 3.0.2 — 2026-10-03

- Verify standalone sidebar recipes against the docs menu across themes, RTL, keyboard expansion, guide lines and current-page indicators.
- Expose responsive drawer setup and route-state responsibilities through the sidebar MCP contract and migration guidance.

## 3.0.1 — 2026-10-03

- Distinguish nested navigation, expanded branches, current pages and open items; add working component navigation and remove redundant Sekura Workspace text.

- Keep datalist and combobox indicators visible at rest; reopen focused comboboxes on click.
- Put explanations below labels and above controls; share four field tracks and retain errors below controls.
- Define wrapping header text, action and form groups across CSS, React, examples and MCP guidance.

- Align grouped filter buttons with input controls, preserve hint and label tracks, and demonstrate responsive action groups in the project example and MCP recipes.

## 3.0.0 — 2026-10-02

- Promote the package to 3.0.0 and regenerate versioned artifacts.
- Update migration guidance and examples for the stable release and renamed branch.

## 3.0.0-alpha.0 — 2026-10-02

- Promote all 71 component specifications to stable and remove beta labels; retain the v3 alpha package version and the separate manual acceptance record.
- Expose complete behavior declarations, lifecycle contracts, component metadata and migration behavior through MCP tools, searchable records and packaged resources. Add exhaustive MCP coverage checks.
- Update dependencies to latest stable releases and supported LTS lines (Node 24.21.0, Angular 21.2.25); retain the Node 22 compatibility floor.

- Replace curved inset selection rails with consistent 4px leading accents across side navigation, tree rows, table selection, combobox options, command results and documentation section navigation, including RTL and forced colors.
- Complete the ten beta implementations: reusable command palette, async and multi-select comboboxes, exact/range sliders, tri-state lazy trees, robust upload retries, and documented workspace/timeline states.
- Add advanced workbench examples, explicit controller/data boundaries and cross-browser completion regressions to verify, CI and run.sh build.

- Align search, filter and native date controls; add shared field rows, explicit alignment guidance and cross-browser geometry checks.
- Use rectangular badges with 4px corners and deeper neutral charcoal dark surfaces.

- Redesign the shared palette, typography, shell, controls and overlays around a compact neutral workspace and continuous document canvas.
- Preserve the v2 integration names; add a compatibility contract check, optional v2 geometry bridge and phased migration plan.
- Add document canvas, content header, activity list and save-state compositions, a document workspace example, and refresh every existing example.
- Add persistent desktop navigation collapse and width preferences in the sample shell. Modal drawers now make their background inert.
- Keep application-specific editors, publication, authorization and collaboration outside the design system.

## Unreleased — 2026-09-26

- Scope the project list's density control to its table, connect table spacing to density tokens, protect row targets, and document the three modes with table examples.
- Merge the open Dependabot updates for Zod, Hono and development dependencies, then refresh all direct packages to current stable releases within the supported Node LTS line.
- Make `run.sh build` reinstall stale lockfile dependencies, install browser revisions from the locked Playwright CLI, and build the React and design-tool packages.
- Make `run.sh build --no-browser` skip browser-dependent checks and CSS capture while preserving the remaining build gates.
- Update the Node release-policy guidance for the forthcoming change to its odd/even schedule.

## 2.1.0 — 2026-09-06

- Add structured MCP recipes, event contracts and the `validate_integration` tool for dependencies, markup and initialization.
- Add a versioned native React package for six controls and a CSS-derived Figma starter library with 216 editable variants.
- Add the form-composition lab with translated labels, delayed validation, dependent fields, permissions and a real local HTTP adapter demonstrating cancellation, errors and conflicts.
- Verify representative workflows in Chromium, Firefox and WebKit; document manual assistive-technology and design-tool acceptance separately.
- Fix RTL overflow from overspecified button hit areas and position checkbox/radio input hit targets within their labels.
- Merge verified Zod 4.5.4 and install browser binaries through the locked Playwright CLI.

## What counts as a breaking change

A **major** bump is required for any of these, because each silently breaks
consuming code rather than failing loudly:

- Renaming or removing a **semantic token**.
- Renaming or removing a **component class**.
- Changing a component's **keyboard model** or ARIA contract.
- Removing an MCP **tool**, or changing a tool's required arguments.
- Changing the **focus ring** treatment or the **spacing scale**.

Changing a **primitive value** is a minor bump: the semantic layer absorbs it and
the contrast audit proves nothing regressed.

---

## [Unreleased]

## [2.0.0] — 2026-09-06

### Breaking changes

- Accordion headers now all participate in the Tab sequence; arrows remain supplementary.
- Generated framework outputs preserve native reference markup and lifecycle cleanup instead of generic prop wrappers. Except for React Button, callers customize reference markup and application outcomes. Regenerate and adapt integrations; see `DESIGN-REVIEW.md`.
- Control padding follows density consistently. Number steppers sit side by side; review custom sizing overrides.

### Fixed

- All 18 findings in `DESIGN-AUDIT.md`: framework output, shared demo behavior, filtered selection, busy activation, slider synchronization, responsive layouts, size modifiers, tooltips, disclosures, teardown, floating positioning, example workflows, clipboard failures and sign-in focus.
- Keyboard theme/density changes now apply. Dialog close callbacks fire once; initially open drawers have matching controller state. All-page accessibility scanning found and fixed an unnamed home link and invalid definition-list placeholder.

### Added

- Implementation/dependency metadata through MCP and a versioned component manifest; support matrix and component workbench.
- Single-selection tree and upload controllers; local project/task CRUD, export and undo; three-step onboarding, persisted preferences, profile-photo preview and password-recovery demonstration.
- Compile/typecheck gates for all generated framework recipes, real React consumer mounts, all-page mobile geometry and light/dark accessibility scans, action and lifecycle regressions.
- Developer verification requires Chromium and the .NET 10 SDK for Razor compilation. No backend transport is implied by the examples.

### Previously unreleased

### Changed

- **Examples rewritten.** The six example pages demonstrated a DNS product,
  which meant a designer had to learn DNS before they could read the design
  system. They now demonstrate a team project workspace — an archetype every
  designer has built — and three new ones were added:
  - **Loading, empty & error** — the four states every screen has beyond the one
    in the mockup, including the three empty states that are routinely given the
    same copy, and `disabled` vs `aria-disabled` side by side.
  - **Onboarding wizard** — the first real use of the stepper.
  - **Marketing & pricing** — the system at display type sizes outside app
    chrome, which nothing else in the docs showed.
- **DNS vocabulary removed from the system itself.** It had leaked into the
  component examples, the 15 patterns, the 9 layout recipes and the docs pages —
  around 180 lines across 13 files. The design system is generic; its examples
  now are too.
- **Node 24 (Krypton), the active LTS line**, for the container and the
  workflows. Dependabot proposed Node 25, which is odd-numbered and therefore
  never becomes LTS. CI now runs the gates on both supported LTS lines, 22 and
  24, so `engines: >=22` is verified rather than asserted.
- Dependencies updated to current stable: TypeScript 7, zod 4, Express 5.2,
  axe-core 4.13, `@types/node` 24, MCP SDK 1.30. All GitHub Actions moved to
  their current majors.

### Added

- **`forced-colors` is now decided for every component** — 63 with a repair
  block, 4 with an explicit note that they draw nothing High Contrast Mode can
  discard. A new `forced-colors-undecided` lint rule fails the build on silence,
  because silence is indistinguishable from nobody having looked. Writing the
  last 24 found a real bug in my own earlier work: the description list's
  divider is `border-block-start`, and I had set the end edge — a rule that
  would have looked like coverage while doing nothing.
- **`npm run test:announce`** — an accessible-name audit. It is explicitly *not*
  a screen reader test and says so in its own output; phrasing, timing and
  reading order still need a person with NVDA, JAWS or VoiceOver, and that pass
  has still not happened. What it does check is what axe does not: name
  *uniqueness within a region*. It immediately found the detail example
  breaking this system's own rule — six identical "Inspect" buttons in a task
  table, which a screen reader reads as "Inspect, Inspect, Inspect" with no way
  to tell which task. Also fixed several "Show markup" buttons on the docs
  pages.
- **`forced-colors` coverage went from 10 components to 29.** Windows High
  Contrast Mode discards author background colours and drops `box-shadow`
  entirely, which breaks two things silently: state carried by a background
  (the current nav item, a selected table row, the filled part of a slider
  track) becomes invisible, and floating surfaces (dialog, drawer, popover,
  menu, combobox, toast, command palette) lose the only thing separating them
  from the page behind. Seventeen components were repaired, each with a block
  written for what it specifically loses rather than a boilerplate paste.
- **`dead-forced-colors-selector` lint rule.** A block naming a selector the
  component does not have is worse than no block, because it reads as coverage
  in a grep and in review. Writing these turned up exactly one such mistake in
  my own work — a `.sk-command-palette__option` that has never existed — so the
  rule now fails the build. 52 selectors checked.
- **LLM-friendly tool errors.** The server never set `isError`. A bad component
  id returned a *success* response reading "Unknown component" — which a model
  has no way to distinguish from an answer, so it carries on and invents the
  component. Following the semantic-error guidance in Kumaran Srinivasan's
  "LLM-Friendly Error Handling: Designing MCP Servers for AI", every failure now
  carries a machine-branchable `code`, a `hint` from a fixed vocabulary
  (`RETRY_LATER`, `CHECK_INPUT`, `TRY_ALTERNATIVE`, `REPORT_TO_USER`), a
  `traceId`, an explicit retryability statement, and the closest valid values by
  Damerau-Levenshtein distance rather than a dump of all 67 ids.

  Empty results are now explicitly *not* errors: they say so and give
  `count: 0`, because a model cannot otherwise tell "there genuinely are none"
  from "something broke and substituted a default" — the article's
  No-Fake-Empty-Data principle. `npm run test:errors` enforces the contract in
  94 checks, including that no stack trace ever reaches the model.
- **Three components for failure and waiting: loading screen, error page and
  error boundary.** 67 components. The boundary is the one most products lack:
  it contains a failure to one region and states what still works, which is the
  sentence that stops a user reloading and losing their place. `role="alert"`
  only when the failure followed a user action.
- **Seven components: date picker, date range picker, number input, tag input,
  toolbar, segmented control and meter.** 64 components. Each has a real
  controller in the behaviours package, not just CSS.

  The **date picker** is the largest: a calendar grid on the ARIA Date Picker
  Dialog pattern, with day/week/month/year keyboard navigation, a roving
  tabindex so the calendar is one tab stop rather than forty-two, focus trapped
  while open and returned to the trigger on close, and a text input that stays
  authoritative — typing a date beats fourteen arrow presses and is the only
  route for voice or switch input. `<input type="date">` is rejected on purpose:
  its layout, keyboard model and format differ on every platform.

  The **number input** exists because the system already told people not to use
  `type="number"` and then offered nothing in its place. It does not bind the
  wheel, and it clamps on blur rather than per keystroke so "10" stays typeable
  when the minimum is 5.

  The **tag input** arms the last token on Backspace and removes it only on a
  second press. The **toolbar** and **segmented control** are one tab stop each.
  The **meter** is `role="meter"`, deliberately not `progressbar` — progress
  implies a task that finishes, and a screen reader treats the two differently.

  Behaviours bundle: 9.1 KB → 13.6 KB gzipped. Behaviour assertions: 63 → 107.
- **Charts and data grids are documented as deliberate non-goals**, which is
  different from being missing. The data-visualisation foundation now says the
  system ships the palette, the tokens and the accessibility contract but not
  chart components, and shows how to point any renderer at the live tokens so
  the chart follows the theme. The Table component carries the equivalent note
  about data grids: keep the ARIA contract, let TanStack or AG Grid draw cells.
- **`examples.html`** — an index of the worked examples, generated from the same
  list that builds them so it cannot advertise a page that does not exist.
- **`npm run site:publish`** — a self-contained static bundle in `dist-site/`,
  including a 404 page. It is a gate: it refuses to produce a bundle containing
  a root-absolute reference, which is the failure that works at a domain root
  and 404s in a subdirectory.
- **Disclosure and Accordion** — 57 components. The behaviours package has
  shipped `createDisclosure` and `createAccordion` since 1.0.0, `enhance()`
  already wired them, and the behaviour tests already covered them, but neither
  existed as a component: the system shipped the hard part and left the easy
  part to you. Both now carry CSS, markup, the full ARIA contract and
  controller-backed codegen in all eight frameworks.

  The accordion is headings wrapping buttons with a roving tabindex, so a
  ten-item accordion is one tab stop and appears in the document outline. The
  disclosure has a `findable` variant using `hidden="until-found"`, so
  find-in-page can still reach collapsed reference content.

  The marketing example's FAQ now uses the real accordion rather than the
  `.sk-details` styling that had been standing in for it.
- **All container settings moved to `.env`**, with `.env.example` as the
  documented sample. `docker compose up`, `./run.sh start` and
  `docker run --env-file .env` now read the same file, so there is one place to
  look when a deployment misbehaves. `run.sh` loads it, letting an exported
  value win so `SEKURA_PORT=9000 ./run.sh start` still works for a one-off.
- **`npm run check:env`** — a gate running both directions: every setting the
  code reads must be documented, and every setting documented must be read by
  something. A setting someone will set, restart for, and watch do nothing is
  worse than an undocumented one. It also rejects quoted values, because
  `docker run --env-file` keeps the quotes as part of the value while Compose
  strips them — a bug that would only appear in one of the two ways this project
  documents starting the container. Finding the first violations immediately:
  the README's configuration table was missing three settings, and `SAMPLE_PORT`
  and `SEKURA_MCP_PORT` were undocumented entirely.
- **The container can be published under a path.** `SEKURA_BASE_PATH` sets where
  the process listens; `SEKURA_EXTERNAL_URL` sets the base that generated links
  are built from. Two settings rather than one because a proxy configured with
  `proxy_pass http://app:8080/` **strips** the prefix — the app must keep
  listening at the root while every link it emits carries `/design-system`, and
  one variable cannot express that. With Traefik or ingress-nginx neither is
  needed: `X-Forwarded-Prefix` is honoured. `SEKURA_TRUST_PROXY=false` refuses
  forwarded headers when the container is directly exposed.
- **The image now publishes the artefacts it describes**: `/css/` (the complete
  stylesheet and per-component files), `/js/` (the behaviours bundles) and
  `/docs/` (the 85-page documentation site) join `/tokens.css` and
  `/tokens.json`. Previously only the token files were reachable over HTTP.
- **`/manifest.json` and the `get_endpoints` tool** — the URL of every published
  artefact, resolved for the deployment actually serving the request. A consumer
  behind a proxy cannot compute these, because only the server knows the prefix
  it is reachable on.
- **`npm run test:urls`** — 54 checks over the four deployment shapes: root,
  TLS-terminated, prefix passed through, prefix stripped. Plus forged
  `X-Forwarded-Host` being ignored when the proxy is untrusted. CI additionally
  runs the real image mounted at `/design-system` and asserts no artefact URL
  loses the prefix and no internal host leaks.
- **8 `chart-N-on-solid` tokens** and 32 contrast checks covering them. 120
  tokens, 344 checks.
- **`npm run check:deps`** — a build gate enforcing two rules a dependency bot
  will otherwise break: no pre-release versions anywhere in the tree, and every
  Node reference inside the supported LTS window. The window is a closed
  interval (22–24), not just a floor: an even major is *Current*, not LTS, until
  the October after it ships, so `@types/node@26` had to be rejected on the same
  grounds as `node:25-alpine` despite being even. It also checks that the Node
  major the container builds on is one CI actually tests, and that no action is
  pinned to a branch.
- **Dependabot `ignore` rules** for the `node` image and `@types/node` majors,
  so the two declined proposals do not return every month. Minor and patch
  updates within the line still come through.
- **`.sk-details`** styling. The shell's collapsible reference sections have
  been referencing this class since 1.0.0 without it existing anywhere, so they
  were rendering with browser defaults.

### Added

- **`./run.sh build --image` and `--no-browser`.** The container build never
  needed TypeScript or Playwright — the Dockerfile installs its own
  dependencies, compiles inside the image and runs its own gates there — but
  `./run.sh build` did the whole host-side build and verification first, so
  there was no way to ask for just the image. `--image` builds only the
  container and needs nothing but Docker; `--no-browser` skips the two steps
  that drive a real browser (the behaviour contracts and the RTL regression),
  which are the only reason Playwright is involved at all.

### Fixed

- **A container bound to loopback reported itself healthy while being
  unreachable.** `HOST=127.0.0.1` binds the container's own loopback, so a
  published port has nothing to forward to — but the container's `HEALTHCHECK`
  probes from inside, passes, and Docker reports the container healthy. A green
  light on a dead deployment is the worst outcome available, and nothing in the
  output pointed at the cause: `./run.sh start` printed the banner containing
  the clue and then said only "did not become healthy".

  The server now warns at startup when it binds a loopback address inside a
  container, naming the symptom. `./run.sh start` diagnoses a failed health
  probe instead of dumping logs: it prints the URL it probed, detects a loopback
  bind from the banner, and separately detects a `SEKURA_BASE_PATH` mismatch
  between the server and the script. Not fatal, because `--network host` makes a
  loopback bind legitimate.

- **`./run.sh build` failed with `sh: 1: tsc: not found` on a fresh checkout.**
  A trap of my own making: `.env.example` set `NODE_ENV=production`, `run.sh`
  exported everything in `.env`, and `NODE_ENV=production` makes npm omit
  devDependencies — so the documented first step, `cp .env.example .env`,
  stripped the compiler out of the next install. The error named `tsc` and
  pointed nowhere near the file that caused it.

  Three layers now: `NODE_ENV` is gone from `.env.example` (the Dockerfile sets
  it for the container, which is the only place it means anything); `run.sh`
  refuses to export it even if someone adds it back; and `check:env` fails the
  build on `NODE_ENV`, `PATH` or `NPM_CONFIG_PRODUCTION` appearing in that file
  at all, because `.env` is read by the host toolchain as well as the container.

- **`run.sh` could not recover from the state it created.** `need_deps` only
  checked whether `node_modules/` existed, so a production-only tree — present
  but with no compiler — passed the check and failed at the build every time.
  It now checks for the compiler itself, reinstalls with `--include=dev`, and
  fails loudly if the install still does not produce one.

### Removed

- **`SAMPLE_PORT` and the standalone documentation server.** There are now
  exactly two ports: `SEKURA_PORT` (published, host side) and `PORT` (internal,
  container side). A third port serving the same documentation the server
  already publishes at `<app_path>/docs/` was a second address for one thing.
  `npm run sample`, `./run.sh docs` and `src/scripts/serve-sample.ts` are gone
  with it.
- **The redirect from `/` on a prefixed deployment.** Nothing is served outside
  the app path any more. The redirect was a convenience, but it made a prefixed
  deployment answer at two URLs, and the one that is not the real address is the
  one that ends up in a bookmark or a proxy rule.
- **`SEKURA_MCP_PORT`.** It was an alias for `PORT` with no behaviour of its
  own, so every deployment had two ways to say one thing and a reader had to
  check which one won. `PORT` is the only port now. Anything setting the alias
  falls back to the default 8080, which `check:env` would not have caught — so
  it is called out here rather than left to be discovered.

### Fixed

- **`validate_markup` flagged decorative buttons.** A `<button>` that is
  `aria-hidden="true"` with `tabindex="-1"` is removed from the accessibility
  tree and needs no name — that is the correct way to render a number input's
  steppers, whose operation `role="spinbutton"` already announces. The linter
  now recognises it, and gained a stronger rule in exchange:
  `aria-hidden-focusable` fails a button that is `aria-hidden` but still
  reachable, which is a worse defect than a missing name.
- **`dead-forced-colors-selector` only checked the first block** in a component.
  The date picker has two, so selectors defined between them were reported as
  dead. It now collects every block and checks them all against everything
  outside all of them.
- **`chevron-up` was missing from the icon sprite** — down, left and right were
  all present.
- **`./run.sh start` no longer starts a second documentation server on port
  4173.** The MCP endpoint, the health check and the docs are all served from
  one port under one path prefix; a separate copy on another port both
  duplicated it and contradicted that. The standalone server is still available
  as `./run.sh docs` for iterating on the site itself.
- **Repository URLs said `OWNER`.** `package.json`, the CHANGELOG compare links,
  `SECURITY.md` and the GHCR pull command all carried the placeholder, so the
  advisory link went nowhere and the documented `docker run` could not resolve.
- **Avatar initials failed WCAG 1.4.3.** The tints came from the chart palette
  with `text-on-brand` layered on top — white on `chart-2` is **3.46:1** in light
  mode, against a 4.5:1 requirement. The palette is audited at 3:1, which is the
  *non-text* threshold (1.4.11) and correct for a chart fill; text drawn on that
  fill is text. Two different promises, conflated. Each tint is now paired with
  an audited on-solid colour, and the pairing is in the contract so it cannot
  regress. Found by axe only once a tinted avatar moved into a visible tab — the
  previous example had them inside a hidden panel, which axe skips.
- **`test:rtl` ran before `site:build`**, so it tested whatever the previous
  build had left in `sample/`. Reordered in both `npm run verify` and CI.
- Removed `sample/assets/site.css` — 380 lines referenced by nothing.

## [1.0.0]

First release.

### Design system

- **112 semantic tokens** across nine groups, resolving per theme.
- **Four themes** — light, dark, and a high-contrast variant of each. Dark is a
  peer of light, not an inversion: floating surfaces get lighter as they rise,
  saturated fills step up the ramp so their labels flip to near-black, and
  borders take over the separation work that shadows do in light mode.
- **Three densities**, changing control size only — never text below 14px or a
  hit target below 24×24 CSS px.
- **55 components**, each with anatomy, variants, states, props, a dark-mode
  note, and a complete keyboard and ARIA contract.
- **15 foundations**, **15 UX patterns**, **9 layout recipes**.
- Flex-first layout: composition primitives wrap rather than overflow, so most
  layouts respond to their container and need no media query.

### Behaviours (`@sekura/behaviours`)

- Framework-agnostic implementation of every keyboard and ARIA contract.
  **9.1 KB gzipped, zero dependencies.**
- DOM-based rather than state-based, so React, Vue, Svelte, Angular, Blazor,
  htmx and plain HTML drive identical code with no per-framework
  reimplementation.
- Controllers: menu, combobox, tabs, segmented, accordion, disclosure, dialog,
  drawer, popover, tooltip, selection, async switch, theme, toaster.
- `enhance()` is idempotent, so server-rendered stacks can call it again after
  swapping HTML in.

### Verification

Everything below is a build gate, not a report:

- **312 contrast checks** — 78 declared pairings across four themes.
  (344 across 86 pairings as of Unreleased.)
- **CSS structural lint** over all 67 stylesheets.
- **704 MCP smoke checks** — every tool, component, framework, export format.
- **63 behaviour assertions** driven through a real browser.
- **axe-core** across 20 pages in both themes: 0 violations.
- **81 documentation pages** verified for dangling references and broken links.

### Known limitations

Recorded rather than hidden:

- **RTL** is now verified — 55 checks across 9 pages, 3 widths, both directions.
  The previously reported "37px RTL overflow" was a *measurement* error, not a
  defect: `scrollWidth - clientWidth` over-reports in RTL on containers where
  nothing is clipped. No element escapes its container in either direction. See
  `src/scripts/test-rtl.ts`.
- **`forced-colors`** is handled in 10 of 55 components.
- **No screen-reader test pass.** The keyboard model is verified by machine; the
  announcements are not verified against real assistive technology.
- Absent components: date picker, time picker, number input, editable data grid,
  chart components, rich text editor, colour picker, transfer list, rating,
  notification centre, tour, tag input, tree grid.
- Fonts are referenced but not bundled; the icon set is not in the distributable.
- The behaviours package is packed into releases but not published to npm.
- Chromium only — no Firefox or WebKit in the test matrix.

[Unreleased]: https://github.com/mictsi/SekuraDesignMCP/compare/v2.0.0...HEAD
[2.0.0]: https://github.com/mictsi/SekuraDesignMCP/compare/v1.0.0...v2.0.0
[1.0.0]: https://github.com/mictsi/SekuraDesignMCP/releases/tag/v1.0.0
