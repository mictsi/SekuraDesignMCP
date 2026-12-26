import { designContract } from './design-contract.js';
import { enhancedProductIds } from './product-tools.js';
import { gridComponents } from './grid-tools.js';
import { parseFragment, serialize, type DefaultTreeAdapterMap } from 'parse5';
import type { ComponentSpec } from './types.js';
import { runtimeContract, type RuntimeContract } from '../behavior-contracts.js';
import { VERSION } from '../../lib/version.js';
import { componentEvents, componentMarkers, type EventContract } from './events.js';

export const rootClasses: Record<string, string> = {
  'segmented-control': 'sk-segmented', 'form-field': 'sk-field', 'text-field': 'sk-input',
  'search-field': 'sk-search', 'file-upload': 'sk-upload', 'number-input': 'sk-number',
  'date-range-picker': 'sk-date-range', 'status-indicator': 'sk-status',
  'loading-screen': 'sk-loading', 'stat-tile': 'sk-stat', 'description-list': 'sk-dl', 'tree-view': 'sk-tree',
  'document-canvas': 'sk-document',
};
export function rootClass(spec: ComponentSpec): string { return rootClasses[spec.id] ?? `sk-${spec.id}`; }

export const controllers: Record<string, string> = {
  ...Object.fromEntries(enhancedProductIds.map(id => [id, 'installProductTools'])),
  ...Object.fromEntries(gridComponents.map(({ id }) => [id, 'createDataGrid'])),
  'top-bar': 'enhance', 'code-block': 'enhance', 'user-picker': 'createCombobox', 'password-field': 'enhance',
  button: 'guardAction', 'icon-button': 'guardAction', 'split-button': 'createMenu',
  'tree-view': 'createTree', 'file-upload': 'createUpload',
  'command-palette': 'createCommandPalette',
  menu: 'createMenu', combobox: 'createCombobox', tabs: 'createTabs',
  disclosure: 'createDisclosure', accordion: 'createAccordion',
  'date-picker': 'createDatePicker', 'date-range-picker': 'createDateRange',
  'number-input': 'createNumberInput', 'tag-input': 'createTagInput', toolbar: 'createToolbar',
  'segmented-control': 'createSegmented', 'button-group': 'createSegmented',
  dialog: 'createDialog', drawer: 'createDrawer', popover: 'createPopover', tooltip: 'createTooltip',
  table: 'createSelection', switch: 'createAsyncSwitch', slider: 'createSlider',
};

export interface ImplementationSpec {
  design: ReturnType<typeof designContract>;
  runtime: RuntimeContract;
  rootClass: string;
  cssDependencies: string[];
  svgSymbols: string[];
  controller: string | null;
  behavior: 'controller' | 'native' | 'application';
  frameworkOutput: 'reference-recipe';
  applicationResponsibilities: string[];
  events: EventContract[];
  autoMarker: string | null;
  nativeReactExport: string | null;
  designKit: boolean;
}

/** Canonical markup carries the same markers that the distributable recognizes. */
export function referenceMarkup(spec: ComponentSpec): string {
  const fragment = parseFragment(spec.html);
  const openers: string[] = [];
  let surfaceCount = 0;
  const visit = (node: DefaultTreeAdapterMap['node']): void => {
    if ('tagName' in node) {
      const attr = (name: string): string | undefined => node.attrs.find(a => a.name === name)?.value;
      const set = (name: string, value = ''): void => { if (attr(name) === undefined) node.attrs.push({ name, value }); };
      const cls = attr('class')?.split(/\s+/) ?? [];
      if (cls.includes('sk-disclosure__trigger')) set('data-sk-disclosure', attr('aria-controls'));
      if (attr('role') === 'tablist') set('data-sk-tabs');
      if (attr('role') === 'radiogroup' && (cls.includes('sk-segmented') || cls.includes('sk-button-group--segmented'))) set('data-sk-segmented');
      if (attr('aria-haspopup') === 'menu' && attr('aria-controls') && attr('data-sk-submenu') === undefined) set('data-sk-menu-trigger', attr('aria-controls'));
      if (node.tagName === 'input' && attr('role') === 'combobox' && attr('aria-controls') && !attr('data-sk-tag-input') && spec.id !== 'command-palette') set('data-sk-combobox', attr('aria-controls'));
      if (spec.id === 'command-palette' && cls.includes('sk-command-palette')) {
        set('data-sk-command-palette'); set('id', 'command-palette-example'); set('hidden');
        openers.push(`<button type="button" class="sk-button sk-button--secondary" data-sk-palette-open="${attr('id')}">Open command palette</button>`);
      }
      if (node.tagName === 'dialog') {
        set('data-sk-dialog'); set('id', `${spec.id}-surface-${++surfaceCount}`);
        if (spec.id === 'dialog') openers.push(`<button type="button" class="sk-button sk-button--secondary" data-sk-dialog-open="${attr('id')}">Review project deletion</button>`);
      }
      if (spec.id === 'dialog' && node.tagName === 'input') set('data-sk-confirm-phrase', 'Website redesign');
      if (spec.id === 'dialog' && attr('value') === 'confirm') set('data-sk-confirm-button');
      if (cls.includes('sk-drawer')) { set('id', `${spec.id}-surface-${++surfaceCount}`); if (spec.id === 'drawer') openers.push(`<button type="button" class="sk-button sk-button--secondary" data-sk-drawer-open="${attr('id')}">Open ${cls.includes('sk-drawer--modal') ? 'filters' : 'details'}</button>`); set('data-sk-drawer'); set('data-sk-modal', cls.includes('sk-drawer--modal') ? 'true' : 'false'); }
      if (attr('popovertarget')) {
        set('data-sk-popover-trigger', attr('popovertarget')); set('aria-controls', attr('popovertarget'));
        node.attrs = node.attrs.filter(a => a.name !== 'popovertarget');
      }
      if (cls.includes('sk-popover')) { node.attrs = node.attrs.filter(a => a.name !== 'popover'); set('hidden'); }
      if (attr('aria-describedby') && spec.id === 'tooltip' && node.tagName === 'button') set('data-sk-tooltip-target', attr('aria-describedby'));
    }
    if ('childNodes' in node) node.childNodes.forEach(visit);
  };
  fragment.childNodes.forEach(visit);
  return openers.join('\n') + '\n' + serialize(fragment);
}

// Additional class families owned by a component alongside its primary root.
// A contextual selector such as .sk-split-pane .sk-field never transfers ownership.
const additionalFamilies: Record<string, string[]> = {
  'form-field': ['sk-field-row'],
  'text-field': ['sk-input-group'],
  select: ['sk-select-wrapper'],
  'radio-group': ['sk-radio'],
  'date-picker': ['sk-calendar'],
  toast: ['sk-toast-region'],
  spinner: ['sk-spinner-region'],
  skeleton: ['sk-skeleton-group'],
  card: ['sk-card-grid'],
  'stat-tile': ['sk-stat-grid'],
  avatar: ['sk-avatar-group', 'sk-avatar-with-name'],
  'code-block': ['sk-code'],
  'tree-view': ['sk-tree-panel'],
};

// These classes are inserted by controllers after the reference HTML is mounted.
const generatedFamilies: Record<string, string[]> = {
  'data-grid': ['sk-button', 'sk-input', 'sk-select'],
  'date-range-picker': ['sk-calendar'],
  'file-upload': ['sk-field'],
};

export function implementation(spec: ComponentSpec, catalogue: ComponentSpec[]): ImplementationSpec {
  const families = new Set(generatedFamilies[spec.id]);
  function collect(node: DefaultTreeAdapterMap['node']): void {
    if ('attrs' in node) for (const { name, value } of node.attrs) {
      if (name === 'data-sk-tooltip' && value) families.add('sk-tooltip');
      if (name === 'class') for (const cls of value.split(/\s+/)) families.add(cls.split(/__|--/, 1)[0]!);
    }
    if ('childNodes' in node) node.childNodes.forEach(collect);
  }
  collect(parseFragment(spec.html));
  const dependencies = catalogue.filter(c => c.id !== spec.id && (
    families.has(rootClass(c)) || additionalFamilies[c.id]?.some(name => families.has(name))
  )).map(c => c.id);
  return {
    design: designContract(spec),
    runtime: runtimeContract(spec.id),
    rootClass: rootClass(spec), cssDependencies: dependencies,
    svgSymbols: [...new Set([...spec.html.matchAll(/href="#(sk-[^"]+)"/g)].map(match => match[1]!))],
    controller: controllers[spec.id] ?? null,
    behavior: controllers[spec.id] ? 'controller' : ['text-field', 'textarea', 'select', 'checkbox', 'radio-group', 'link', 'time-picker', 'one-time-code', 'contextual-help', 'chart'].includes(spec.id) ? 'native' : 'application',
    frameworkOutput: 'reference-recipe',
    nativeReactExport: ({ button: 'Button', 'text-field': 'TextField', textarea: 'Textarea', select: 'Select', checkbox: 'Checkbox', switch: 'Switch', table: 'Table', 'side-nav': 'SideNav', dialog: 'Dialog', drawer: 'Drawer', badge: 'Badge', card: 'Card', alert: 'Alert' } as Record<string, string>)[spec.id] ?? null,
    designKit: ['button', 'text-field', 'textarea', 'select', 'checkbox', 'switch', 'table', 'side-nav', 'dialog', 'drawer', 'badge', 'card', 'alert'].includes(spec.id),
    events: componentEvents[spec.id] ?? [], autoMarker: componentMarkers[spec.id] ?? null,
    applicationResponsibilities: ['Provide real content and application state.', 'Handle persistence, permissions, network errors and navigation.', 'Include the listed SVG symbols in your icon sprite, or replace them with equivalent accessible icons.',
      ...(spec.id === 'switch' ? ['Pass an onToggle callback to createAsyncSwitch for persisted switches.'] : []),
      ...(['tree-view', 'file-upload', 'pagination'].includes(spec.id) ? ['See the worked examples; backend data and transport remain application-owned.'] : [])],
  };
}

export function componentManifest(catalogue: ComponentSpec[]) {
  return { schemaVersion: 1, version: VERSION, base: ['tokens.css', 'base.css'],
    dependencyRule: 'Load listed component CSS dependencies recursively, once each, or use sekura.css.',
    components: catalogue.map(c => ({ id: c.id, cssFile: `components/${c.id}.css`, ...c.implementation })),
  };
}
