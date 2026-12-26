# Manual design and accessibility acceptance

Status: **not yet performed by a human tester**. Automated keyboard events, browser touch emulation, forced-colors emulation and screenshots are supporting evidence. They do not substitute for a screen reader, operating-system contrast mode, real browser zoom or physical touch testing.

Build the site, then run `npm run demo:server`. Use `/form-lab.html`, `/example-list.html`, `/component-dialog.html` and `/component-combobox.html`. Record browser, OS, assistive technology/version, input device, theme, viewport, date and tester. File each failure with reproduction steps, expected/actual behavior and a screenshot or speech transcript where appropriate.

| Pass | Procedure | Acceptance |
| --- | --- | --- |
| Keyboard only | Tab/Shift+Tab the form; change team; enter Taken; submit; recover. Open menu and modal; use arrows and Escape. | Logical order; every action reachable; focus visible; summary links reach fields; modal traps focus and restores it to its opener. |
| NVDA + Firefox/Chrome on Windows | Navigate by headings, landmarks and forms; check name availability; revoke permission while saving; trigger a conflict. | Names, required/invalid/disabled state and hints announced correctly; useful status changes spoken once; stale availability results never announced; retained draft discoverable. |
| VoiceOver + Safari on macOS/iOS | Repeat the form, combobox, modal and recovery workflows using native screen-reader navigation. | Active option, expanded state and selected values are understandable; modal and error summary receive useful focus; no inaccessible action. |
| Browser zoom | At 200% and 400% browser zoom, test form, menu and dialog at a desktop width that yields approximately 320 CSS px. | No clipped text or unavailable controls; whole-page horizontal scroll unnecessary; complex tables may scroll in their own named region. |
| Text settings | Enlarge browser default fonts to 200%; apply text spacing (line 1.5, paragraph 2, letter .12em, word .16em). Try long German label and RTL. | Labels, hints, errors and actions wrap without overlap; no content is hidden or truncated. |
| Windows contrast themes | Enable an actual system contrast theme; use checkbox, switch, errors and modal. | Boundaries, checked/disabled/focus states remain distinguishable without relying on background color alone. |
| Physical touch | iOS Safari and Android Chrome: tap labels, select owners, submit, cancel, open/dismiss overlays; rotate device and show virtual keyboard. | Targets can be activated reliably; adjacent actions do not intercept taps; focused fields and actions stay reachable. |
| Figma library | Import the generated plugin into a scratch file. Inspect all 13 sets, switch theme, density and state, resize instances, edit labels and play prototype toggles. | Check for editable layers, expected auto-layout, correct variant names and state transitions. Compare appearance against the matching web workbench before publishing. |

## Version 3 migration acceptance

Use `/example-workspace.html` and `/migration.html` alongside the existing flows.
Check `/example-list.html` search, filters and date inputs for matching control
borders at all densities. On `/example-form.html`, use long labels, multiline
hints and validation errors; they must not shift the schedule controls. Confirm
that neutral text remains readable on the darker canvas and badges have 4px corners.
Compare an application with and without `data-sk-geometry="v2"`. Check all three
densities, custom brand tokens and long translated navigation labels. On mobile,
open Details, follow a document heading, reopen and dismiss it, then confirm that
focus and background interaction recover. Resize the open panel across its desktop
breakpoint. Verify that a saved local note is announced as local and that blocked
storage preserves the draft. Check that navigation keeps the system width, exposes
no width control, ignores an old saved width, and preserves collapse after reload.

Automated acceptance also captures light, dark, mobile and modal screenshots in
`.run/review/`. Treat them as review evidence, not human acceptance records.

## Result template

- Tester / date:
- OS / browser / assistive technology / device:
- Page / theme / density / direction / viewport or zoom:
- Procedure:
- Result: pass / fail / blocked (never prefill pass)
- Evidence / issue:

Production conformance and a published team design library remain unclaimed until these checks are recorded.

## Component acceptance

All components are marked stable. The advanced implementations have automated
coverage in `test:completion`; human screen-reader and real-use checks remain
outstanding. Record browser, OS, assistive technology, reviewer and result.

- Combobox: announce active options while focus stays in the input; verify token
  removal, readonly, failed async search, empty results and recovery.
- Command palette: announce the named dialog, group and active result; verify
  trapped focus, Close/Escape, return focus, session recents and failed providers.
- Tree: announce checked/mixed parents, position and expansion; verify lazy
  loading, expand-to-retry, cancellation and RTL keyboard navigation.
- Slider: independently name both bounds, expose meaningful units, support exact
  entry, reset, touch and keyboard without duplicate live announcements.
- Upload: announce rejection reasons, progress and failure; retry or cancel by
  keyboard. Validate files on the server in the consuming application.
- Timeline: confirm chronological reading order, absolute timestamps, native
  details and textual outcomes independently of marker color.
- Document canvas, content header, save state and activity list: check landmarks,
  heading order, sticky focus visibility, wrapping actions, empty content and
  truthful local/server save boundaries in the workspace example.

Inspect all six 4px leading accents in RTL and Windows forced colors. WebKit
currently does not expose the same forced-color-adjust emulation as Chromium and
Firefox; its geometry is covered, but it does not replace Windows review.

## 3.2 reliability and product acceptance

- Workspace: use Pages and Document actions at desktop and narrow widths. Resize
  with focus in page search or a secondary action; focus must transfer to a
  visible control. Search page titles, activate a destination, follow breadcrumbs
  and reveal the current page. Check 320 CSS px and long RTL labels.
- Numbers/dates: edit real locale formats, including comma decimals and non-Latin
  digits. Leave malformed drafts, correct them, reset, and use an IME. Confirm
  that the application commits only valid values and communicates each result once.
- Keyboard suggestions: type into strict tag input, move among options and choose
  without a pointer. Confirm the screen reader announces the active suggestion.
- Nested calendar: open inside a dialog or drawer. Escape closes the calendar
  first; removing its host restores background access and leaves useful focus.
- Toast queue: focus an action, move the pointer away, then trigger more than the
  visible limit. The focused message must remain available and be announced once.
- Theme: block storage and change preference. The page and controls agree for the
  session; the settings hint explains that the choice is not persisted.
- Tokens and code: filter to one group and no results, then clear. On-page links
  refer only to visible sections. Open a component markup deep link and compare
  copied theme/density/disabled state with the preview. Browser-find revelation
  uses `hidden=until-found` where supported; Show markup remains available.
- Form lab: compare conflicting field values, choose a resolution explicitly and
  confirm drafts are retained. For a lost acknowledgment, check the latest revision
  before retrying; a confirmed matching write must not be sent twice.
- Design handoff: compare the generated 3.2 kit with the matching web component
  page using `DESIGN-HANDOFF.md`; record actual import results and field order.

## 3.3 interaction and visual checks

- In `form-lab.html#searchable-choices`, choose an owner with arrows and Enter,
  edit the name and verify the submitted ID clears. Tab away with a typed query.
  Search twice for different reviewers. Check that the first chip remains, each
  removal is named and reset clears all IDs. Repeat on a short screen with the
  software keyboard open. Check that suggestions stay clear of the input.
- In `example-list.html`, type rapidly and toggle two teams. Keep the panel open.
  Verify focus, caret and scroll position stay put. Listen for a single settled
  result count. Try no matches, Clear search, Clear all, Back and Forward.
- Compare labels in navigation, headings, forms and spoken controls. Check that
  “My” describes a personal collection and “your” addresses the person directly.
  Confirm the scope of shared work and the source of suggested actions are clear.
- On `grid-lab.html`, use the keyboard to edit an owner, recover from an empty
  value, pin a column and apply a saved view. Check that the screen reader
  announces the active row and column, the sort direction and the retry result.
  At phone width, rotate the device and make sure selection survives the switch
  between a table and cards.
- On `workflows.html`, cancel a running export, interrupt a second attempt and
  retry. Leave the page and return in the same tab. Check the unread count and
  download. Repeat with storage blocked and confirm the controls still work.
- Review a generated summary with keyboard and speech. Check that rejecting or
  stopping it leaves the original intact. Approve an edit and undo it. Verify
  focus and announcement order throughout.
- Try both occurrences of a repeated local time and one skipped spring time.
  Confirm that the description explains what to do. Reveal a private value
  and move focus away. Check that both the field and the announcement reflect
  the hidden state.
- On `example-list.html`, test dense and comfortable layouts in all four themes.
  Follow a project, open a second record, then return to the filtered list.
  Inspect the field labels, controls, errors and action rows at 200% zoom.

Automated tests cover representative versions of these tasks. Human acceptance
remains **not performed** until a tester records actual results using the template.
