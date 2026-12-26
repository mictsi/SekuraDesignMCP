# Sekura 3.3.1 example audit

Use this with the [3.3.0 acceptance checklist](SYSTEM-REVIEW-3.3.0.md) and
[patch upgrade steps](MIGRATION.md). Run `npm run verify` on Node 26 to rebuild
the site and run the complete automated checks.

| Scope | Checks and corrections |
|---|---|
| 103 component pages | Check the 97 live previews at 320px touch and 1440px desktop in all four themes and three densities. Inspect overflow, target size, alignment and visible text on solid backgrounds. Check control and link destinations, including fragments. |
| Six page-level examples | App shell, page header, side navigation, skip link, document canvas and error page appear as source to avoid duplicate landmarks. Inspect their markup and follow the related full-page examples. |
| Controls and feedback | Activate menu and split-button commands, verify downloaded data, undo deletion, retry, dismiss, cancel and repeat. Check pagination and browser history, keyboard focus, mixed checkbox state, invalid fields and disabled controls. |
| Dashboard, list, detail, form and settings | Check live filters, selections, task links, project editing, long labels, invalid image input, saved views, keyboard actions and responsive layouts. |
| Sign-in, onboarding, marketing, documents and system states | Check recovery, plan selection, long team names, open documents, loading, errors, empty results and focus after updates. |
| Grid, workflows, form lab and workbench | Check row-to-card focus, readonly and locked states, delayed responses, validation summaries, save and discard handling and controls that update the example. |

The full-site axe scan covers 141 generated pages in light and dark themes.
The component matrix measures rendered DOM and styles in Chromium. It does
not assert every possible state transition in every browser. Workflow tests
exercise representative interactions and recovery paths separately.

Before product sign-off, complete [manual validation](MANUAL-VALIDATION.md)
with screen readers, physical touch devices, native pickers, zoom and actual
product data. Sample actions run locally. Integrators own persistence,
permissions, error handling and server-side validation.
