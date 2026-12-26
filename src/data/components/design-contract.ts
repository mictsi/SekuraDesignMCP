import { z } from 'zod';
import { contrastRequirements } from '../semantic.js';
import { densities } from '../primitives.js';
import { PATCH_SOURCE } from '../migration.js';
import type { ComponentSpec } from './types.js';
import { gridComponents } from './grid-tools.js';
import { productComponents } from './product-tools.js';

/** Design guidance travels with the component, framework recipe and static manifest. */
export const designSchema = z.object({
  colorPairs: z.array(z.object({ foreground: z.string(), background: z.string(), use: z.string() })),
  statePriority: z.array(z.string()), simultaneousStates: z.array(z.string()),
  alignment: z.string(), fieldOrder: z.array(z.string()),
  sizing: z.object({ minInlineSize: z.string(), touchTarget: z.string(), densityHeights: z.record(z.string(), z.string()) }),
  overflow: z.string(), responsive: z.string(), testWidths: z.array(z.number()),
  variants: z.array(z.object({ className: z.string(), mechanism: z.enum(['css', 'composition', 'controller', 'scale']) })),
  outcomes: z.object({ loading: z.string(), empty: z.string(), error: z.string() }),
  example: z.string(), migration: z.string(),
});

const behavioralVariants = new Set([
  'sk-accordion--single', 'sk-disclosure--findable', 'sk-tree--multi', 'sk-tag-input--strict',
  'sk-combobox--async', 'sk-search--global',
]);
export function designContract(spec: ComponentSpec): z.infer<typeof designSchema> {
  const grid = gridComponents.some(c => c.id === spec.id);
  const tool = productComponents.some(c => c.id === spec.id);
  const data = spec.id === 'table' || grid;
  const field = spec.category === 'form';
  const actions = spec.category === 'action' || spec.id === 'page-header';
  const example = grid ? 'grid-lab.html' : tool ? 'workflows.html#' + (spec.id === 'background-jobs' ? 'jobs' : 'workflow-' + spec.id)
    : spec.id === 'combobox' ? 'form-lab.html#searchable-choices'
    : ['table', 'search-field'].includes(spec.id) ? 'example-list.html' : spec.id === 'page-header' ? 'example-detail.html' : 'component-' + spec.id + '.html';
  const pairs = contrastRequirements.filter(pair =>
    (pair.foreground === 'color-text-primary' && pair.background === 'color-surface-base') ||
    (spec.css.includes('--sk-' + pair.foreground) && spec.css.includes('--sk-' + pair.background)));
  return {
    colorPairs: pairs.map(({ foreground, background, use }) => ({ foreground, background, use })),
    statePriority: ['disabled', 'busy', 'invalid', 'pressed', 'selected', 'hover', 'rest'],
    simultaneousStates: ['Keep keyboard focus visible over selection, error and busy states.', 'Preserve the selected value and the reason a control is unavailable.'],
    alignment: field ? 'Start-align labels and hints. Align control boxes in one row using the same size and reserve a separate support row.'
      : actions ? 'Center equal-height controls within a wrapping action group. Align the group with the title line and keep descriptions underneath.'
      : data ? 'Start-align text, end-align numbers with tabular figures and keep headers aligned to their columns.'
      : 'Start-align multiline text. Center compact controls on their own row.',
    fieldOrder: field ? ['label', 'hint', 'control', 'error-or-counter'] : [],
    sizing: { minInlineSize: '0', touchTarget: 'var(--sk-layout-touch-target)',
      densityHeights: Object.fromEntries(Object.entries(densities).map(([id, density]) => [id, density.controlHeightMd])) },
    overflow: data ? 'Contain horizontal scrolling in the labelled results region. Preserve the row identity and actions.'
      : 'Wrap text and action groups. Give truncated text a keyboard-accessible full value.',
    responsive: grid ? 'Switch to cards when the columns no longer fit. Keep filters and selection.'
      : spec.id === 'side-nav' ? 'Use the modal drawer only for primary navigation under 64rem. Keep local links in flow.'
      : 'Let the container shrink, then stack in reading order. Test RTL and 200% text.',
    testWidths: [320, 390, 768, 1280],
    variants: [...spec.variants, ...spec.sizes].map(({ className }) => ({
      className, mechanism: className.includes('{n}') ? 'scale' : behavioralVariants.has(className) ? 'controller'
        : className && spec.css.includes('.' + className) ? 'css' : 'composition',
    })),
    outcomes: {
      loading: data ? 'Keep headers visible and set aria-busy on results.' : 'Keep the label and dimensions stable. Prevent duplicate writes.',
      empty: data ? 'Distinguish no records from no matches. Offer create or clear filters.' : 'Describe the next available action or intentionally omit the empty region.',
      error: field ? 'Keep the draft. Connect the error to the control and focus the first invalid field on submit.'
        : 'Preserve context and offer a retry scoped to failed operations.',
    },
    example, migration: `get_migration_guide({ componentId: "${spec.id}", fromVersion: "${PATCH_SOURCE}" })`,
  };
}
