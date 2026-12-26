import { enhancedProductIds, productActions } from './components/product-tools.js';
import { gridComponents } from './components/grid-tools.js';

/** A conjunctive match against markup inside one component instance. */
export interface RuntimeRequirement {
  controller: string;
  when: { className?: string; attribute?: string; value?: string };
  autoMarker?: string;
  manualOnly?: boolean;
  description: string;
}

/** Additional runtime contracts shared by MCP, recipes and the static manifest. */
export interface RuntimeContract {
  controllers: string[];
  autoSelectors: string[];
  manualOnly: string[];
  notes: string[];
  purposes?: ('navigation' | 'commands' | 'disclosure' | 'selection')[];
  stateOwnership?: { controller: string[]; application: string[] };
  requirements?: RuntimeRequirement[];
  identity?: { attribute: string; requiredFor: string; description: string };
  capabilities?: string[];
}
const entry = (controllers: string[], autoSelectors: string[], notes: string[] = [], manualOnly: string[] = []): RuntimeContract => ({ controllers, autoSelectors, notes, manualOnly });
export const runtimeContracts: Record<string, RuntimeContract> = {
  button: entry(['guardAction'], ['.sk-button', '[data-sk-toggle-pressed]'], ['Use data-sk-toggle-pressed for a locally owned pressed state. Provide an application handler for persistent changes.']),
  'password-field': entry(['enhance'], ['[data-sk-password-toggle]'], ['aria-controls names the password input. aria-pressed reports visibility.']),
  'user-picker': entry(['createCombobox', 'enhance'], ['[data-sk-combobox]'], ['Use data-sk-display-label for the visible name and commit the stable ID from sk:combobox:select. Automatic enhancement updates [data-sk-user-id] and clears it on new input.']),
  'code-block': entry(['enhance'], ['[data-sk-copy-text]'], ['Set aria-controls to the source ID. Clipboard failure must leave the text selectable.']),
  'icon-button': entry(['guardAction', 'enhance'], ['.sk-icon-button', '[data-sk-toggle-pressed]', '[data-sk-copy-text]'], ['Use an accessible name and aria-pressed for opt-in locally owned toggles.']),
  progress: entry(['enhance'], ['.sk-progress--circular .sk-progress__track'], ['Circular progress derives its fill from aria-valuenow, aria-valuemin and aria-valuemax. Keep those values current.']),
  'split-button': entry(['guardAction', 'createMenu'], ['.sk-button', '[data-sk-menu-trigger]']),
  'side-nav': entry(['createDisclosure', 'createDrawer'], ['[data-sk-disclosure]', '.sk-side-nav--drawer[data-sk-drawer]'], [
    'The docs sidebar uses these same classes and createDisclosure: a rotating chevron, a 1px logical leading guide on expanded children, and a separate 4px leading rail only on the exact current link.',
    'Links navigate. Separate named toggle buttons expand indented child lists at each level; enhance() wires branches. Keep the exact current link aria-current=page and open its full ancestor path in application route state.',
    'For router updates, call the owned disclosure.open() method or rerender the branch with matching aria-expanded and hidden state; changing aria-expanded alone does not update an existing controller.',
    'Static group headings are not interactive. Open documents belong in a labeled, divided sk-side-nav__open-items region. The host owns open-item state and close/navigation outcomes.',
    'The docs shell additionally owns route matching, scrolling the current link into view and its navigation trigger. These are not installed by enhance() on a plain sk-side-nav.',
    'Navigation uses the system layout width token. There is no navigation width control, resize handle or remembered user width in the UI. Keep mobile drawer and open/close controls separate from sizing.',
    'Do not render Workspace, Your workspace or Sekura Workspace as default UI text. Do not add a generic workspace menu group, header, breadcrumb or switcher. Use the application’s actual domain names and omit redundant identity captions; preserve internal IDs and routes independently of visible labels.',
    'For the responsive primary shell, add sk-side-nav--drawer and initialize createDrawer(nav, { modal: "(max-width: 63.999rem)" }) once; wire its trigger, show it for the expanded desktop rail and let Escape restore focus on mobile. Do not also auto-initialize data-sk-drawer on that same nav. Plain local navigation requires no drawer.',
  ]),
  menu: entry(['createMenu'], ['[data-sk-menu-trigger]:not([data-sk-submenu])'], [
    'Initialize one root trigger and menu. Mark child triggers data-sk-submenu with aria-controls and aria-haspopup=menu; add a data-sk-menu-back row for mobile drilldown.',
    'submenuMode supports auto, cascade and drilldown. Auto uses submenuMediaQuery, default (max-width: 40rem). One Escape closes the active level; Tab exits the chain.',
    'Keep submenu DOM and portal containers inside their active modal dialog or drawer. Logical menu ownership does not override native inertness or modal focus trapping.',
    'aria-disabled commands stay focusable but cannot execute. Selection closes the menu before the host callback/event so destination focus remains with the application.',
  ]),
  combobox: entry(['createCombobox'], ['[data-sk-combobox]'], [
    'loadOptions(query, signal) returns ComboboxItem[]. Superseded requests are aborted; late results are ignored. onSearch remains the legacy DOM callback.',
    'Prefer Combobox for one searchable choice. For Multi-select add data-sk-multiple to the input inside .sk-combobox--multi > .sk-combobox__field, or pass multiple: true to createCombobox. Keep allowCustom off for existing records.',
    'Bind submission to onChange or sk:combobox:change detail.values. Typing clears a single committed ID. Searching for another multi-select option preserves earlier IDs. Each chip removes one choice. See get_pattern({ id: "form-choices" }).',
    'Single inputs keep the selected value by default. displayLabel is opt-in; do not read labels as IDs.',
    'The controller owns its popup wrapper, token buttons and status message. Omit data-sk-combobox when initializing manually.',
  ]),
  'command-palette': entry(['createCommandPalette'], ['[data-sk-command-palette]'], [
    'sources receive query and AbortSignal and return CommandItem[]. The controller handles cancellation, modal focus, groups, errors and session recents.',
    'The host executes commands in onSelect or sk:command-palette:select. Prefix scoping and permission filtering belong to the provider.',
    'data-sk-palette-open targets the palette ID. Automatic initialization enables no global shortcut unless data-sk-palette-shortcut is set; manual default is Mod+K.',
  ]),
  'tree-view': entry(['createTree'], ['.sk-tree[role=tree]:not([data-sk-custom-tree])'], [
    'multiSelect or .sk-tree--multi enables aria-checked with tri-state parents. Disabled descendants are excluded from toggling.',
    'navigation: true or presence of data-sk-tree-navigation opts into route activation and requires unique nonempty data-value IDs. Remove the marker to disable it; the string false still enables it. Navigation cannot also be multi-select.',
    'Handle onActivate or sk:tree:activate once. With a manual controller, call setCurrent(id) after successful navigation; with automatic ownership, render aria-current=page from confirmed route state.',
    'Use data-sk-custom-tree and retain the manual controller when calling filter, setCurrent or revealCurrent. Filtering searches loaded labels only. revealCurrent() preserves focus by default and never unhides author-hidden items; request focus explicitly for a user action.',
    'loadChildren(item, signal) returns rendered HTMLElement treeitems for data-sk-loadable parents. Collapse/unmount aborts pending work. Expand again to retry.',
    'Set data-sk-custom-tree when supplying a provider manually. refresh() reconciles dynamic children and roving focus.',
  ]),
  slider: entry(['createSlider', 'createRangeSlider'], ['.sk-slider__input', '.sk-slider--range:not([data-sk-custom-slider])'], [
    'Range roots contain exactly two separately named native range inputs. Bounds cannot cross.',
    'Link exact number inputs through data-sk-slider-value="range-id". Set data-sk-custom-slider on manually initialized slider roots.',
    'createSlider emits sk:slider:change. createRangeSlider also emits sk:slider:range-change with the pair. Native form reset restores defaults.',
  ]),
  'file-upload': entry(['createUpload'], ['.sk-upload:not([data-sk-custom-upload])'], [
    'Without upload(file, signal, progress), the controller selects files only. maxBytes defaults to 10 MiB; data-sk-max-bytes is the declarative equivalent.',
    'Supply transport with data-sk-custom-upload and createUpload. Failed files can retry; removal and replacement abort their transport. Late callbacks cannot update settled or destroyed attempts.',
    'The application owns server validation and persistence. A successful local selection is not an upload.',
  ]),
  tabs: entry(['createTabs'], ['[data-sk-tabs]']),
  'segmented-control': entry(['createSegmented'], ['[data-sk-segmented]:not([data-sk-theme-control])'], ['For a local density choice, set data-sk-density-target to the results ID and data-value to comfortable, compact or dense. The application owns preference persistence.']),
  'top-bar': entry(['createMenu', 'enhance'], ['[data-sk-menu-trigger]', '[data-sk-theme-cycle]'], ['Menu buttons open named panels. Connect search to the product route and supply product-specific account actions.']),
  'text-field': entry(['enhance'], ['[data-sk-password-toggle]'], ['Optional reveal requires aria-controls and aria-pressed. Plain fields use native input behavior.']),
  'button-group': entry(['createSegmented'], ['[data-sk-segmented]:not([data-sk-theme-control])'], ['Only segmented/radiogroup variants need this controller. Ordinary button groups use native buttons.']),
  disclosure: entry(['createDisclosure'], ['[data-sk-disclosure]']),
  accordion: entry(['createAccordion'], ['[data-sk-accordion]']),
  'number-input': entry(['createNumberInput'], ['[data-sk-number]']),
  'tag-input': entry(['createTagInput'], ['[data-sk-tag-input]']),
  toolbar: entry(['createToolbar', 'enhance'], ['[data-sk-toolbar]', '[data-sk-toggle-pressed]'], ['Use pressed state only for toggles. Keep momentary commands application-owned.']),
  'date-picker': entry(['createDatePicker', 'createCalendar'], ['[data-sk-datepicker]'], ['Standalone calendars require explicit initialization.'], ['createCalendar']),
  'date-range-picker': entry(['createDateRange'], ['[data-sk-daterange]']),
  dialog: entry(['createDialog'], ['[data-sk-dialog]']),
  drawer: entry(['createDrawer'], ['[data-sk-drawer]'], ['Modal drawers make the background inert; docked drawers preserve normal page interaction. Destroy restores owned state.']),
  popover: entry(['createPopover'], ['[data-sk-popover-trigger]']),
  tooltip: entry(['createTooltip', 'enhance'], ['[data-sk-tooltip-target]', '[data-sk-tooltip]'], ['Copy triggers opt in with data-sk-copy-text and point aria-controls at selectable text.']),
  checkbox: entry(['createSelection'], ['[data-sk-selection]'], ['Single checkboxes are native. For a group use data-sk-select-all on the parent checkbox and data-sk-select-row on each choice. The parent reflects a mixed selection.']),
  table: entry(['createSelection', 'installTableSort'], ['[data-sk-selection]', '[data-sk-sort-table]'], ['Shift-click or Shift-Space selects a range of enabled visible rows. Local sorting uses data-sk-sort buttons and optional data-sk-sort-value on cells. Keep server sorting and pagination application-owned.']),
  switch: entry(['createAsyncSwitch'], [], ['Native checkbox/switch form state works without a controller. Persisted changes require an explicit onToggle callback.'], ['createAsyncSwitch']),
  toast: entry(['createToaster'], [], ['Create the toaster on the named live region and call show(). The application owns action outcomes.'], ['createToaster']),
  'save-state': entry([], [], ['Set data-state and visible text together. The application owns pending, saving, local, saved, error and conflict transitions.']),
  'activity-list': entry([], [], ['Render native list items. Place loading/error announcements outside the list and preserve existing content during retries.']),
  timeline: entry([], [], ['Use ordered lists and absolute timestamps. Native details handles expansion; event type and outcome must remain in text.']),
  'document-canvas': entry([], [], ['Native article composition; wide mode changes width, not storage or editing behavior.']),
  'content-header': entry([], [], ['Native context/actions composition; sticky offset and scroll padding must account for fixed application bars.']),
};

runtimeContracts.checkbox!.requirements = [
  { controller: 'createSelection', when: { attribute: 'data-sk-selection' }, description: 'The optional checkbox group keeps the select-all state synchronized with enabled visible choices.' },
];
runtimeContracts.table!.requirements = [
  { controller: 'createSelection', when: { attribute: 'data-sk-selection' }, description: 'The selection wrapper coordinates visible checkboxes and the linked bulk bar.' },
  { controller: 'installTableSort', when: { attribute: 'data-sk-sort-table' }, description: 'Local sort uses the data-sk-sort-table owner and data-sk-sort header buttons.' },
];
runtimeContracts['text-field']!.requirements = [
  { controller: 'enhance', when: { attribute: 'data-sk-password-toggle' }, description: 'Password visibility is opt-in.' },
];
Object.assign(runtimeContracts['side-nav']!, {
  purposes: ['navigation', 'disclosure'],
  stateOwnership: {
    controller: ['Branch expansion', 'Modal drawer focus and dismissal'],
    application: ['Current route and active ancestors', 'Collapsed rail and its expand control', 'Open documents'],
  },
  requirements: [
    { controller: 'createDisclosure', when: { className: 'sk-side-nav__toggle' }, autoMarker: 'data-sk-disclosure', description: 'Each separate branch toggle requires disclosure behavior.' },
    { controller: 'createDrawer', when: { className: 'sk-side-nav--drawer' }, autoMarker: 'data-sk-drawer', description: 'Only the explicit responsive drawer variant requires a drawer controller and a wired opener.' },
  ],
  capabilities: ['Nested link disclosures', 'Exact current route and ancestor presentation', 'Explicit responsive drawer variant', 'Application-owned collapsed rail expansion'],
} satisfies Partial<RuntimeContract>);

Object.assign(runtimeContracts.menu!, {
  purposes: ['commands'],
  stateOwnership: {
    controller: ['Owned menu items', 'Submenu expansion and focus', 'Dismissal and focus return'],
    application: ['Command outcomes', 'Permissions and unavailable reasons', 'Destination focus after navigation'],
  },
  requirements: [
    { controller: 'createMenu', when: { className: 'sk-menu' }, description: 'Initialize one root menu; data-sk-submenu items belong to that controller.' },
  ],
  capabilities: ['Nested command menus', 'Desktop cascade and mobile drilldown', 'One Escape per active layer', 'Focusable unavailable commands', 'Command focus handoff'],
} satisfies Partial<RuntimeContract>);

Object.assign(runtimeContracts['tree-view']!, {
  purposes: ['selection', 'navigation', 'disclosure'],
  stateOwnership: {
    controller: ['Roving focus', 'Expansion and pending loads', 'Loaded-node filtering', 'Selection in selection mode'],
    application: ['Route and current document', 'Stable node IDs', 'Child provider and permissions', 'Navigation outcomes'],
  },
  requirements: [
    { controller: 'createTree', when: { className: 'sk-tree' }, description: 'Tree keyboard behavior is required in selection and navigation modes.' },
    { controller: 'createTree', when: { attribute: 'data-sk-custom-tree' }, manualOnly: true, description: 'A custom tree provider requires one manually owned controller.' },
  ],
  identity: { attribute: 'data-value', requiredFor: 'Opt-in navigation mode', description: 'Unique nonempty IDs remain stable when labels or paths change.' },
  capabilities: ['Opt-in navigation activation', 'Separate current route and focus', 'Ancestor-preserving loaded-node filtering', 'Restore expansion and reveal current', 'Abortable lazy expansion', 'Tri-state selection'],
} satisfies Partial<RuntimeContract>);

for (const { id } of gridComponents) {
  runtimeContracts[id] = entry(['createDataGrid'], ['[data-sk-data-grid]'], [
    'One grid owns its tools and keyboard model. Supply stable row and column IDs.',
    'For a live service, omit automatic and demo markers and pass onEdit and onBulk to createDataGrid. Reject individual failures to preserve retry scope.',
  ]);
}
for (const id of enhancedProductIds) {
  const actions = productActions[id]!;
  const notes = ['Use one controller per group. Retain the child attributes in the reference markup.'];
  if (actions.length) notes.push('Handle sk:product:action synchronously and call preventDefault() to replace a local action. The action matches the button’s data-action value.');
  if (['save-bar', 'ai-review', 'background-jobs'].includes(id)) {
    notes.push('Remove data-sk-demo before connecting a service. The host then owns control availability, pending state, persistence, authorization, error recovery and announcements.');
  }
  runtimeContracts[id] = { ...entry(['installProductTools'], ['[data-sk-product-tool="' + id + '"]'], notes),
    capabilities: actions };
}

export function runtimeContract(id: string): RuntimeContract {
  return runtimeContracts[id] ?? entry([], [], ['Native markup and CSS provide presentation. Application code owns any data changes, navigation and persistence.']);
}
