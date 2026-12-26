import { enhancedProductIds, productActions } from './product-tools.js';
import { gridComponents } from './grid-tools.js';

/** Public events are shared by documentation, recipes and integration validation. */
export interface EventContract {
  name: string;
  detail: Record<string, string>;
  source: 'native' | 'controller';
  applicationRequired: boolean;
}
const event = (name: string, detail: Record<string, string> = {}, applicationRequired = false): EventContract => ({ name, detail, source: name.startsWith('sk:') ? 'controller' : 'native', applicationRequired });
const change = (name: string, key = 'value', type = 'string') => event(name, { [key]: type }, true);
export const componentEvents: Record<string, EventContract[]> = {
  'password-field': [event('input', {}, true)],
  'time-picker': [event('change', {}, true)],
  'one-time-code': [event('input', {}, true)],
  'user-picker': [change('sk:combobox:select'), event('input', {}, true)],
  'command-palette': [event('sk:command-palette:open'), event('sk:command-palette:close'), change('sk:command-palette:select', 'id')],
  button: [event('click', {}, true)], 'icon-button': [event('click', {}, true)],
  'split-button': [event('click', {}, true), change('sk:menu:select', 'value', 'string | null')],
  menu: [event('sk:menu:beforeopen'), event('sk:menu:open'), event('sk:menu:close'), change('sk:menu:select', 'value', 'string | null')],
  combobox: [event('sk:combobox:open'), event('sk:combobox:close'), event('sk:combobox:select', { value: 'string' }), event('sk:combobox:clear'), change('sk:combobox:change', 'values', 'string[]')],
  tabs: [event('sk:tabs:select', { id: 'string' })],
  'segmented-control': [change('sk:segmented:change')], 'button-group': [change('sk:segmented:change')],
  slider: [change('sk:slider:change', 'value', 'number'), change('sk:slider:range-change', 'values', '[number, number]')],
  'number-input': [change('sk:number:change', 'value', 'number | null')],
  'tag-input': [change('sk:taginput:change', 'tags', 'string[]')],
  'tree-view': [
    event('sk:tree:select', { item: 'HTMLElement (DOM only)', id: 'string | undefined', value: 'string | undefined', checked: '"true" | "false" | "mixed" | undefined' }, true),
    event('sk:tree:activate', { item: 'HTMLElement (DOM only)', id: 'string', value: 'string' }),
    event('sk:tree:expand', { item: 'HTMLElement (DOM only)', id: 'string | undefined', expanded: 'boolean' }),
    event('sk:tree:filter', { query: 'string', matched: 'number', total: 'number' }),
    event('sk:tree:error', { item: 'HTMLElement (DOM only)', id: 'string | undefined', error: '{ code: string; message: string }' }),
  ],
  'file-upload': [change('sk:upload:change', 'files', 'File[] (DOM only)')],
  table: [change('sk:selection:change', 'count', 'number')],
  'side-nav': [event('sk:disclosure:open'), event('sk:disclosure:close')],
  disclosure: [event('sk:disclosure:open'), event('sk:disclosure:close')],
  accordion: [event('sk:disclosure:open'), event('sk:disclosure:close')],
  dialog: [event('sk:dialog:open'), event('sk:dialog:close', { returnValue: 'string | undefined' })],
  drawer: [event('sk:drawer:open', { modal: 'boolean' }), event('sk:drawer:close')],
  popover: [event('sk:popover:open'), event('sk:popover:close')],
  'date-picker': [event('sk:datepicker:open'), event('sk:datepicker:close'), event('change', {}, true)],
  'date-range-picker': [event('change', {}, true)],
  'text-field': [event('input', {}, true)], textarea: [event('input', {}, true)],
  select: [event('change', {}, true)], checkbox: [event('change', {}, true), change('sk:selection:change', 'count', 'number')],
  'radio-group': [event('change', {}, true)], switch: [event('change', {}, true)],
};

/** Required marker for automatic enhancement, where CSS alone is insufficient. */
export const componentMarkers: Record<string, string> = {
  'password-field': 'data-sk-password-toggle', 'user-picker': 'data-sk-combobox',
  'command-palette': 'data-sk-command-palette',
  menu: 'data-sk-menu-trigger', 'split-button': 'data-sk-menu-trigger', combobox: 'data-sk-combobox',
  tabs: 'data-sk-tabs', 'segmented-control': 'data-sk-segmented',
  accordion: 'data-sk-accordion', disclosure: 'data-sk-disclosure',
  'date-picker': 'data-sk-datepicker', 'date-range-picker': 'data-sk-daterange',
  'number-input': 'data-sk-number', 'tag-input': 'data-sk-tag-input', toolbar: 'data-sk-toolbar',
  dialog: 'data-sk-dialog', drawer: 'data-sk-drawer', popover: 'data-sk-popover-trigger',
};

for (const { id } of gridComponents) {
  componentMarkers[id] = 'data-sk-data-grid';
  componentEvents[id] = [
    event('sk:grid:edit', { id: 'string', column: 'string', value: 'string' }),
    event('sk:grid:selection', { ids: 'string[]' }),
    event('sk:grid:bulk', { ids: 'string[]', failed: 'string[]' }),
    event('sk:grid:view', { count: 'number' }),
  ];
}
for (const id of enhancedProductIds) {
  componentMarkers[id] = 'data-sk-product-tool';
  const actions = productActions[id]!;
  componentEvents[id] = actions.length
    ? [event('sk:product:action', { tool: JSON.stringify(id), action: actions.map(a => JSON.stringify(a)).join(' | ') },
      ['save-bar', 'ai-review', 'background-jobs'].includes(id))]
    : [event(id === 'split-pane' ? 'input' : 'change')];
}
