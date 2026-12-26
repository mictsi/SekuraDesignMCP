# Sekura 3.3.0 review and acceptance checks

This release builds on 3.2.3. The web catalog contains 103 component
specifications, 25 patterns, 16 foundations and 9 layouts. Use the
[upgrade plan](MIGRATION.md) to adopt the changes in an existing product.

## What to inspect

| Review area | Change | Where to verify |
|---|---|---|
| Searchable choices | Combobox selects one record. Multi-select keeps chosen records while a new query filters options. | Project editor and form lab, including ID preview, chip removal and reset |
| Live filters | Each valid edit updates results while controls stay usable. The spoken count follows the settled query. | Projects, search field and token browser |
| Copywriting | Distinguish personal collections from team and system content. | Content and voice, My notes and Project highlights |
| Text visibility | Nested themes set a local text and canvas pair. Disabled fields, buttons, syntax, terminal copy, loading messages, brand icons and progress tracks have explicit colors. | Color reference, workbench, code block, loading screen and progress examples |
| Combined states | A focused selection keeps a distinct indicator. Disabled controls remain legible. Pending switches keep focus and prevent duplicate activation. | Date picker, segmented controls, tabs, switches and selected rows in forced colors |
| Alignment | Field rows align labels, hints, controls and feedback in distinct tracks. Header actions wrap independently of descriptions. Captions use a declared type token. | Workbench, project form, detail header and filters at each density |
| Data visibility | Number fields retain room for the value. Status labels wrap. Numbers align to the end and table overflow stays local. | Projects, Settings, Data grid lab and the narrow previews |
| Visual hierarchy | Application screens use compact product navigation. Static destinations, branch toggles and open records are separate. The active item retains its leading accent. | Open two projects, switch records, close one, then follow Settings links |
| Interaction | Local sorting, Shift selection, menu actions, pressed states, password visibility and copy are opt-in. The user picker submits an ID and clears it on new input. | Component examples, list recipe, product workflows and sample sign-in |
| Example continuity | Projects, dashboard metrics, tasks, edits and exports use shared tab data. Active filters, saved views, URLs, density and mobile cards preserve context. | Start in Projects, create or edit an item, inspect it, and return to the list |
| Error paths | Retry only failed bulk operations. Preserve drafts through offline, authentication, rejected saves, conflict and lost responses. | Projects, grid lab, form lab and save bar |
| Access and onboarding | Verify a demo code, resend it, recover a login, set preferences and review setup choices. | Sign-in, onboarding and settings examples |
| Data-intensive work | Resize, reorder, pin and hide columns. Edit cells, expand records, inspect details, save filters and retry rejected rows. | Data grid lab with keyboard, pointer, RTL and phone widths |
| Document work | Switch open drafts, confirm discard, compare and restore revisions, reply to a discussion and reorder items by keyboard. | Product workflows and Documents |
| Operational feedback | Keep notifications available, track an export, cancel it, retry it and download its result. | Notification center, background jobs and audit log |
| Specialized controls | Resolve repeated or missing local times. Preview files, copy or reveal a value and access contextual help or overflow commands. | Product workflows |
| Reports and shortcuts | Pair a chart with a data table, print a report, use a scoped shortcut, revisit commands, format notes and adjust an inspector. | Product workflows |
| AI review | Separate proposals from the current record. Show the source and activity. Stop, retry, edit, reject, approve and undo. | AI draft review in Product workflows |
| Developer handoff | The component list uses actual root classes. Variant metadata identifies CSS, scale, controller and composition. Modular styles and recipe CSS ship alongside the bundle. | Component reference, Recipes, support matrix and component manifest |
| Agent handoff | MCP returns design rules, conditional runtime requirements, event details, examples, validation findings and source-specific migration guidance. | `get_component`, `get_component_code`, `get_behavior`, `validate_integration` and `get_migration_guide` |
| Design tools | Thirteen React exports and 13 Figma component families cover 468 theme, density and state variants. | [Design handoff](DESIGN-HANDOFF.md) and [React API](src/react/README.md) |

## Verification

Run `npm run verify` under Node 26. The focused review suite is
`npm run test:review` after building the site, behavior package, React and
design kit. Its checks exercise the following areas.

- Declared color combinations across four themes, rendered nested scopes,
  selection and focus in forced colors, and mobile reflow with enlarged text.
- The same markup with bundled and modular styles before and after enhancement.
- Keyboard, pointer, mobile, cancellation, retry, rollback and focus recovery
  on the grid, product tools, project list, settings and sign-in.
- Native React behavior and editable design-kit layers in a simulated plugin host.

The compatibility gate compares public names against recorded versions 2.1.0,
3.0.0, 3.1.0 and 3.2.3. It cannot certify application overrides or service behavior.

## Application boundaries

The grid operates on a bounded client-side data set. Applications own remote
paging, authorization, persistence, synchronization and conflict checks. The
project examples use tab storage. Saved views and preferences use device storage.
The product lab keeps the simulated export and notification read state in the
current tab when storage is available. Other interactions reset on reload. Its jobs,
authentication and AI proposals are simulations. Remove demo markers and wire
the application outcomes before production use. Provide real sources and
authorization for AI operations. The rich text example supports bold and italic
Markdown only. The native React Drawer is a docked inspector.

Complete the [manual checks](MANUAL-VALIDATION.md) with screen readers, native
forced colors, physical touch devices and an actual Figma import. Exercise
production services and data policies separately.
