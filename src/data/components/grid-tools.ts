import type { ComponentSpec } from './types.js';

const tools = ['column-chooser', 'filter-builder', 'filter-chips', 'saved-views', 'bulk-actions-bar', 'record-inspector'];
const services = [
  'Atlas billing', 'Harbour search', 'Identity gateway', 'Customer reports', 'Archive store', 'File transfer',
  'Account directory', 'Invoice delivery', 'Order history', 'Checkout', 'Address lookup', 'Returns portal',
  'Service alerts', 'Partner access', 'Metrics export', 'Mail routing', 'Audit log', 'Dispatch queue',
  'Inventory sync', 'Device registry', 'Content delivery', 'Service catalogue', 'Help centre', 'Calendar sync',
];

/** Native read-only fallback, shared by every recipe and the full lab. */
export function gridMarkup(id = 'lab'): string {
  const full = id === 'lab' || id === 'data-grid';
  const features = full ? tools : ['filter-builder', 'filter-chips', 'saved-views'].includes(id)
    ? ['filter-builder', 'filter-chips', ...(id === 'saved-views' ? ['saved-views', 'column-chooser'] : [])] : [id];
  const attrs = [
    features.includes('bulk-actions-bar') ? ' data-grid-demo' : '',
    id === 'lab' ? ' data-grid-view-key="sekura.example.services.v1"' : '',
  ].join('');
  const records = services.slice(0, id === 'lab' ? services.length : 4).map((service, i) => {
    const owner = ['Jo Lim', 'Ali Rahman', 'Ava King', 'Sven Holm', 'Lena Li'][i % 5];
    const state = ['Ready', 'Review', 'Blocked', 'Ready'][i % 4];
    const region = ['North', 'South', 'West'][i % 3];
    return `      <tr data-id="svc-${101 + i}"><th scope="row">${service}</th><td>${owner}</td><td>${state}</td><td>${region}</td><td>${(i * 13 + 4) % 31}</td></tr>`;
  }).join('\n');
  return `<div class="sk-data-grid" data-sk-data-grid data-page-size="6"${attrs}>
${features.map(tool => `  <div class="sk-${tool}" hidden></div>`).join('\n')}
  <table>
    <caption>Service reviews</caption>
    <thead><tr>
      <th scope="col" data-key="service">Service</th>
      <th scope="col" data-key="owner" data-editable>Owner</th>
      <th scope="col" data-key="state">State</th>
      <th scope="col" data-key="region">Region</th>
      <th scope="col" data-key="issues" data-numeric>Issues</th>
    </tr></thead>
    <tbody>
${records}
    </tbody>
  </table>
</div>`;
}

const gridCss = `
.sk-data-grid {
  inline-size: 100%;
  min-inline-size: 0;
  max-inline-size: 100%;
  container: sk-records / inline-size;
  font-size: var(--sk-font-size-body-sm);
  color: var(--sk-color-text-primary);
  overflow-wrap: anywhere;
}
.sk-data-grid [hidden] { display: none !important; }
.sk-data-grid > table { inline-size: 100%; table-layout: fixed; }
.sk-data-grid__ui { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--sk-space-12); }
.sk-data-grid__ui > :empty { display: none; }
.sk-data-grid__controls, .sk-data-grid__editor {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sk-space-8);
  align-items: flex-end;
}
.sk-data-grid__controls > span { align-self: center; }
.sk-data-grid__paging { justify-content: flex-end; align-items: center; }
.sk-data-grid__label {
  display: grid;
  gap: var(--sk-space-4);
  flex: 1 1 7rem;
  min-inline-size: 0;
  max-inline-size: 100%;
}
.sk-data-grid__label:has([type="search"]) { flex-basis: 12rem; }
.sk-data-grid__ui button {
  white-space: normal;
  overflow-wrap: anywhere;
  max-inline-size: 100%;
  block-size: auto;
}
.sk-data-grid__editor { align-items: center; }
.sk-data-grid__editor [role="alert"] { color: var(--sk-color-status-danger-text); }
.sk-data-grid__ui input[type="checkbox"] {
  inline-size: 1.5rem;
  block-size: 1.5rem;
  vertical-align: middle;
  margin: 0;
  cursor: pointer;
}
.sk-data-grid__panels { display: flex; flex-wrap: wrap; gap: var(--sk-space-8); }
.sk-data-grid__panels details {
  flex: 1 1 9rem;
  border: 1px solid var(--sk-color-border-default);
  border-radius: var(--sk-radius-sm);
  background: var(--sk-color-surface-raised);
  min-inline-size: 0;
}
.sk-data-grid__panels details[open] { flex-basis: 100%; }
.sk-data-grid__panels summary { padding: var(--sk-space-8) var(--sk-space-12); cursor: pointer; font-weight: 600; }
.sk-data-grid__panels summary:hover { background: var(--sk-color-surface-hover); }
.sk-data-grid__results {
  overflow: auto;
  max-block-size: 70vh;
  scroll-padding-block-start: 4rem;
  border: 1px solid var(--sk-color-border-default);
  border-radius: var(--sk-radius-sm);
}
.sk-data-grid__results:has(.sk-data-grid__cards),
.sk-data-grid__results:has(> strong) { max-block-size: none; padding: var(--sk-space-12); }
.sk-data-grid__results > strong { display: block; margin-block-end: var(--sk-space-8); }
.sk-data-grid__table {
  table-layout: fixed;
  min-inline-size: 100%;
  max-inline-size: none;
  border-collapse: separate;
  border-spacing: 0;
}
.sk-data-grid__table :is(th, td) {
  padding: var(--sk-row-padding-block) var(--sk-space-8);
  text-align: start;
  background: var(--sk-color-surface-raised);
  border-block-end: 1px solid var(--sk-color-border-subtle);
}
.sk-data-grid__table thead th {
  position: sticky;
  inset-block-start: 0;
  z-index: 2;
  background: var(--sk-color-surface-subtle);
  border-color: var(--sk-color-border-default);
}
.sk-data-grid__table tbody tr:hover > * { background: var(--sk-color-surface-hover); }
.sk-data-grid__table [aria-selected="true"] > *, .sk-data-grid__cards [data-selected] { background: var(--sk-color-surface-selected); }
.sk-data-grid__table [aria-selected="true"] > :first-child { position: relative; }
.sk-data-grid__table [aria-selected="true"] > :first-child::before {
  content: "";
  position: absolute;
  inset-inline-start: 0;
  inset-block: var(--sk-space-4);
  inline-size: var(--sk-space-4);
  border-radius: var(--sk-radius-xs);
  background-color: var(--sk-color-border-brand);
}
.sk-data-grid__cards [data-selected] { border-inline-start: var(--sk-space-4) solid var(--sk-color-border-brand); }
.sk-data-grid__table [data-numeric] { text-align: end; font-variant-numeric: tabular-nums; }
.sk-data-grid__table button[data-grid-focus^="field-"] {
  padding-inline: 0;
  justify-content: flex-start;
  text-align: inherit;
}
.sk-data-grid__table thead button { font-weight: 600; }
.sk-data-grid__table tbody [data-grid-focus^="field-"]:is(button), .sk-data-grid__cards [data-grid-focus^="field-"] {
  text-decoration: underline;
  text-underline-offset: .2em;
}
.sk-data-grid__ui :focus-visible { outline: 2px solid var(--sk-color-focus-ring); outline-offset: 2px; }
.sk-data-grid__table :is(td, th):focus-visible, .sk-data-grid__panels summary:focus-visible { outline-offset: -3px; }
.sk-data-grid__flag { display: block; font-size: var(--sk-font-size-body-sm); }
.sk-data-grid__cards {
  display: grid;
  gap: var(--sk-space-12);
  list-style: none;
  margin: var(--sk-space-8) 0 0;
  padding: 0;
}
.sk-data-grid__cards li {
  padding: var(--sk-space-12);
  background: var(--sk-color-surface-raised);
  border: 1px solid var(--sk-color-border-default);
  border-radius: var(--sk-radius-sm);
  min-inline-size: 0;
}
.sk-data-grid__cards button { margin-inline-end: var(--sk-space-4); }
.sk-data-grid__facts {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
  align-items: baseline;
  gap: var(--sk-space-8);
  margin: var(--sk-space-8) 0;
}
.sk-data-grid__facts dt { font-weight: 600; }
.sk-data-grid__facts dd { margin: 0; min-inline-size: 0; }
@container sk-records (min-width: 40rem) {
  .sk-data-grid__table .sk-data-grid__pinned {
    position: sticky;
    inset-inline-start: 0;
    z-index: 1;
    border-inline-end: 1px solid var(--sk-color-border-default);
  }
  .sk-data-grid__table thead .sk-data-grid__pinned { z-index: 3; }
  .sk-data-grid__results { scroll-padding-inline-start: var(--grid-pin-width, 0); }
}
@media (forced-colors: active) {
  .sk-data-grid__ui :focus-visible { outline-color: Highlight; }
  .sk-data-grid__table [aria-selected="true"] > :first-child::before { background: Highlight; forced-color-adjust: none; }
  .sk-data-grid__table [aria-selected="true"] > *, .sk-data-grid__cards [data-selected] { border-block-end: 2px solid Highlight; }
}`;

interface GridRecipe {
  id: string;
  name: string;
  summary: string;
  avoid: string;
  role: string;
  keyboard: string;
  aria: string;
  rule: string;
  css: string;
}

const recipes: GridRecipe[] = [
  {
    id: 'data-grid', name: 'Data grid',
    summary: 'Explore a bounded collection using keyboard cell navigation, typed sorting, pagination, editable cells, expandable rows and a responsive card list.',
    avoid: 'Use Table for passive comparison. Use server paging or a virtualised product grid for unbounded datasets.',
    role: 'Named grid with native row and column headers, or a named list of cards',
    keyboard: 'Move with arrows, Home and End. Ctrl+Home and Ctrl+End jump to the first and last cells. Enter or F2 edits an underlined value. Enter saves and Escape cancels.',
    aria: 'Expose the sorted header with aria-sort and each expandable row button with aria-expanded and aria-controls while open.',
    rule: 'Supply a caption, one header row with unique data-key values and one plain-text body with stable data-id values. The first column identifies the record. Use data-numeric for finite raw numbers and data-editable only where changes are permitted.',
    css: gridCss,
  },
  {
    id: 'column-chooser', name: 'Column chooser',
    summary: 'Show, hide, resize and reorder columns with native controls. Pin one visible column to the leading edge for wide comparisons.',
    avoid: 'Keep identity visible at all times. Avoid pinning a wide field on a narrow device.',
    role: 'Details disclosure with labelled checkboxes and number fields',
    keyboard: 'Use Space to toggle visibility or pinning. Adjust width with the number field arrows. Earlier and Later move a column without dragging.',
    aria: 'Use aria-pressed for the pinned column and include the column name in every repeated button name.',
    rule: 'Widths range from 8 to 24 rem. Pinning takes precedence over order until unpinned. The sticky edge activates at 40 rem of available grid width.',
    css: `
.sk-column-chooser__list { padding-inline: var(--sk-space-12); }
.sk-column-chooser__item {
  display: flex;
  align-items: flex-end;
  flex-wrap: wrap;
  gap: var(--sk-space-8);
  padding-block: var(--sk-space-8);
  border-block-start: 1px solid var(--sk-color-border-subtle);
}
.sk-column-chooser__item > label:first-child { flex: 1 1 8rem; align-self: center; }
.sk-column-chooser__item > label:has(input[type="number"]) { max-inline-size: 8rem; }
.sk-column-chooser [aria-pressed="true"] { border-color: var(--sk-color-border-brand); background: var(--sk-color-surface-selected); }
@media (forced-colors: active) {
  .sk-column-chooser [aria-pressed="true"] { outline: 2px solid Highlight; }
}`,
  },
  {
    id: 'filter-builder', name: 'Filter builder',
    summary: 'Combine field, condition and value rules with All or Any, alongside an independent search across all fields.',
    avoid: 'A single search box is simpler when there is only one searchable field.',
    role: 'Native details disclosure with labelled field, operator, value and match controls',
    keyboard: 'Choose a rule and press Enter in Value to apply it. Focus stays on Value for the next rule.',
    aria: 'Announce result counts in a polite status region. Keep Reset filters reachable when no records match.',
    rule: 'Match case-insensitive text with contains, is, is not or starts with. Hidden columns still participate. A filter change clears selection and returns to page one.',
    css: `
.sk-filter-builder > div {
  padding: var(--sk-space-12);
  border-block-start: 1px solid var(--sk-color-border-subtle);
}
.sk-filter-builder > div > label { flex-basis: 8rem; }
/* forced-colors: nothing to repair — native labelled controls and a border. */`,
  },
  {
    id: 'filter-chips', name: 'Filter chips',
    summary: 'Keep every applied rule visible after closing the filter builder. Remove one criterion or clear the entire query.',
    avoid: 'Static categories belong in tags. Avoid a removable chip when the user cannot actually clear that criterion.',
    role: 'Native buttons with visible field, operator and value',
    keyboard: 'Activate a chip with Enter or Space. Focus goes to another chip or back to search.',
    aria: 'Name the Remove action with the complete rule so similarly worded filters remain distinguishable.',
    rule: 'Include search terms in Clear all. Wrap long values without clipping the remove affordance.',
    css: `
.sk-filter-chips {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--sk-space-8);
}
.sk-filter-chips > button:not(:last-child) { background: var(--sk-color-surface-selected); border-radius: var(--sk-radius-sm); }
/* forced-colors: nothing to repair — removal uses an explicit text button. */`,
  },
  {
    id: 'saved-views', name: 'Saved views',
    summary: 'Name, apply, reset and delete a combination of search, filters, sort, column order, widths, pinning, layout and density.',
    avoid: 'Skip browser storage for sensitive queries and shared devices. Saved views never grant access to data.',
    role: 'Details disclosure with named view actions',
    keyboard: 'Tab between view actions. Enter applies the chosen view. Delete returns focus to the name field.',
    aria: 'Prefix names with Apply or Delete. Announce duplicate names and unavailable storage in the status region.',
    rule: 'Views last for the controller lifetime by default. Supply a unique, versioned data-grid-view-key for local storage only after assessing the sensitivity of filter text. Row data and selections are excluded.',
    css: `
.sk-saved-views > div { padding: var(--sk-space-12); }
.sk-saved-views__list {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--sk-space-8);
  border-block-start: 1px solid var(--sk-color-border-subtle);
}
.sk-saved-views__list > div { min-inline-size: 0; }
/* forced-colors: nothing to repair — named native actions and borders. */`,
  },
  {
    id: 'bulk-actions-bar', name: 'Bulk actions bar',
    summary: 'Select the current page or all matching records explicitly. Preserve failed items for individual retries or a single retry of all failures.',
    avoid: 'Require a separate review and explicit confirmation before destructive changes.',
    role: 'Named checkboxes and a contextual group of action buttons',
    keyboard: 'Space toggles the focused checkbox. Retry failed targets only the failed subset, including records on other pages.',
    aria: 'Use a mixed checkbox for a partial page. Announce updated and failed counts, and identify affected rows in text.',
    rule: 'Remove data-grid-demo and pass onBulk(id) and bulkLabel to createDataGrid. Reject only failed IDs. Recheck permissions on the server and make retries idempotent.',
    css: `
.sk-bulk-actions-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--sk-space-8);
  padding: var(--sk-space-12);
  border-inline-start: 3px solid var(--sk-color-border-brand);
  background: var(--sk-color-surface-selected);
}
@media (forced-colors: active) {
  .sk-bulk-actions-bar { border-inline-start-color: Highlight; }
}`,
  },
  {
    id: 'record-inspector', name: 'Record inspector',
    summary: 'Read one record in a labelled, non-modal details panel while retaining the list, current page and selection.',
    avoid: 'Use a dedicated page for complex editing, deep links or records that require their own history.',
    role: 'Named section with a definition list and Close details button',
    keyboard: 'Enter on Inspect focuses the panel. Escape or Close details returns to the originating record.',
    aria: 'Use a row-specific Inspect name, a named region and a visible focus ring on the programmatically focused panel.',
    rule: 'Include hidden fields only when the user may read them. Close the inspector when its record leaves the page.',
    css: `
.sk-record-inspector {
  padding: var(--sk-space-16);
  border: 1px solid var(--sk-color-border-default);
  border-inline-start: 3px solid var(--sk-color-border-brand);
  background: var(--sk-color-surface-raised);
  border-radius: var(--sk-radius-sm);
}
@media (forced-colors: active) {
  .sk-record-inspector { border-inline-start-color: Highlight; }
}`,
  },
];

export const gridComponents: ComponentSpec[] = recipes.map(recipe => ({
  id: recipe.id, name: recipe.name, category: 'data-display', status: 'stable',
  summary: recipe.summary,
  whenToUse: [recipe.summary],
  whenNotToUse: [recipe.avoid],
  anatomy: [
    { part: 'Data grid', required: true, description: 'One .sk-data-grid owner around a captioned table of text. One controller coordinates the optional tools.' },
    { part: recipe.name, required: true, description: recipe.role },
  ],
  variants: [{ name: 'Default', className: 'sk-' + recipe.id, description: recipe.role, use: recipe.summary }],
  sizes: [{ name: 'Inherit', className: '', height: 'Density token', typeStyle: 'body-sm', description: 'Inherit the page density or choose Comfortable, Compact or Dense for the grid.' }],
  states: [
    { name: 'Ready', description: recipe.summary, trigger: 'data-sk-data-grid' },
    { name: 'Empty', description: 'Show a count and a reset action when the query excludes every record.', trigger: '0 matching records' },
    { name: 'Busy', description: 'Lock competing actions during pending saves and updates.', trigger: '[aria-busy="true"]' },
  ],
  props: [
    { name: 'data-page-size', type: 'number', default: '10', description: 'Rows per page, clamped to 1–100.' },
    { name: 'data-grid-view-key', type: 'string', description: 'Optional local storage key for named views. Omit for transient views.' },
    { name: 'onEdit', type: '(change: {id: string, column: string, value: string}) => void | Promise<void>', description: 'Pass to createDataGrid. Reject to retain the editable draft. Without this option edits are in memory.' },
    { name: 'onBulk', type: '(id: string) => void | Promise<void>', description: 'One operation per selected record. Enable the bulk bar with this callback and set bulkLabel to the verb.' },
  ],
  tokensUsed: ['color-surface-raised', 'color-surface-selected', 'color-border-default', 'color-text-primary', 'color-focus-ring'],
  darkMode: 'The grid keeps primary text on raised surfaces and uses opaque, bordered sticky headers. Selected controls use a checked or pressed state alongside the selected surface so dark themes and forced colours preserve meaning.',
  accessibility: {
    role: recipe.role,
    keyboard: [
      { keys: 'Tab / Shift+Tab', action: 'Move between tools and the single grid tab stop. In Cards, tab through individual actions.' },
      { keys: 'Component controls', action: recipe.keyboard },
    ],
    aria: [recipe.aria],
    wcag: ['1.3.1 Info and Relationships', '2.1.1 Keyboard', '2.4.7 Focus Visible', '4.1.3 Status Messages'],
    screenReader: 'Use the caption to name the collection. Announce the page range, query count, save result and failed updates through the status region.',
    targetSize: 'Checkboxes measure 24 CSS pixels. Other actions use small buttons, native summaries and labelled controls.',
  },
  content: [recipe.rule],
  dos: [
    'Use data-sk-data-grid for automatic enhancement or call createDataGrid(root, options) directly without the marker. Destroy the controller before replacing source rows.',
    'Keep optional hidden tool markers as direct children of the grid. Remove data-grid-demo for real data.',
  ],
  donts: [recipe.avoid, 'Never place unauthorised columns or private identifiers in the source markup.'],
  html: gridMarkup(recipe.id), css: recipe.css,
  related: recipe.id === 'data-grid' ? ['table', ...tools] : ['data-grid', 'table'],
}));
