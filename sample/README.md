# Sekura documentation site

A generated documentation site for the Sekura Design System — explanations, a
full colour guide, a type specimen, live demos, a complete component reference,
and ten worked examples.

**Everything is generated from the design system's own data**, so the colour
guide shows genuinely audited contrast values and the component pages show the
same specification the MCP server serves. Browser tests verify the shared behavior bundle against the rendered pages.

## Run it

```bash
./run.sh build && ./run.sh start     # http://localhost:8080/docs/
```

The running server publishes this site at `<app_path>/docs/` on the same port as
everything else — there is no separate documentation server and no second port.

To build the pages without running anything:

```bash
npm run build && npm run build:behaviours && npm run emit:css && npm run site:build
```

You can open the static pages from disk. For saved views, open records, form
recovery and other scenarios that depend on browser storage, use the HTTP
server above or run `npm run demo:server` and open
`http://127.0.0.1:4173/examples.html`. Browsers can isolate storage for each
local file, even across a reload. Run `npm run site:publish` to produce the
self-contained bundle in `dist-site/` for any static host.

## What is here

### Get started
| Page | |
|---|---|
| `migration.html` | Upgrade paths from v2, v3.0, v3.1 and v3.2 to 3.3, compatibility checks and rollback |
| `index.html` | Task entry points for designers, framework developers, MCP clients and upgrades |
| `structure.html` | The three token layers, naming, groups, themes, density |
| `develop.html` | Install, the HTML scaffold, using tokens, frameworks, build gates |

### Foundations
Thirteen pages: **Principles**, **Colour**, **Dark mode**, **Typography**,
**Spacing & density**, **Layout & responsive**, **Elevation & motion**,
**Iconography**, **Data visualisation**, **Content & voice**,
**Internationalisation**, **Accessibility**, **Theming**.

Each opens with the non-negotiable rules, then explanation with live demos, then
the full narrative in a collapsible section.

### Reference
| Page | |
|---|---|
| `tokens.html` | All 125 semantic tokens, filterable, with the value in each of the four themes |
| `components.html` | 103 components grouped by category |
| `component-*.html` | Example first, theme/density preview, separate support axes, then usage, API and CSS |
| `support.html` | Component root classes, dependencies, controller coverage and application responsibilities |
| `grid-lab.html` | Row editing, column tools, saved views, keyboard navigation, mobile cards and partial failures |
| `workflows.html` | Draft recovery, AI review, notifications, jobs, document tools, scheduling and file preview |
| [Searchable choices](form-lab.html#searchable-choices) | Type to find one owner or several reviewers and inspect the submitted IDs |
| [Content and voice](content.html#my-your-or-neither) | Copywriting examples for personal, shared, assigned and suggested work |
| `form-lab.html` | Draft retention, explicit save boundaries, comparison after conflict and uncertain acknowledgment, local or HTTP simulator |
| `workbench.html` | Sizes, densities, themes, long content, action failure/cancel/retry/undo and upload simulation |
| `patterns.html` | 25 UX patterns, including [form choices](patterns.html#form-choices), [live filters](patterns.html#search-and-filter), editing and navigation |
| `recipes.html` | 9 page blueprints with markup and CSS |

### Examples
The examples index links to three labs and ten application pages. Project changes stay in this tab. The sign-in, approval and retry flows use simulated services.

| Page | What it is for |
|---|---|
| `example-workspace.html` | Dedicated app frame, fixed-width Pages tree and scoped search, mobile Document actions, local notes and stars |
| `example-dashboard.html` | Stat tiles, a chart with a data-table alternative, an activity timeline |
| [Projects](example-list.html) | Live search and date, team and risk filters, removable chips, sorting, bulk selection and confirmed deletion |
| `example-detail.html` | Breadcrumbs, tabs, Share → Export submenu with CSV/JSON downloads, an inspection drawer |
| `example-form.html` | Choose one owner and multiple reviewers, save and edit the project, correct errors from a focused summary |
| `example-states.html` | Loading, empty, error and forbidden — the four states nobody designs until production |
| `example-onboarding.html` | A stepper, a skippable step, and nothing committed until the end |
| `example-settings.html` | Theme and density controls, and switches that show a pending state |
| `example-marketing.html` | The same tokens at display sizes, outside app chrome |
| `example-signin.html` | Autocomplete tokens, a password reveal, a deliberately vague error |

`example-states.html` is the one to read first if you are adopting the system.
The others show components; that one shows the decisions.

## The pages worth seeing first

**`color.html`** — the colour guide. Every ramp step lists its contrast against
white *and* against black, which is what you actually need in order to know
whether a step is safe for text (4.5:1), safe only for a boundary (3:1), or
decorative. The two steps pinned by contrast rather than by eye are marked. Then
every semantic token with its value in all four themes, and the full contrast
contract — 113 declared pairings × 4 themes, with the measured ratio in each.

**`dark-mode.html`** — the elevation inversion, demonstrated with the same
markup rendered under both themes side by side. Plus the nine things that pass a
design review and break in production.

**`layout.html`** — flex-first explained with **resizable** demos. Drag the
corner of a demo and watch it reflow on *container* width, with no media query
involved.

## Try this

- **Assign people** in the [project form](example-form.html). Choose one owner and
  several reviewers by name. Save and reopen the project. Compare the chosen
  IDs in the [form lab](form-lab.html#searchable-choices).
- **Refine the list** in [Projects](example-list.html). Type a name, open
  Filters and select two teams. The count and rows update after each change.
  Done closes the panel. Clear search preserves the other filters.
- **Check the wording** on [Documents](example-workspace.html#notes) and the
  [dashboard](example-dashboard.html). “My notes” identifies a personal
  collection. “Project highlights” covers multiple teams.
- **Switch the theme** in the header. Three options, System default. Watch cards
  get *lighter* than the page in dark mode while the border takes over from the
  shadow; watch table rules go *darker*; watch primary button labels flip from
  white to near-black.
- **Resize to 390px.** Nothing scrolls sideways. The nav collapses, the on-page
  contents drops, the theme switch goes icon-only.
- **Press `Ctrl`/`Cmd` + `K`** for the command palette — every page, component,
  pattern and recipe is indexed.
- **Use only the keyboard.** Tab first hits the skip link. Segmented controls are
  one tab stop with arrow keys. Every overlay closes on Escape and restores
  focus.

## Structure

```
sample/
├── pages/*.html        Source fragments, one per example page
├── assets/
│   ├── sekura.css      The design system (generated — do not edit)
│   ├── docs.css        Documentation-site styles, built entirely from tokens
│   ├── app.js          Component behaviours: menus, dialogs, toasts, validation
│   ├── docs.js         Docs behaviours: scroll-spy, code copy, token filter
│   └── icons.js        SVG sprite, 48 icons
└── *.html              Generated. Rebuild with `npm run site:build`.
```

The generator lives in `src/site/` and `src/scripts/build-site.ts`. The page
shell — pre-paint theme script, landmarks, skip link, live region — is defined
once in `src/site/shell.ts`, because it is the part every page must get
identically right.

`assets/sekura.css` is emitted by `npm run emit:css`. Editing it directly will be
overwritten; change the token or component source and regenerate.

## Verification

```bash
npm run verify:sample
```

Checks all 141 pages for dangling ARIA id references, icons referenced but never
defined, links to missing pages, duplicate ids, hard-coded colours and correct
document structure — then runs the design system's own `validate_markup` over
each page. The site is held to the standard the server tells everyone else to
meet.

Two documented exemptions, both marked in the source: colour swatches carry a
literal hex because showing the hex *is* the content, and code samples are
excluded from linting because the developer guide deliberately shows a
hard-coded value as an example of what not to do.

## Notes

The icon sprite is injected by `assets/icons.js` rather than referenced as an
external `.svg`, so the site also works from the filesystem, where browsers block
external SVG sprite references. A production build would serve a static `.svg`.

All example data is fictional and uses reserved values (`example.com`,
`192.0.2.10`). No credentials are collected or stored.

## 3.3 verification and handoff

The Documents example has one app navigation context. Its Pages button opens a
modal on narrow screens and a docked panel on desktop. Document actions groups
secondary mobile actions. Navigation uses the system width. Search covers
document pages.

Run `npm run test:review` after building the site, React package and design kit.
See the [example audit](../SYSTEM-REVIEW-3.3.1.md) and [review checklist](../SYSTEM-REVIEW-3.3.0.md) for the application flows
and the [manual steps](../MANUAL-VALIDATION.md) for assistive technology and
design-tool checks.

Component previews keep their displayed theme, density and native disabled state
in the copyable example. API maturity does not imply native framework coverage
or human accessibility acceptance. See `support.html#verification-scope` and
`DESIGN-HANDOFF.md` in the source release for scope and designer checks.

Theme changes apply for the current session even when storage is blocked; the
settings page explains when a choice will not persist. Token filtering also
filters the on-page contents and current-section marker. Sample toasts use the
shared queued controller, including its hover/focus timing behavior.
