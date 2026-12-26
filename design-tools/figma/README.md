# Sekura design-tool starter library

Build with `npm run build && npm run emit:css && npm run build:design-kit`. In Figma Desktop, create a development plugin and use the generated `dist-design-kit/code.js` and manifest settings, retaining the ID Figma assigns. Run it in a scratch design file first. Each run appends a new page. The plugin requests no network access.

The generated library has **13 editable component sets and 468 variants**. Each set covers four themes, three densities and three states.

| Component | States |
|---|---|
| Button | Rest, busy, disabled |
| TextField, Textarea, Select | Rest, invalid, disabled |
| Checkbox, Switch | Rest, checked, disabled |
| SideNav | Collapsed branch, expanded branch, current destination |
| Table | Rest, selected, empty |
| Dialog | Confirm, destructive, busy |
| Drawer | Details, editing, empty |
| Badge | Neutral, success, warning |
| Card | Rest, compact, selected |
| Alert | Info, warning, danger |

The builder measures production CSS in Chromium. It transfers colours, borders, radii, dimensions and spacing into Auto Layout frames and editable text. Checkbox marks are vectors. Current navigation and selected table rows have a leading indicator. Button and toggle reactions demonstrate state changes. All components carry version and implementation metadata.

Fields follow label, hint, control and optional error order. Composite examples represent individual layouts at the measured size. Review reflow after changing text or container dimensions. Compare Inter typography against your application font. Verify hover and keyboard focus, native popups, overlay behaviour and responsive transitions in the browser.

Run `npm run build:react && npm run test:react-kit` to check coverage and generated layers against a local API-shaped host. Import, visual review and team publication require a designer with access to the target Figma file. Use `DESIGN-HANDOFF.md` for the acceptance matrix and verify a copy before replacing shared instances.

See the [component variants API](https://developers.figma.com/docs/plugins/api/properties/figma-combineasvariants/) and [plugin manifest reference](https://developers.figma.com/docs/plugins/manifest/).
