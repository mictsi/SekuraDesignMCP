import type { ComponentSpec } from './types.js';

export const formComponents: ComponentSpec[] = [
  {
    id: 'form-field',
    name: 'Form field',
    category: 'form',
    status: 'stable',
    summary:
      'The wrapper that binds a label, hint, control and error message into one accessible unit. Every input in the system is wrapped by it — this is where the association work happens, so no individual control has to repeat it.',
    whenToUse: [
      'Around every text field, textarea, select, combobox, checkbox group, radio group, switch and file upload.',
    ],
    whenNotToUse: [
      'Around a search field in a toolbar, where the placeholder and icon carry the meaning and a visible label would be noise — use Search field, which handles its own labelling.',
    ],
    anatomy: [
      { part: 'Label', required: true, description: 'A real <label for>. Always visible; if the design says otherwise, the design is wrong more often than it is right.' },
      { part: 'Requirement marker', required: false, description: 'The word "Optional" on optional fields. Sekura marks the minority case, and never uses a bare asterisk.' },
      { part: 'Hint', required: false, description: 'Format guidance linked with aria-describedby. Place immediately after the label and before the control, in DOM and visual order. Reserve sk-field__support for validation feedback below the control.' },
      { part: 'Control', required: true, description: 'The input itself.' },
      { part: 'Error', required: false, description: 'Placed below the control, with an icon and text. Announced politely on blur, assertively on submit.' },
      { part: 'Character counter', required: false, description: 'Below the control, opposite the error. Announced only at thresholds, not on every keystroke.' },
    ],
    variants: [
      { name: 'Stacked', className: 'sk-field', description: 'Label above control.', use: 'Default. Works at every width, which is why it is the default.' },
      { name: 'Inline', className: 'sk-field--inline', description: 'Label beside control, wrapping to stacked when space runs out.', use: 'Dense settings screens and filter bars.' },
      { name: 'Horizontal', className: 'sk-field--horizontal', description: 'Fixed label column with the control alongside; collapses to stacked below the md breakpoint.', use: 'Long settings forms where a label column aids scanning.' },
    ],
    sizes: [
      { name: 'Small', className: 'sk-field--sm', height: 'control-height-sm', typeStyle: 'body-sm', description: 'Filter bars and inline editing.' },
      { name: 'Medium', className: '', height: 'control-height-md', typeStyle: 'body-md', description: 'Default.' },
      { name: 'Large', className: 'sk-field--lg', height: 'control-height-lg', typeStyle: 'body-md', description: 'Single-question screens and touch-first forms.' },
    ],
    states: [
      { name: 'Rest', description: 'Neutral border.', trigger: 'default' },
      { name: 'Invalid', description: 'Crimson border, error text and icon, aria-invalid="true".', trigger: '[data-invalid]' },
      { name: 'Valid', description: 'Only after server confirmation of something genuinely uncertain, such as a hostname availability check. Never as a reward for typing.', trigger: '[data-valid]' },
      { name: 'Disabled', description: 'Whole field dimmed, control not focusable.', trigger: '[data-disabled]' },
      { name: 'Read only', description: 'Value visible and selectable but not editable. Distinct from disabled — the value still matters.', trigger: '[data-readonly]' },
    ],
    props: [
      { name: 'label', type: 'string', required: true, description: 'Visible label text.' },
      { name: 'hint', type: 'string', description: 'Format guidance associated with the control; place immediately after the label, before the control.' },
      { name: 'error', type: 'string', description: 'Validation message. Presence switches the field to invalid.' },
      { name: 'optional', type: 'boolean', default: 'false', description: 'Marks the field "Optional". Required fields are unmarked.' },
      { name: 'layout', type: "'stacked' | 'inline' | 'horizontal'", default: "'stacked'", description: 'Label placement.' },
    ],
    tokensUsed: ['color-text-primary', 'color-text-secondary', 'color-status-danger-text', 'color-field-border-error', 'space-4', 'space-6', 'space-8'],
    darkMode:
      'Error text uses crimson-200 on dark rather than crimson-800, because the light-mode error colour sits near 1.5:1 on a dark page. The hint uses text-secondary in both themes rather than tertiary: on dark surfaces the tertiary step is legible but visually recedes so far that users stop noticing format guidance entirely. Field borders step lighter, not darker, so the control boundary keeps its 3:1 against the darker page.',
    accessibility: {
      role: 'No role of its own. It exists to wire up the relationships the control cannot express alone.',
      keyboard: [{ keys: 'Tab', action: 'Focus moves to the control. The wrapper is never a tab stop.' }],
      aria: [
        '<label for="{id}"> pointing at the control id. Wrapping the control in the label also works and is more robust against id collisions.',
        'aria-describedby on the control listing the hint id and, when present, the error id — in that order, because order determines reading order.',
        'aria-invalid="true" when the field has an error. Never leave a stale aria-invalid behind after the user fixes it.',
        'aria-required="true" only when the control is not a native required element.',
        'The error message container is role="alert" on submit-time errors, and aria-live="polite" for blur-time errors.',
      ],
      wcag: [
        '1.3.1 Info and Relationships — label, hint and error are programmatically associated.',
        '2.4.6 Headings and Labels.',
        '3.3.1 Error Identification.',
        '3.3.2 Labels or Instructions.',
        '3.3.3 Error Suggestion — say how to fix it, not just that it is wrong.',
        '4.1.3 Status Messages.',
      ],
      screenReader:
        'On focus, announces "<label>, <hint>, <control role>, invalid, <error>". This is why hint order matters: put format guidance before the error so it is heard first.',
      targetSize: 'The label is a click target that focuses the control, which materially enlarges the effective hit area of checkboxes and radios.',
    },
    content: [
      'Labels are nouns, sentence case, no trailing colon: "Reminder lead time", not "Time To Live:".',
      'Mark optional fields, not required ones — in most forms the required fields are the majority, and marking the majority is noise.',
      'Hints state the format positively: "Use lowercase letters, digits and hyphens", not "Must not contain uppercase".',
      'Errors say what is wrong and how to fix it: "Enter a number of days between 1 and 30", not "Invalid value".',
      'Never put the error in the placeholder — it disappears the moment the user types.',
    ],
    dos: [
      'For existing values people find by typing, prefer Combobox for one choice and Multi-select for many. See the form-choices pattern.',
      'Keep the label visible. A placeholder is not a label; it vanishes exactly when a user needs to check what they are filling in.',
      'Validate on blur for format, on submit for everything, and never on every keystroke.',
      'Preserve the user’s input when server validation fails.',
      'Use label, optional sk-field__hint, sk-field__control, then sk-field__support in that DOM order. Hints explain the label before entry; errors and counters belong after the control. Shared rows align all four tracks.',
      'Align the visible control boxes, not the outer label-and-hint wrappers. Use the same size and density for peer controls.',
      'Keep action buttons inside the same sk-field-row as the inputs: use sk-field-row__actions containing one sk-field-row__action-group for Apply/Reset or other peers. Hints belong directly below labels, before controls. The group wraps only when its available width is exhausted.',
    ],
    donts: [
      'Do not use placeholder text as the only label.',
      'Do not use colour alone to mark an invalid field — the icon and message do the work.',
      'Do not show a green tick simply because a field is non-empty.',
      'Do not clear a password field on a failed submit.',
    ],
    html: `<div class="sk-field">
  <label class="sk-field__label" for="reminder">
    Reminder lead time
    <span class="sk-field__optional">Optional</span>
  </label>
  <p class="sk-field__hint" id="reminder-hint">Days before the due date to send a reminder. Between 1 and 30.</p>
  <input class="sk-input" id="reminder" name="reminder" type="number" inputmode="numeric" min="1" max="30" step="1"
         aria-describedby="reminder-hint" />
  <p class="sk-field__error" id="reminder-error" aria-live="polite" hidden>Enter a whole number from 1 to 30.</p>
</div>

<!-- Invalid: error id appended to aria-describedby, aria-invalid set -->
<div class="sk-field" data-invalid>
  <label class="sk-field__label" for="hostname">Hostname</label>
  <p class="sk-field__hint" id="hostname-hint">Use lowercase letters, digits and internal hyphens.</p>
  <input class="sk-input" id="hostname" name="hostname" type="text" required
         value="Web-01" pattern="[a-z0-9]+(?:-+[a-z0-9]+)*" maxlength="63"
         aria-invalid="true" aria-describedby="hostname-hint hostname-error" />
  <p class="sk-field__error" id="hostname-error" aria-live="polite">
    <svg aria-hidden="true" focusable="false" width="16" height="16"><use href="#sk-icon-warning" /></svg>
    Enter a lowercase hostname such as web-01.
  </p>
</div>

<!-- Related fields and actions share label/hint/control/feedback tracks. -->
<form class="sk-field-row" method="get" action="example-list.html">
  <div class="sk-field">
    <label class="sk-field__label" for="filter-project">Project key</label>
    <p class="sk-field__hint" id="filter-project-hint">Leave blank to show all projects.</p>
    <input class="sk-input sk-field__control" id="filter-project" name="q" aria-describedby="filter-project-hint" />
    <div class="sk-field__support"></div>
  </div>
  <div class="sk-field">
    <label class="sk-field__label" for="filter-through">Through date</label>
    <input class="sk-input sk-field__control" id="filter-through" name="to" type="date" />
  </div>
  <div class="sk-field-row__actions">
    <div class="sk-field-row__action-group">
      <button class="sk-button sk-button--primary" type="submit">View projects</button>
      <button class="sk-button sk-button--ghost" type="reset">Reset</button>
    </div>
  </div>
</form>`,
    css: `/* Flex column: the field never sets a width, so it fills whatever flex or grid
   cell it is placed in and stays responsive without media queries. */
.sk-field {
  display: flex;
  flex-direction: column;
  gap: var(--sk-space-6);
  min-inline-size: 0;
}

/* Shared label/hint/control/feedback tracks keep wrapped labels and hints from
   shifting peer controls. Without subgrid support, retain a safe single column. */
.sk-field-row { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--sk-space-6) var(--sk-space-16); min-inline-size: 0; }
.sk-field-row > .sk-field, .sk-field-row__actions { display: grid; grid-template-rows: auto auto auto 1fr; grid-row: span 4; gap: var(--sk-space-6); min-inline-size: 0; }
@supports (grid-template-rows: subgrid) {
  .sk-field-row { grid-template-columns: repeat(auto-fit, minmax(min(14rem, 100%), 1fr)); }
  .sk-field-row > .sk-field, .sk-field-row__actions { grid-template-rows: subgrid; }
}
.sk-field-row > .sk-field > .sk-field__label { grid-row: 1; align-self: start; }
.sk-field-row > .sk-field > .sk-field__control, .sk-field-row__actions > * { grid-row: 3; align-self: start; min-inline-size: 0; }
.sk-field-row > .sk-field > .sk-field__hint { grid-row: 2; align-self: start; }
.sk-field-row > .sk-field > :is(.sk-field__error, .sk-field__footer) { grid-row: 4; }
.sk-field-row__actions > * { justify-self: start; }
/* One control-track cell owns the whole action group. Flex aligns button boxes
   and centres text links, while wrapping safely within the available column. */
.sk-field-row__action-group { display: flex; flex-wrap: wrap; align-items: center; gap: var(--sk-space-8); min-inline-size: 0; }
.sk-field-row__actions > .sk-field-row__action-group { justify-self: stretch; }
.sk-field-row__action-group > button { flex: 0 1 auto; align-self: stretch; }
.sk-field-row > .sk-field > .sk-field__support { grid-row: 4; }
.sk-field__support { display: flex; flex-direction: column; gap: var(--sk-space-6); min-inline-size: 0; }

.sk-field__label {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--sk-space-8);
  font-size: var(--sk-font-size-label-md);
  line-height: var(--sk-line-height-label-md);
  font-weight: var(--sk-font-weight-medium);
  color: var(--sk-color-text-primary);
}

.sk-field__optional {
  flex: 0 0 auto;
  font-size: var(--sk-font-size-body-xs);
  font-weight: var(--sk-font-weight-regular);
  color: var(--sk-color-text-tertiary);
}

.sk-field__hint {
  margin: 0;
  font-size: var(--sk-font-size-body-sm);
  line-height: var(--sk-line-height-body-sm);
  /* Secondary rather than tertiary: on dark surfaces tertiary recedes so far that
     users stop reading format guidance altogether. */
  color: var(--sk-color-text-secondary);
}

.sk-field__error {
  display: flex;
  align-items: flex-start;
  gap: var(--sk-space-6);
  margin: 0;
  font-size: var(--sk-font-size-body-sm);
  line-height: var(--sk-line-height-body-sm);
  color: var(--sk-color-status-danger-text);
}
.sk-field__error svg { flex: 0 0 auto; margin-block-start: 0.15em; fill: currentColor; }
.sk-field__error > span { flex: 1 1 auto; min-inline-size: 0; }

.sk-field__footer {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: var(--sk-space-8);
}
.sk-field__counter {
  flex: 0 0 auto;
  margin-inline-start: auto;
  font-size: var(--sk-font-size-body-xs);
  color: var(--sk-color-text-tertiary);
  font-variant-numeric: tabular-nums;
}

.sk-field[data-invalid] .sk-input:not(.sk-input-group > *, .sk-combobox__field > *),
.sk-field[data-invalid] .sk-input-group,
.sk-field[data-invalid] .sk-combobox__field,
.sk-field[data-invalid] .sk-select,
.sk-field[data-invalid] .sk-textarea {
  border-color: var(--sk-color-field-border-error);
  box-shadow: inset 0 0 0 1px var(--sk-color-field-border-error);
}

.sk-field[data-valid] .sk-input { border-color: var(--sk-color-field-border-success); }

.sk-field[data-disabled] .sk-field__label,
.sk-field[data-disabled] .sk-field__hint { color: var(--sk-color-text-secondary); }

/* --- Inline: wraps to stacked automatically, no breakpoint needed --- */
.sk-field--sm { --sk-control-size: var(--sk-control-height-sm); }
.sk-field--lg { --sk-control-size: var(--sk-control-height-lg); }
.sk-field--inline {
  flex-direction: row;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--sk-space-8) var(--sk-space-12);
}
.sk-field--inline .sk-field__label { flex: 0 0 auto; }
.sk-field--inline .sk-input { flex: 1 1 12rem; min-inline-size: 0; }
.sk-field--inline .sk-field__hint,
.sk-field--inline .sk-field__error { flex: 1 0 100%; }

/* --- Horizontal: label column, collapsing below md --- */
.sk-field--horizontal { flex-direction: column; }
@media (min-width: 48rem) {
  .sk-field--horizontal {
    display: grid;
    grid-template-columns: min(35%, 14rem) minmax(0, 1fr);
    gap: var(--sk-space-6) var(--sk-stack-gap);
    align-items: start;
    overflow-wrap: anywhere;
  }
  .sk-field--horizontal > * { grid-column: 2; min-inline-size: 0; }
  .sk-field--horizontal > .sk-field__label { grid-column: 1; grid-row: 1; padding-block-start: var(--sk-control-padding-block); }
  .sk-field--horizontal > .sk-field__hint { grid-column: 1; grid-row: 2; }
  .sk-field--horizontal > :is(.sk-field__control, .sk-input, .sk-select, .sk-textarea, .sk-input-group) { grid-row: 1; }
}
/* The error message is red text with a red icon. HCM discards both, so the
   only remaining signal is the words — which is why the message always states
   the problem rather than relying on its colour. The icon still needs a
   forced colour or it disappears entirely. */
@media (forced-colors: active) {
  .sk-field__error { color: CanvasText; }
  .sk-field__error svg { fill: CanvasText; }
}
`,
    related: ['text-field', 'textarea', 'combobox', 'select', 'checkbox', 'radio-group', 'switch'],
  },

  {
    id: 'text-field',
    name: 'Text field',
    category: 'form',
    status: 'stable',
    summary: 'Single-line text entry. The most used control in any application, and the one most often shipped without a real label.',
    whenToUse: [
      'Short freeform text, numbers, emails, URLs, search terms within a form.',
      'Values with no fixed set of options.',
    ],
    whenNotToUse: [
      'More than roughly 80 characters of expected input — use Textarea.',
      'A known set of options — use Select or Radio group.',
      'A value the user picks rather than types — use Combobox or Date picker.',
    ],
    anatomy: [
      { part: 'Input', required: true, description: 'A native <input> with the right type and inputmode.' },
      { part: 'Leading adornment', required: false, description: 'An icon or fixed prefix such as "https://".' },
      { part: 'Trailing adornment', required: false, description: 'A unit ("seconds"), a clear button, or a password reveal toggle.' },
    ],
    variants: [
      { name: 'Default', className: 'sk-input', description: 'Bordered box.', use: 'Everywhere.' },
      { name: 'With adornments', className: 'sk-input-group', description: 'Prefix and/or suffix attached to the field.', use: 'Units, protocols, currency, inline actions.' },
      { name: 'Monospace', className: 'sk-input--mono', description: 'Monospace with tabular figures.', use: 'Identifiers, hostnames, keys, hashes, IP addresses — anything where character-by-character comparison matters.' },
    ],
    sizes: [
      { name: 'Small', className: 'sk-input--sm', height: 'control-height-sm', typeStyle: 'body-sm', description: 'Filter bars, inline table editing.' },
      { name: 'Medium', className: '', height: 'control-height-md', typeStyle: 'body-md', description: 'Default.' },
      { name: 'Large', className: 'sk-input--lg', height: 'control-height-lg', typeStyle: 'body-md', description: 'Touch-first and single-question screens.' },
    ],
    states: [
      { name: 'Rest', description: 'Neutral border at 3:1.', trigger: 'default' },
      { name: 'Hover', description: 'Border steps one level stronger.', trigger: ':hover' },
      { name: 'Focus', description: 'Focus ring plus a stronger border. Focus is never signalled by the ring alone.', trigger: ':focus-visible' },
      { name: 'Invalid', description: 'Crimson border and inset ring.', trigger: '[aria-invalid="true"]' },
      { name: 'Disabled', description: 'Sunken fill, disabled text, not focusable.', trigger: ':disabled' },
      { name: 'Read only', description: 'Subtle fill, normal text, still focusable and selectable.', trigger: '[readonly]' },
    ],
    props: [
      { name: 'type', type: "'text' | 'email' | 'url' | 'tel' | 'number' | 'password'", default: "'text'", description: 'Native input type. Drives mobile keyboard and browser validation.' },
      { name: 'inputMode', type: 'string', description: 'Refines the on-screen keyboard independently of type, e.g. numeric for a PIN that must stay a string.' },
      { name: 'autoComplete', type: 'string', description: 'Required for anything about the user (WCAG 1.3.5). Use "off" only where it is genuinely wrong.' },
      { name: 'prefix', type: 'ReactNode', description: 'Leading adornment.' },
      { name: 'suffix', type: 'ReactNode', description: 'Trailing adornment.' },
      { name: 'mono', type: 'boolean', default: 'false', description: 'Monospace with tabular figures.' },
    ],
    tokensUsed: ['color-field-bg', 'color-field-border', 'color-field-border-hover', 'color-field-border-error', 'color-text-primary', 'color-text-placeholder', 'color-focus-ring', 'radius-md'],
    darkMode:
      'The field background is surface-base (the *page* colour), not a lighter raised colour — a lighter well on a dark page reads as disabled to most people, the opposite of the intent. Use color-field-border for an audited control boundary and color-text-placeholder for bright neutral placeholder text. Never reuse light-mode text values or reduce input text opacity in dark mode. Browser autofill styling is explicitly overridden, because Chrome injects a hard-coded pale yellow that is unreadable in dark mode.',
    accessibility: {
      role: 'Native <input>.',
      keyboard: [
        { keys: 'Tab', action: 'Focus.' },
        { keys: 'Standard text editing keys', action: 'Handled natively. Do not intercept them.' },
        { keys: 'Escape', action: 'Clears the field only when a clear button is present, and only as a documented convenience.' },
      ],
      aria: [
        'Labelled by the Form field wrapper. Never rely on placeholder as the accessible name.',
        'aria-describedby for hint and error.',
        'aria-invalid on failure.',
        'autocomplete tokens on any field collecting information about the user — this is WCAG 1.3.5, not an optimisation.',
        'For number entry prefer type="text" with inputmode="numeric" and pattern, avoiding the spinner and its scroll-wheel accidents.',
      ],
      wcag: [
        '1.3.5 Identify Input Purpose.',
        '1.4.11 Non-text Contrast — the border is the control boundary.',
        '2.4.7 Focus Visible.',
        '3.3.2 Labels or Instructions.',
        '2.5.3 Label in Name.',
      ],
      screenReader: 'Announced as "<label>, edit text, <value>, <hint>". Invalid fields append "invalid entry" plus the error text.',
      targetSize: 'Height at every size exceeds 24px. Adornment buttons inside the field carry their own 24px hit area.',
    },
    content: [
      'Placeholders show an example, never an instruction: "website-redesign", not "Enter hostname".',
      'Put units in a suffix adornment rather than the label: "Reminder" with a "days" suffix beats "Reminder (days)".',
      'Do not pre-fill a field with a value the user must change.',
    ],
    dos: [
      'Set autocomplete on every field about the user.',
      'Match field width to expected content length — a 4-digit year field should not be 40 characters wide. This is a real affordance, not decoration.',
      'Use type="text" with inputmode="numeric" for identifiers that merely look numeric, such as postcodes and account numbers.',
    ],
    donts: [
      'Do not use a placeholder as a label.',
      'Do not block characters silently as the user types.',
      'Do not use type="number" for anything that is not a true quantity.',
      'Do not disable paste. It breaks password managers and is a security anti-pattern.',
    ],
    html: `<div class="sk-field">
  <label class="sk-field__label" for="host">Hostname</label>
  <input class="sk-input sk-input--mono" id="host" name="host" type="text"
         placeholder="website-redesign" autocomplete="off" spellcheck="false" />
</div>

<!-- With adornments -->
<div class="sk-field">
  <label class="sk-field__label" for="ttl2">Reminder lead time</label>
  <div class="sk-input-group">
    <input class="sk-input" id="ttl2" type="text" inputmode="numeric" pattern="[0-9]*" value="3600" />
    <span class="sk-input-group__suffix" aria-hidden="true">seconds</span>
  </div>
</div>

<!-- Password with a reveal toggle -->
<div class="sk-field">
  <label class="sk-field__label" for="pw">Password</label>
  <div class="sk-input-group">
    <input class="sk-input" id="pw" type="password" autocomplete="current-password" />
    <button type="button" class="sk-input-group__action" data-sk-password-toggle aria-pressed="false" aria-controls="pw">
      <svg aria-hidden="true" focusable="false" width="16" height="16"><use href="#sk-icon-eye" /></svg>
      <span class="sk-visually-hidden">Show password</span>
    </button>
  </div>
</div>`,
    css: `.sk-input {
  /* No fixed width: the field fills its flex or grid cell. Width is communicated
     by flex-basis at the call site, never hard-coded here. */
  inline-size: 100%;
  min-inline-size: 0;
  min-block-size: var(--sk-control-size, var(--sk-control-height-md));
  padding-inline: var(--sk-control-padding-inline);
  padding-block: max(0px, calc((var(--sk-control-size, var(--sk-control-height-md)) - 1lh - 2 * var(--sk-border-width-hairline)) / 2));
  background-color: var(--sk-color-field-bg);
  border: var(--sk-border-width-hairline) solid var(--sk-color-field-border);
  border-radius: var(--sk-radius-md);
  color: var(--sk-color-text-primary);
  font-family: var(--sk-font-family-sans);
  font-size: var(--sk-font-size-body-md);
  line-height: 1.25;
  transition:
    border-color var(--sk-duration-fast) var(--sk-easing-standard),
    background-color var(--sk-duration-fast) var(--sk-easing-standard);
}

/* Native single-line editors clamp their used line height to the font's normal
   metrics. Let 1lh use those same metrics when calculating padding; a smaller
   author line height otherwise adds extra intrinsic height in Firefox. Keep
   automatic sizing so enlarged text can still grow the control. */
input.sk-input { line-height: normal; }

/* Native date editors otherwise add internal padding on top of field padding. */
.sk-input:is([type="date"], [type="time"], [type="datetime-local"]) {
  block-size: max(var(--sk-control-size, var(--sk-control-height-md)), calc(1lh + 2 * var(--sk-border-width-hairline)));
  padding-block: 0;
}
.sk-input::-webkit-datetime-edit { padding: 0; }

.sk-input::placeholder { color: var(--sk-color-text-placeholder); opacity: 1; }
.sk-input:hover:not(:disabled, [readonly]) { border-color: var(--sk-color-field-border-hover); }

.sk-input:focus-visible {
  outline: var(--sk-focus-ring-width) solid var(--sk-color-focus-ring);
  outline-offset: var(--sk-focus-ring-offset);
  /* Border strengthens too: the ring alone disappears in forced-colours mode. */
  border-color: var(--sk-color-border-interactive);
}

.sk-input:disabled {
  background-color: var(--sk-color-field-bg-disabled);
  border-color: var(--sk-color-border-disabled);
  color: var(--sk-color-text-disabled);
  -webkit-text-fill-color: currentColor;
  opacity: 1;
  cursor: not-allowed;
}

.sk-input[readonly] {
  background-color: var(--sk-color-field-bg-readonly);
  border-color: var(--sk-color-border-subtle);
}

.sk-input--mono {
  font-family: var(--sk-font-family-mono);
  font-size: var(--sk-font-size-code-md);
  font-variant-numeric: tabular-nums;
}

.sk-input--sm { --sk-control-size: var(--sk-control-height-sm); min-block-size: var(--sk-control-height-sm); padding-inline: var(--sk-space-8); font-size: var(--sk-font-size-body-sm); }
.sk-input--lg { --sk-control-size: var(--sk-control-height-lg); min-block-size: var(--sk-control-height-lg); padding-inline: var(--sk-space-16); }

/* Chrome injects a hard-coded pale yellow autofill background that is unreadable
   in dark mode. There is no supported property to change it, so we paint over it
   with a large inset shadow and keep the caret and text under our own control. */
.sk-input:-webkit-autofill,
.sk-input:-webkit-autofill:hover,
.sk-input:-webkit-autofill:focus {
  -webkit-text-fill-color: var(--sk-color-text-primary);
  -webkit-box-shadow: 0 0 0 100px var(--sk-color-field-bg) inset;
  caret-color: var(--sk-color-text-primary);
  transition: background-color 100000s ease-in-out 0s;
}

/* --- Adornment group --- */
.sk-input-group {
  display: flex;
  align-items: stretch;
  inline-size: 100%;
  min-inline-size: 0;
  border: var(--sk-border-width-hairline) solid var(--sk-color-field-border);
  border-radius: var(--sk-radius-md);
  background-color: var(--sk-color-field-bg);
  overflow: hidden;
}
.sk-input-group:focus-within {
  outline: var(--sk-focus-ring-width) solid var(--sk-color-focus-ring);
  outline-offset: var(--sk-focus-ring-offset);
  border-color: var(--sk-color-border-interactive);
}
/* The input takes all remaining space; adornments never shrink. */
.sk-input-group > .sk-input {
  flex: 1 1 auto;
  min-inline-size: 0;
  border: none;
  border-radius: 0;
  min-block-size: calc(var(--sk-control-size, var(--sk-control-height-md)) - 2 * var(--sk-border-width-hairline));
  background: transparent;
}
.sk-input-group > .sk-input:focus-visible { outline: none; }

/* Preserve the focus outline while marking the visible field boundary.
   Adorned and multi-select fields draw that boundary on the wrapper. */
.sk-input[aria-invalid="true"]:not(.sk-input-group > *, .sk-combobox__field > *),
.sk-input-group:has(> .sk-input[aria-invalid="true"]) {
  border-color: var(--sk-color-field-border-error);
  box-shadow: inset 0 0 0 1px var(--sk-color-field-border-error);
}

.sk-input-group__prefix,
.sk-input-group__suffix {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  padding-inline: var(--sk-space-12);
  background-color: var(--sk-color-surface-sunken);
  color: var(--sk-color-text-secondary);
  font-size: var(--sk-font-size-body-sm);
  white-space: nowrap;
}
.sk-input-group__prefix { border-inline-end: var(--sk-border-width-hairline) solid var(--sk-color-border-subtle); }
.sk-input-group__suffix { border-inline-start: var(--sk-border-width-hairline) solid var(--sk-color-border-subtle); }

.sk-input-group__action {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  inline-size: var(--sk-control-height-md);
  border: none;
  background: transparent;
  color: var(--sk-color-text-secondary);
  cursor: pointer;
}
.sk-input-group__action:not(:has(svg)) {
  inline-size: auto;
  max-inline-size: 50%;
  min-inline-size: var(--sk-control-height-md);
  padding-inline: var(--sk-control-padding-inline);
  font-size: var(--sk-font-size-body-sm);
  overflow-wrap: anywhere;
}
.sk-input-group__action:hover { background-color: var(--sk-color-surface-hover); color: var(--sk-color-text-primary); }
.sk-input-group__action[aria-pressed] { border-inline-start: 2px solid transparent; }
.sk-input-group__action[aria-pressed="true"] { background-color: var(--sk-color-surface-selected); color: var(--sk-color-text-brand); border-inline-start-color: currentColor; }
.sk-input-group__action:focus-visible { outline: var(--sk-focus-ring-width) solid var(--sk-color-focus-ring); outline-offset: -3px; }
.sk-input-group__action > svg { fill: currentColor; }
@media (pointer: coarse) {
  .sk-input-group__action {
    min-inline-size: var(--sk-layout-touch-target);
    min-block-size: var(--sk-layout-touch-target);
    margin-block: calc(-1 * var(--sk-border-width-hairline));
  }
}

/* Native datalist indicators may appear only on hover. Paint a permanent,
   theme-aware affordance for datalists and editable comboboxes. Keep the native
   indicator hit area, so its browser-provided action remains available. */
.sk-input[list], .sk-input[role="combobox"]:not([data-sk-tag-input]) {
  padding-inline-end: var(--sk-space-32);
  background-image: linear-gradient(45deg, transparent 50%, currentColor 50%), linear-gradient(135deg, currentColor 50%, transparent 50%);
  background-size: 0.3rem 0.3rem;
  background-position: right calc(var(--sk-space-12) + 0.3rem) center, right var(--sk-space-12) center;
  background-repeat: no-repeat;
}
.sk-input[list]:dir(rtl), .sk-input[role="combobox"]:not([data-sk-tag-input]):dir(rtl) {
  background-position: left var(--sk-space-12) center, left calc(var(--sk-space-12) + 0.3rem) center;
}
.sk-input[list]::-webkit-calendar-picker-indicator { opacity: 0; }
@media (forced-colors: active) {
  .sk-input[list], .sk-input[role="combobox"]:not([data-sk-tag-input]) { forced-color-adjust: none; color: FieldText; background-color: Field; border-color: ButtonBorder; }
  .sk-input[list]:disabled, .sk-input[role="combobox"]:disabled { color: GrayText; border-color: GrayText; }
}

@media (forced-colors: active) {
  .sk-input { border-color: ButtonBorder; }
  .sk-input:focus-visible { outline-color: Highlight; }
}`,
    related: ['form-field', 'textarea', 'combobox', 'search-field'],
  },

  {
    id: 'textarea',
    name: 'Textarea',
    category: 'form',
    status: 'stable',
    summary: 'Multi-line text entry that grows with its content rather than trapping the user in a small scrolling box.',
    whenToUse: ['Descriptions, comments, change reasons, notes, pasted configuration blocks.'],
    whenNotToUse: ['Short single-line values — use Text field.', 'Rich formatted content — use a dedicated editor.'],
    anatomy: [
      { part: 'Textarea', required: true, description: 'Native <textarea>, auto-growing up to a maximum then scrolling.' },
      { part: 'Character counter', required: false, description: 'Shown when a limit exists. Announced at thresholds only.' },
      { part: 'Resize handle', required: false, description: 'Vertical resize only. Horizontal resize breaks layouts.' },
    ],
    variants: [
      { name: 'Default', className: 'sk-textarea', description: 'Fixed rows, user-resizable vertically.', use: 'Most cases.' },
      { name: 'Auto-grow', className: 'sk-textarea--auto', description: 'Grows to fit content up to a max height.', use: 'Comment boxes and chat composers.' },
      { name: 'Monospace', className: 'sk-textarea--mono', description: 'Monospace, no spellcheck, no autocapitalise.', use: 'Configuration, task exports, certificates, JSON.' },
    ],
    sizes: [
      { name: 'Small', className: 'sk-textarea--sm', height: '3 rows', typeStyle: 'body-sm', description: 'Inline notes.' },
      { name: 'Medium', className: '', height: '4 rows', typeStyle: 'body-md', description: 'Default.' },
      { name: 'Large', className: 'sk-textarea--lg', height: '8 rows', typeStyle: 'body-md', description: 'Pasted blocks of configuration.' },
    ],
    states: [
      { name: 'Rest', description: 'Neutral border.', trigger: 'default' },
      { name: 'Focus', description: 'Ring plus stronger border.', trigger: ':focus-visible' },
      { name: 'Invalid', description: 'Crimson border and message.', trigger: '[aria-invalid="true"]' },
      { name: 'Near limit', description: 'Counter turns amber at 90% of the limit and crimson past it.', trigger: '[data-counter-state]' },
      { name: 'Disabled', description: 'Sunken fill, not focusable.', trigger: ':disabled' },
    ],
    props: [
      { name: 'rows', type: 'number', default: '4', description: 'Initial visible rows.' },
      { name: 'maxLength', type: 'number', description: 'Character limit. Enables the counter.' },
      { name: 'autoGrow', type: 'boolean', default: 'false', description: 'Grow to fit content up to maxBlockSize.' },
      { name: 'mono', type: 'boolean', default: 'false', description: 'Monospace, spellcheck off.' },
    ],
    tokensUsed: ['color-field-bg', 'color-field-border', 'color-text-primary', 'color-focus-ring', 'color-status-warning-text', 'radius-md'],
    darkMode:
      'Identical token strategy to Text field. The one addition is the counter, whose amber warning colour must step from amber-800 to amber-200: amber is the hue that degrades worst when a light-mode value is reused on dark, because mid-amber sits at roughly 2:1 against a near-black page and reads as a dull brown.',
    accessibility: {
      role: 'Native <textarea>.',
      keyboard: [
        { keys: 'Tab', action: 'Moves focus out of the textarea, it does not insert a tab. Do not change this — trapping Tab inside a textarea strands keyboard users.' },
        { keys: 'Enter', action: 'Inserts a newline. If Enter submits, that must be an explicit, documented affordance with a visible hint.' },
      ],
      aria: [
        'Labelled by the Form field wrapper.',
        'aria-describedby includes the counter so the limit is announced on focus, not discovered at the limit.',
        'The counter live region is aria-live="polite" and updates only at 90% and 100% — announcing every keystroke makes the control unusable with a screen reader.',
      ],
      wcag: ['1.3.1 Info and Relationships.', '3.3.2 Labels or Instructions.', '4.1.3 Status Messages.', '2.1.2 No Keyboard Trap.'],
      screenReader: 'Announced as "<label>, edit text, multiline". The limit is read from the description on focus.',
      targetSize: 'Well exceeds minimums. The resize handle is a native affordance and exempt.',
    },
    content: [
      'State the limit before the user hits it, in the hint: "Up to 500 characters".',
      'Counters count down remaining, not up — "120 remaining" is more actionable than "380/500".',
      'For a change reason, prompt for the why: "Why are you making this change?" beats "Comment".',
    ],
    dos: [
      'Allow vertical resize.',
      'Turn off spellcheck and autocapitalise for technical content.',
      'Let the user exceed a soft limit and warn, rather than silently truncating.',
    ],
    donts: [
      'Do not allow horizontal resize.',
      'Do not hard-block typing at the limit without any feedback.',
      'Do not make Enter submit unless you say so visibly.',
    ],
    html: `<div class="sk-field">
  <label class="sk-field__label" for="reason">Reason for change</label>
  <p class="sk-field__hint" id="reason-hint">Recorded in the audit log. Up to 500 characters.</p>
  <textarea class="sk-textarea" id="reason" name="reason" rows="4" maxlength="500"
            aria-describedby="reason-hint reason-count"></textarea>
  <div class="sk-field__footer">
    <span class="sk-field__counter" id="reason-count" aria-live="polite">500 characters remaining</span>
  </div>
</div>`,
    css: `.sk-textarea {
  inline-size: 100%;
  min-inline-size: 0;
  padding: var(--sk-control-padding-block) var(--sk-control-padding-inline);
  background-color: var(--sk-color-field-bg);
  border: var(--sk-border-width-hairline) solid var(--sk-color-field-border);
  border-radius: var(--sk-radius-md);
  color: var(--sk-color-text-primary);
  font-family: var(--sk-font-family-sans);
  font-size: var(--sk-font-size-body-md);
  line-height: var(--sk-line-height-body-md);
  /* Vertical only: horizontal resize lets a user break the surrounding layout. */
  resize: vertical;
  min-block-size: calc(var(--sk-line-height-body-md) * 3);
  transition: border-color var(--sk-duration-fast) var(--sk-easing-standard);
}

.sk-textarea::placeholder { color: var(--sk-color-text-placeholder); opacity: 1; }
.sk-textarea:hover:not(:disabled, [readonly]) { border-color: var(--sk-color-field-border-hover); }
.sk-textarea:focus-visible {
  outline: var(--sk-focus-ring-width) solid var(--sk-color-focus-ring);
  outline-offset: var(--sk-focus-ring-offset);
  border-color: var(--sk-color-border-interactive);
}
.sk-textarea[aria-invalid="true"]:not(:disabled) {
  border-color: var(--sk-color-field-border-error);
  box-shadow: inset 0 0 0 1px var(--sk-color-field-border-error);
}
.sk-textarea:disabled {
  background-color: var(--sk-color-field-bg-disabled);
  border-color: var(--sk-color-border-disabled);
  color: var(--sk-color-text-disabled);
  -webkit-text-fill-color: currentColor;
  opacity: 1;
  cursor: not-allowed;
  resize: none;
}

.sk-textarea--mono {
  font-family: var(--sk-font-family-mono);
  font-size: var(--sk-font-size-code-md);
  white-space: pre;
  overflow-wrap: normal;
  overflow-x: auto;
}

.sk-textarea--auto {
  resize: none;
  overflow-y: auto;
  max-block-size: 20rem;
  /* field-sizing lets the browser grow the control natively where supported;
     the JS auto-grow fallback is only needed for older engines. */
  field-sizing: content;
}

.sk-textarea--sm { font-size: var(--sk-font-size-body-sm); min-block-size: calc(var(--sk-line-height-body-sm) * 3); }
.sk-textarea--lg { min-block-size: calc(var(--sk-line-height-body-md) * 8); }

.sk-field__counter[data-counter-state="warning"] { color: var(--sk-color-status-warning-text); }
.sk-field__counter[data-counter-state="over"] { color: var(--sk-color-status-danger-text); font-weight: var(--sk-font-weight-medium); }
@media (forced-colors: active) {
  .sk-textarea { border-color: CanvasText; }
  .sk-textarea:focus-visible { outline-color: Highlight; }
  .sk-textarea:disabled { color: GrayText; border-color: GrayText; }
}
`,
    related: ['form-field', 'text-field', 'code-block'],
  },

  {
    id: 'select',
    name: 'Select',
    category: 'form',
    status: 'stable',
    summary:
      'Choose one value from a known, closed list. Built on the native <select>, because the native control gets mobile pickers, keyboard type-ahead and assistive technology support for free.',
    whenToUse: [
      'A short, familiar list with one answer and no need to type to filter.',
      'Compact choices such as sort order or a reporting period where a native mobile picker is useful.',
    ],
    whenNotToUse: [
      'Options people need to compare side by side. Use a Radio group.',
      'A single setting that takes effect immediately. Use a Switch.',
      'Searchable single selection. Prefer Combobox for people, locations and other named records.',
      'Multiple selection. Prefer searchable Multi-select or visible checkboxes for a few options.',
    ],
    anatomy: [
      { part: 'Select', required: true, description: 'Native <select>.' },
      { part: 'Chevron', required: true, description: 'A permanent CSS chevron using currentColor. It remains visible before hover and is decorative.' },
      { part: 'Placeholder option', required: false, description: 'A disabled, selected, hidden first option when there is genuinely no default.' },
      { part: 'Option groups', required: false, description: '<optgroup> for long lists.' },
    ],
    variants: [
      { name: 'Default', className: 'sk-select', description: 'Bordered.', use: 'Forms.' },
      { name: 'Quiet', className: 'sk-select--quiet', description: 'Borderless until hover.', use: 'Toolbars and filter bars where several controls sit in a row.' },
    ],
    sizes: [
      { name: 'Small', className: 'sk-select--sm', height: 'control-height-sm', typeStyle: 'body-sm', description: 'Filter bars.' },
      { name: 'Medium', className: '', height: 'control-height-md', typeStyle: 'body-md', description: 'Default.' },
      { name: 'Large', className: 'sk-select--lg', height: 'control-height-lg', typeStyle: 'body-md', description: 'Touch-first.' },
    ],
    states: [
      { name: 'Rest', description: 'Neutral border, chevron at text-secondary.', trigger: 'default' },
      { name: 'Hover', description: 'Border strengthens.', trigger: ':hover' },
      { name: 'Focus', description: 'Ring plus stronger border.', trigger: ':focus-visible' },
      { name: 'Placeholder shown', description: 'Text uses placeholder colour so an unmade choice is visibly distinct from a made one.', trigger: '[data-placeholder]' },
      { name: 'Invalid', description: 'Crimson border.', trigger: '[aria-invalid="true"]' },
      { name: 'Disabled', description: 'Sunken fill.', trigger: ':disabled' },
    ],
    props: [
      { name: 'placeholder', type: 'string', description: 'Text for the empty option. Omit when a sensible default exists — a pre-selected sensible default is better than forcing a choice.' },
      { name: 'options', type: 'Array<{value, label, disabled?, group?}>', required: true, description: 'The list.' },
      { name: 'quiet', type: 'boolean', default: 'false', description: 'Borderless toolbar treatment.' },
    ],
    tokensUsed: ['color-field-bg', 'color-field-border', 'color-text-primary', 'color-text-placeholder', 'color-focus-ring', 'radius-md'],
    darkMode:
      'The permanent chevron inherits currentColor for neutral, readable contrast in every theme. Native option lists follow color-scheme; forced colors restore the native arrow.',
    accessibility: {
      role: 'Native <select>.',
      keyboard: [
        { keys: 'Tab', action: 'Focus.' },
        { keys: 'Space / Enter / Alt+Down', action: 'Open the list.' },
        { keys: 'Arrow Up / Down', action: 'Move through options. On some platforms this changes the value directly while closed, which is native behaviour and must not be blocked.' },
        { keys: 'Type-ahead', action: 'Jump to an option by typing its first characters. Free with the native element.' },
        { keys: 'Escape', action: 'Close without changing.' },
      ],
      aria: [
        'Labelled by the Form field wrapper.',
        'A placeholder option must be disabled and hidden so it cannot be re-selected once a real choice is made.',
        'Do not add role="combobox" to a native select.',
        'Use <optgroup label> rather than styled separator options.',
      ],
      wcag: ['1.3.1 Info and Relationships.', '2.1.1 Keyboard.', '3.2.2 On Input — selecting a value must not auto-submit the form unless the user was warned.', '4.1.2 Name, Role, Value.'],
      screenReader: 'Announced as "<label>, combo box, <current value>, collapsed". Groups are announced as the user crosses them.',
      targetSize: 'Meets minimums at every size. The whole control opens the list, not just the chevron.',
    },
    content: [
      'Options are sentence case and parallel in structure.',
      'Sort by frequency of use, or alphabetically for long lists — never randomly.',
      'Placeholder reads "Select a record type", not "Please select…".',
      'Prefer a sensible default to a forced choice, unless the choice genuinely matters and has no safe default.',
    ],
    dos: [
      'Set color-scheme so the native dropdown follows the theme.',
      'Group long lists with optgroup.',
      'Keep the option list stable — options that appear and disappear are disorienting.',
    ],
    donts: [
      'Avoid a fixed option-count rule. Consider whether people need to search or compare.',
      'Do not auto-submit on change without warning.',
      'Do not use native multiple selection.',
      'Do not put interactive content in an option; it is text only.',
    ],
    html: `<div class="sk-field">
  <label class="sk-field__label" for="rtype">DNS record type</label>
  <div class="sk-select-wrapper">
    <select class="sk-select" id="rtype" name="rtype">
      <optgroup label="IP addresses">
        <option value="A">A — IPv4 address</option>
        <option value="AAAA">AAAA — IPv6 address</option>
      </optgroup>
      <optgroup label="Zone administration">
        <option value="NS">NS — Name server</option>
        <option value="SOA">SOA — Start of authority</option>
      </optgroup>
    </select>
  </div>
</div>`,
    css: `.sk-select-wrapper {
  display: flex;
  inline-size: 100%;
  min-inline-size: 0;
  position: relative;
}

.sk-select {
  block-size: var(--sk-control-size, var(--sk-control-height-md));
  flex: 1 1 auto;
  min-inline-size: 0;
  min-block-size: var(--sk-control-size, var(--sk-control-height-md));
  /* Inline-end padding leaves room for the chevron; logical so RTL flips it. */
  padding-inline: var(--sk-control-padding-inline) var(--sk-space-32);
  padding-block: max(0px, calc((var(--sk-control-size, var(--sk-control-height-md)) - 1lh - 2 * var(--sk-border-width-hairline)) / 2));
  background-color: var(--sk-color-field-bg);
  border: var(--sk-border-width-hairline) solid var(--sk-color-field-border);
  border-radius: var(--sk-radius-md);
  color: var(--sk-color-text-primary);
  font-family: var(--sk-font-family-sans);
  font-size: var(--sk-font-size-body-md);
  line-height: 1.25;
  appearance: none;
  cursor: pointer;
  /* Theme token scopes also set color-scheme. Inherit the nearest scope so
     nested previews and unpinned system themes keep native option surfaces aligned. */
  color-scheme: inherit;
  background-image: linear-gradient(45deg, transparent 50%, currentColor 50%), linear-gradient(135deg, currentColor 50%, transparent 50%);
  background-repeat: no-repeat;
  background-position: right calc(var(--sk-space-12) + 0.3rem) center, right var(--sk-space-12) center;
  background-size: 0.3rem 0.3rem;
}

.sk-select:dir(rtl) { background-position: left var(--sk-space-12) center, left calc(var(--sk-space-12) + 0.3rem) center; }

.sk-select:hover:not(:disabled) { border-color: var(--sk-color-field-border-hover); }
.sk-select:focus-visible {
  outline: var(--sk-focus-ring-width) solid var(--sk-color-focus-ring);
  outline-offset: var(--sk-focus-ring-offset);
  border-color: var(--sk-color-border-interactive);
}
.sk-select:disabled {
  background-color: var(--sk-color-field-bg-disabled);
  border-color: var(--sk-color-border-disabled);
  color: var(--sk-color-text-disabled);
  -webkit-text-fill-color: currentColor;
  opacity: 1;
  cursor: not-allowed;
}
.sk-select[data-placeholder] { color: var(--sk-color-text-placeholder); }

.sk-select--quiet { border-color: transparent; background-color: transparent; }
.sk-select--quiet:hover:not(:disabled) { background-color: var(--sk-color-surface-hover); border-color: var(--sk-color-border-subtle); }
.sk-select[aria-invalid="true"]:not(:disabled) { border-color: var(--sk-color-field-border-error); }

.sk-select--sm { --sk-control-size: var(--sk-control-height-sm); min-block-size: var(--sk-control-height-sm); font-size: var(--sk-font-size-body-sm); padding-inline: var(--sk-space-8) var(--sk-space-28); }
.sk-select--lg { --sk-control-size: var(--sk-control-height-lg); min-block-size: var(--sk-control-height-lg); }
/* The CSS chevron is a background image, which HCM discards outright,
   leaving a select with no affordance that it opens anything. */
@media (forced-colors: active) {
  .sk-select { border-color: CanvasText; appearance: auto; background-image: none; }
  .sk-select:focus-visible { outline-color: Highlight; }
  .sk-select:disabled { color: GrayText; border-color: GrayText; }
}
`,
    related: ['form-field', 'combobox', 'radio-group'],
  },

  {
    id: 'checkbox',
    name: 'Checkbox',
    category: 'form',
    status: 'stable',
    summary:
      'An independent binary choice, or one of several non-exclusive choices. Supports an indeterminate state for "some of the children are selected".',
    whenToUse: [
      'Opting in or out of a single thing: "Send me deployment notifications".',
      'Choosing several items from a short list that fits in view.',
      'Bulk selection in a table, with a tri-state header checkbox.',
    ],
    whenNotToUse: [
      'A setting that applies immediately with no save step — use Switch, which announces on/off rather than checked.',
      'Mutually exclusive options — use a Radio group.',
      'Searching for several records by name or code. Prefer Multi-select.',
    ],
    anatomy: [
      { part: 'Input', required: true, description: 'A native <input type="checkbox">, visually replaced but never display:none — it stays in the accessibility tree and keeps native keyboard behaviour.' },
      { part: 'Box', required: true, description: 'The drawn square, with a 2px border at 3:1.' },
      { part: 'Mark', required: true, description: 'A tick, or a dash when indeterminate.' },
      { part: 'Label', required: true, description: 'Clickable, and part of the hit area.' },
      { part: 'Description', required: false, description: 'A second line under the label, associated via aria-describedby.' },
    ],
    variants: [
      { name: 'Default', className: 'sk-checkbox', description: 'Box and label.', use: 'Everywhere.' },
      { name: 'With description', className: 'sk-checkbox--described', description: 'Label plus a supporting line.', use: 'Settings where the consequence needs explaining.' },
      { name: 'Card', className: 'sk-checkbox--card', description: 'The whole bordered card is the target.', use: 'Prominent multi-select choices such as feature or plan selection.' },
    ],
    sizes: [
      { name: 'Small', className: 'sk-checkbox--sm', height: '1rem box', typeStyle: 'body-sm', description: 'Dense table row selection.' },
      { name: 'Medium', className: '', height: '1.25rem box', typeStyle: 'body-md', description: 'Default.' },
    ],
    states: [
      { name: 'Unchecked', description: 'Empty box, strong border.', trigger: 'default' },
      { name: 'Checked', description: 'Brand fill with a tick.', trigger: ':checked' },
      { name: 'Indeterminate', description: 'Brand fill with a dash. Set via the DOM property; there is no HTML attribute for it.', trigger: ':indeterminate' },
      { name: 'Focus visible', description: 'Ring around the box.', trigger: ':focus-visible' },
      { name: 'Disabled', description: 'Grey fill, disabled label.', trigger: ':disabled' },
      { name: 'Invalid', description: 'Crimson border, for a required agreement checkbox.', trigger: '[aria-invalid="true"]' },
    ],
    props: [
      { name: 'checked', type: 'boolean', description: 'Controlled checked state.' },
      { name: 'indeterminate', type: 'boolean', default: 'false', description: 'Tri-state. Must be applied as a DOM property, not an attribute.' },
      { name: 'description', type: 'string', description: 'Supporting line under the label.' },
      { name: 'variant', type: "'default' | 'card'", default: "'default'", description: 'Treatment.' },
    ],
    tokensUsed: ['color-control-checked', 'color-control-checked-mark', 'color-border-strong', 'color-surface-base', 'color-focus-ring', 'radius-sm'],
    darkMode:
      'The tick is drawn with currentColor against the checked fill, and the checked fill flips from cobalt-600 to cobalt-400 — so the tick colour flips from white to near-black along with it. Both are audited as a pair (control-checked-mark on control-checked) rather than assumed. The unchecked box relies entirely on its border to exist, so that border must clear 3:1 against the page in dark mode too, which is why it uses border-strong rather than border-default.',
    accessibility: {
      role: 'Native <input type="checkbox">.',
      keyboard: [
        { keys: 'Tab', action: 'Focus.' },
        { keys: 'Space', action: 'Toggle. Enter does not toggle a checkbox, and adding that is a deviation users do not expect.' },
      ],
      aria: [
        'A visible <label> associated by for/id, or by wrapping.',
        'aria-describedby for the description line.',
        'Groups of checkboxes live inside a <fieldset> with a <legend>. Without it, a screen reader user hears six unrelated checkboxes.',
        'The indeterminate state is a DOM property only. It is announced as "mixed".',
        'Never use aria-checked on a native checkbox; the browser owns that.',
      ],
      wcag: [
        '1.3.1 Info and Relationships — fieldset/legend for groups.',
        '1.4.11 Non-text Contrast — the box border and the tick both clear 3:1.',
        '2.1.1 Keyboard.',
        '2.5.8 Target Size — the label extends the target well past 24px.',
        '3.3.2 Labels or Instructions.',
      ],
      screenReader: 'Announced as "<label>, checkbox, checked / not checked / mixed". Group membership is announced from the legend.',
      targetSize: 'The box is 20px, but the label and its padding form a target at least 24px tall and usually much wider.',
    },
    content: [
      'Label the positive: "Enable audit logging", not "Do not disable audit logging". Negated checkboxes force double-negative reasoning.',
      'The label states what happens when checked.',
      'For consent, spell out the commitment rather than linking away for the substance.',
    ],
    dos: [
      'Wrap groups in a fieldset with a legend.',
      'Use the indeterminate state on a "select all" header checkbox.',
      'Keep the label clickable.',
    ],
    donts: [
      'Do not use display:none to hide the native input; it removes it from the accessibility tree.',
      'Do not apply a change immediately if the surrounding form has a Save button — mixed models confuse.',
      'Do not use a checkbox for a mutually exclusive choice.',
    ],
    html: `<fieldset class="sk-fieldset" data-sk-selection="notifications">
  <legend class="sk-fieldset__legend">Notifications</legend>

  <!-- The selection controller derives the mixed state from the two choices. -->
  <label class="sk-checkbox">
    <input type="checkbox" class="sk-checkbox__input" data-sk-select-all />
    <span class="sk-checkbox__box" aria-hidden="true"></span>
    <span class="sk-checkbox__content"><span class="sk-checkbox__label">All notifications</span></span>
  </label>

  <label class="sk-checkbox">
    <input type="checkbox" class="sk-checkbox__input" name="notify" value="deploy" data-sk-select-row checked />
    <span class="sk-checkbox__box" aria-hidden="true"></span>
    <span class="sk-checkbox__content">
      <span class="sk-checkbox__label">Deployment results</span>
      <span class="sk-checkbox__description">One message per deployment, successful or not.</span>
    </span>
  </label>

  <label class="sk-checkbox">
    <input type="checkbox" class="sk-checkbox__input" name="notify" value="drift" data-sk-select-row />
    <span class="sk-checkbox__box" aria-hidden="true"></span>
    <span class="sk-checkbox__content">
      <span class="sk-checkbox__label">Configuration drift</span>
    </span>
  </label>
</fieldset>`,
    css: `.sk-checkbox {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: var(--sk-space-10);
  min-inline-size: 0;
  padding-block: var(--sk-space-4);
  cursor: pointer;
}

/* Visually hidden but still in the accessibility tree and still focusable.
   display:none or visibility:hidden would remove it from both. */
.sk-checkbox__input {
  position: absolute;
  z-index: var(--sk-z-raised);
  inline-size: 1.25rem;
  block-size: 1.25rem;
  margin: 0;
  opacity: 0;
  cursor: pointer;
}

.sk-checkbox__box {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  inline-size: 1.25rem;
  block-size: 1.25rem;
  margin-block-start: 0.125rem;
  border: var(--sk-border-width-thick) solid var(--sk-color-border-strong);
  border-radius: var(--sk-radius-sm);
  background-color: var(--sk-color-surface-base);
  color: var(--sk-color-control-checked-mark);
  transition:
    background-color var(--sk-duration-fast) var(--sk-easing-standard),
    border-color var(--sk-duration-fast) var(--sk-easing-standard);
}

/* The tick and dash are drawn with currentColor so they flip automatically when
   the checked fill flips from cobalt-600 (light) to cobalt-400 (dark). */
.sk-checkbox__box::after {
  content: "";
  inline-size: 0.75rem;
  block-size: 0.75rem;
  scale: 0;
  transition: scale var(--sk-duration-fast) var(--sk-easing-emphasised);
  background-color: currentColor;
  mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M13.5 4.5l-7 7L3 8' fill='none' stroke='black' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
  mask-size: contain;
  mask-repeat: no-repeat;
}

.sk-checkbox__input:checked + .sk-checkbox__box,
.sk-checkbox__input:indeterminate + .sk-checkbox__box {
  background-color: var(--sk-color-control-checked);
  border-color: var(--sk-color-control-checked);
}
.sk-checkbox__input:checked + .sk-checkbox__box::after { scale: 1; }

.sk-checkbox__input:indeterminate + .sk-checkbox__box::after {
  scale: 1;
  mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M3.5 8h9' fill='none' stroke='black' stroke-width='2.5' stroke-linecap='round'/%3E%3C/svg%3E");
}

.sk-checkbox__input:focus-visible + .sk-checkbox__box {
  outline: var(--sk-focus-ring-width) solid var(--sk-color-focus-ring);
  outline-offset: var(--sk-focus-ring-offset);
}

.sk-checkbox__input:hover:not(:disabled) + .sk-checkbox__box { border-color: var(--sk-color-border-interactive); }

.sk-checkbox__input:disabled + .sk-checkbox__box {
  color: var(--sk-color-text-disabled);
  background-color: var(--sk-color-surface-disabled);
  border-color: var(--sk-color-border-disabled);
}
.sk-checkbox:has(.sk-checkbox__input:disabled) { cursor: not-allowed; color: var(--sk-color-text-disabled); }

.sk-checkbox__input[aria-invalid="true"] + .sk-checkbox__box { border-color: var(--sk-color-field-border-error); }

/* Text column shrinks and wraps instead of pushing the box out of the row. */
.sk-checkbox__content {
  flex: 1 1 auto;
  min-inline-size: 0;
  display: flex;
  flex-direction: column;
  gap: var(--sk-space-2);
}
.sk-checkbox__label { font-size: var(--sk-font-size-body-md); line-height: var(--sk-line-height-body-md); color: var(--sk-color-text-primary); }
.sk-checkbox--described { align-items: flex-start; }
.sk-checkbox--described .sk-checkbox__content { gap: var(--sk-space-4); overflow-wrap: anywhere; }
.sk-checkbox__description { font-size: var(--sk-font-size-body-sm); line-height: var(--sk-line-height-body-sm); color: var(--sk-color-text-secondary); }

.sk-checkbox--card {
  padding: var(--sk-space-16);
  border: var(--sk-border-width-hairline) solid var(--sk-color-border-default);
  border-radius: var(--sk-radius-lg);
  background-color: var(--sk-color-surface-raised);
}
.sk-checkbox--card:has(.sk-checkbox__input:checked) {
  border-color: var(--sk-color-border-brand);
  background-color: var(--sk-color-surface-selected);
  box-shadow: inset 0 0 0 1px var(--sk-color-border-brand);
}

.sk-checkbox--sm .sk-checkbox__box { inline-size: 1rem; block-size: 1rem; }
.sk-checkbox--sm .sk-checkbox__box::after { inline-size: 0.625rem; block-size: 0.625rem; }

@media (prefers-reduced-motion: reduce) {
  .sk-checkbox__box, .sk-checkbox__box::after { transition-duration: var(--sk-duration-instant); }
}

@media (forced-colors: active) {
  .sk-checkbox__box { border-color: ButtonBorder; }
  .sk-checkbox__input:is(:checked, :indeterminate) + .sk-checkbox__box { forced-color-adjust: none; background-color: Highlight; border-color: Highlight; color: HighlightText; }
  .sk-checkbox__input:focus-visible + .sk-checkbox__box { outline-color: Highlight; }
}`,
    related: ['radio-group', 'switch', 'fieldset', 'table'],
  },

  {
    id: 'radio-group',
    name: 'Radio group',
    category: 'form',
    status: 'stable',
    summary:
      'Exactly one choice from a small, visible set. The group is the component; a lone radio button is always a bug.',
    whenToUse: [
      'Two to seven mutually exclusive options where seeing all of them at once helps the decision.',
      'Choices with consequences the user should compare side by side.',
    ],
    whenNotToUse: [
      'Lookups by name or code. Prefer a searchable Combobox for single selection.',
      'Non-exclusive choices — use checkboxes.',
      'A binary immediate setting — use Switch.',
    ],
    anatomy: [
      { part: 'Fieldset', required: true, description: 'Wraps the group. Not optional — it is what makes the options a set.' },
      { part: 'Legend', required: true, description: 'The group question. Announced before every option.' },
      { part: 'Radios', required: true, description: 'Native inputs sharing one name attribute.' },
      { part: 'Descriptions', required: false, description: 'A supporting line per option.' },
    ],
    variants: [
      { name: 'Stacked', className: 'sk-radio-group', description: 'Vertical list.', use: 'Default. Easiest to scan and compare.' },
      { name: 'Inline', className: 'sk-radio-group--inline', description: 'Horizontal, wrapping.', use: 'Two or three short options.' },
      { name: 'Cards', className: 'sk-radio-group--cards', description: 'Bordered selectable cards.', use: 'Plan or mode selection where each option needs explaining.' },
    ],
    sizes: [
      { name: 'Medium', className: '', height: '1.25rem control', typeStyle: 'body-md', description: 'The only size. Radios are already small; shrinking them harms selection accuracy.' },
    ],
    states: [
      { name: 'Unselected', description: 'Empty circle with a strong border.', trigger: 'default' },
      { name: 'Selected', description: 'Brand ring with a filled centre dot.', trigger: ':checked' },
      { name: 'Focus visible', description: 'Ring around the control.', trigger: ':focus-visible' },
      { name: 'Disabled', description: 'Individual options may be disabled while the group stays usable.', trigger: ':disabled' },
      { name: 'Invalid', description: 'Group-level error shown once under the legend, not repeated per option.', trigger: '[data-invalid]' },
    ],
    props: [
      { name: 'legend', type: 'string', required: true, description: 'The question the group answers.' },
      { name: 'name', type: 'string', required: true, description: 'Shared name. This is what makes them exclusive.' },
      { name: 'options', type: 'Array<{value, label, description?, disabled?}>', required: true, description: 'The choices.' },
      { name: 'variant', type: "'stacked' | 'inline' | 'cards'", default: "'stacked'", description: 'Layout.' },
    ],
    tokensUsed: ['color-control-checked', 'color-border-strong', 'color-surface-selected', 'color-border-brand', 'color-focus-ring'],
    darkMode:
      'The selected radio is drawn as a thick border rather than a fill plus a separate dot — a border-only technique means the centre stays the page colour and the control reads correctly in both themes with one rule. Card variants add a brand border on selection, because on a dark page the selected tint alone (cobalt-950) is too close to the surface to be noticed at a glance.',
    accessibility: {
      role: 'Native <input type="radio"> inside a <fieldset> with a <legend>.',
      keyboard: [
        { keys: 'Tab', action: 'Moves into the group, landing on the selected radio — or the first one if none is selected. The group is a single tab stop.' },
        { keys: 'Arrow keys', action: 'Move between options and select as you go. This is native behaviour and is correct.' },
        { keys: 'Space', action: 'Selects the focused option when none was selected.' },
      ],
      aria: [
        '<fieldset> and <legend> are the mechanism. Do not substitute a <div role="radiogroup"> with a heading unless you also wire aria-labelledby.',
        'aria-describedby per option for description lines.',
        'The group error message is referenced from each input via aria-describedby, so it is heard regardless of which option has focus.',
        'Never disable the whole group to indicate "not applicable" — hide it or explain it.',
      ],
      wcag: ['1.3.1 Info and Relationships.', '2.1.1 Keyboard.', '2.4.3 Focus Order.', '3.3.1 Error Identification.', '4.1.2 Name, Role, Value.'],
      screenReader: 'Announced as "<legend>, <label>, radio button, N of M, selected".',
      targetSize: 'The label extends each option to at least 24px tall; card variants far exceed it.',
    },
    content: [
      'The legend is a question or a noun phrase: "Deployment strategy".',
      'Options are parallel in grammar and length.',
      'Describe consequences, not mechanisms: "Replaces all records at once — fastest, brief downtime".',
      'If one option is recommended, say so in its description rather than pre-selecting it silently.',
    ],
    dos: [
      'Always use fieldset and legend.',
      'Pre-select a safe default where one exists.',
      'Keep option order stable between visits.',
    ],
    donts: [
      'Do not use a single radio button — it cannot be unselected.',
      'Do not nest interactive controls inside a radio label.',
      'Do not use radios for more than about seven options.',
    ],
    html: `<fieldset class="sk-fieldset sk-radio-group">
  <legend class="sk-fieldset__legend">Deployment strategy</legend>
  <p class="sk-field__hint" id="strategy-hint">Applies to every environment in this project.</p>

  <label class="sk-radio">
    <input type="radio" class="sk-radio__input" name="strategy" value="rolling" checked
           aria-describedby="strategy-hint rolling-desc" />
    <span class="sk-radio__control" aria-hidden="true"></span>
    <span class="sk-radio__content">
      <span class="sk-radio__label">Rolling</span>
      <span class="sk-radio__description" id="rolling-desc">Replaces instances in batches. No downtime, slower to complete. Recommended.</span>
    </span>
  </label>

  <label class="sk-radio">
    <input type="radio" class="sk-radio__input" name="strategy" value="recreate"
           aria-describedby="strategy-hint recreate-desc" />
    <span class="sk-radio__control" aria-hidden="true"></span>
    <span class="sk-radio__content">
      <span class="sk-radio__label">Recreate</span>
      <span class="sk-radio__description" id="recreate-desc">Stops everything, then starts the new version. Fastest, with a short outage.</span>
    </span>
  </label>
</fieldset>`,
    css: `.sk-radio-group { display: flex; flex-direction: column; gap: var(--sk-space-8); }
.sk-radio-group--inline { flex-direction: row; flex-wrap: wrap; gap: var(--sk-space-16); }
.sk-radio-group--cards { gap: var(--sk-space-12); }

.sk-radio {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: var(--sk-space-10);
  min-inline-size: 0;
  padding-block: var(--sk-space-4);
  cursor: pointer;
}

.sk-radio__input {
  position: absolute;
  z-index: var(--sk-z-raised);
  inline-size: 1.25rem;
  block-size: 1.25rem;
  margin: 0;
  opacity: 0;
  cursor: pointer;
}

.sk-radio__control {
  flex: 0 0 auto;
  inline-size: 1.25rem;
  block-size: 1.25rem;
  margin-block-start: 0.125rem;
  border: var(--sk-border-width-thick) solid var(--sk-color-border-strong);
  border-radius: var(--sk-radius-full);
  background-color: var(--sk-color-surface-base);
  transition: border-color var(--sk-duration-fast) var(--sk-easing-standard),
              border-width var(--sk-duration-fast) var(--sk-easing-standard);
}

/* Selection is a thick ring, not a fill plus a dot: the centre stays the page
   colour, so one rule reads correctly in both light and dark. */
.sk-radio__input:checked + .sk-radio__control {
  border-color: var(--sk-color-control-checked);
  border-width: 0.375rem;
}

.sk-radio__input:hover:not(:disabled) + .sk-radio__control { border-color: var(--sk-color-border-interactive); }
.sk-radio__input:checked:hover + .sk-radio__control { border-color: var(--sk-color-control-checked); }

.sk-radio__input:focus-visible + .sk-radio__control {
  outline: var(--sk-focus-ring-width) solid var(--sk-color-focus-ring);
  outline-offset: var(--sk-focus-ring-offset);
}

.sk-radio__input:disabled + .sk-radio__control {
  border-color: var(--sk-color-border-disabled);
  background-color: var(--sk-color-surface-disabled);
}
.sk-radio__input:disabled:checked + .sk-radio__control { border-color: var(--sk-color-text-disabled); }
.sk-radio:has(.sk-radio__input:disabled) { cursor: not-allowed; color: var(--sk-color-text-disabled); }

.sk-radio__content { flex: 1 1 auto; min-inline-size: 0; display: flex; flex-direction: column; gap: var(--sk-space-2); }
.sk-radio__label { font-size: var(--sk-font-size-body-md); line-height: var(--sk-line-height-body-md); color: var(--sk-color-text-primary); }
.sk-radio__description { font-size: var(--sk-font-size-body-sm); line-height: var(--sk-line-height-body-sm); color: var(--sk-color-text-secondary); }

/* Cards: flex-basis lets them share a row when there is room and stack when not. */
.sk-radio-group--cards { flex-direction: row; flex-wrap: wrap; }
.sk-radio-group--cards .sk-radio {
  flex: 1 1 16rem;
  padding: var(--sk-space-16);
  border: var(--sk-border-width-hairline) solid var(--sk-color-border-default);
  border-radius: var(--sk-radius-lg);
  background-color: var(--sk-color-surface-raised);
}
.sk-radio-group--cards .sk-radio:has(.sk-radio__input:checked) {
  border-color: var(--sk-color-border-brand);
  background-color: var(--sk-color-surface-selected);
  box-shadow: inset 0 0 0 1px var(--sk-color-border-brand);
}

@media (forced-colors: active) {
  .sk-radio__control { border-color: ButtonBorder; }
  .sk-radio__input:checked + .sk-radio__control { border-color: Highlight; }
}`,
    related: ['checkbox', 'select', 'fieldset', 'button-group'],
  },

  {
    id: 'switch',
    name: 'Switch',
    category: 'form',
    status: 'stable',
    summary:
      'Turns something on or off immediately. The distinction from a checkbox is not visual — it is that a switch takes effect the moment it moves, with no Save step.',
    whenToUse: [
      'A setting that applies instantly: enabling a feature, muting notifications, toggling dark mode.',
      'Anything the user would describe as "turning on".',
    ],
    whenNotToUse: [
      'Inside a form with a Save button — use a checkbox, or the user will not know whether their change was applied.',
      'Anything needing a third state. A switch is strictly binary.',
      'Choosing between two named alternatives — use a Segmented control, since "off" is not a good name for an option.',
    ],
    anatomy: [
      { part: 'Input', required: true, description: 'Native checkbox with role="switch".' },
      { part: 'Track', required: true, description: 'The pill. Held to 3:1 when off, because "off" must be visible, not merely absent.' },
      { part: 'Thumb', required: true, description: 'The sliding circle.' },
      { part: 'Label', required: true, description: 'Names the thing being switched, not its state.' },
      { part: 'Status text', required: false, description: 'Optional "On"/"Off" beside the control for users who find the pill ambiguous.' },
    ],
    variants: [
      { name: 'Default', className: 'sk-switch', description: 'Label on the leading side, switch trailing.', use: 'Settings lists, where the switches align in a column.' },
      { name: 'Leading', className: 'sk-switch--leading', description: 'Switch first, then the label.', use: 'Compact toolbars and filter rows.' },
    ],
    sizes: [
      { name: 'Small', className: 'sk-switch--sm', height: '1.25rem track', typeStyle: 'body-sm', description: 'Dense settings tables.' },
      { name: 'Medium', className: '', height: '1.5rem track', typeStyle: 'body-md', description: 'Default.' },
    ],
    states: [
      { name: 'Off', description: 'Neutral track, thumb at the start.', trigger: 'default' },
      { name: 'On', description: 'Brand track, thumb at the end.', trigger: ':checked' },
      { name: 'Focus visible', description: 'Ring around the track.', trigger: ':focus-visible' },
      { name: 'Pending', description: 'Server has not confirmed yet. The thumb shows a spinner and the control is aria-busy, because a switch that lies about state is worse than a slow one.', trigger: '[data-pending]' },
      { name: 'Disabled', description: 'Faded, not focusable.', trigger: ':disabled' },
    ],
    props: [
      { name: 'checked', type: 'boolean', required: true, description: 'Current state.' },
      { name: 'pending', type: 'boolean', default: 'false', description: 'Awaiting server confirmation.' },
      { name: 'showState', type: 'boolean', default: 'false', description: 'Render a visible "On"/"Off".' },
      { name: 'label', type: 'string', required: true, description: 'What is being switched.' },
    ],
    tokensUsed: ['color-control-checked', 'color-control-track', 'color-surface-base', 'color-focus-ring', 'radius-full'],
    darkMode:
      'The off-state track is the failure point: a light-grey track on a light page has enough contrast, but the same relative value on dark does not. color-control-track is audited at 3:1 against its surrounding surfaces in each theme. The thumb stays the page-base colour in both themes so it always reads as a raised object rather than a hole.',
    accessibility: {
      role: 'input[type="checkbox"] with role="switch".',
      keyboard: [
        { keys: 'Tab', action: 'Focus.' },
        { keys: 'Space', action: 'Toggle.' },
        { keys: 'Enter', action: 'Also toggles, for users who expect it. This is a deliberate, documented addition to native checkbox behaviour.' },
      ],
      aria: [
        'role="switch" makes it announce "on"/"off" instead of "checked"/"unchecked".',
        'aria-checked is managed by the browser for a native checkbox with role="switch".',
        'aria-busy while a change is in flight; announce the confirmed result in a polite live region.',
        'Never rely on colour alone: role="switch" supplies the state to assistive technology, and the thumb position supplies it visually.',
      ],
      wcag: [
        '1.4.1 Use of Color — thumb position is the non-colour signal.',
        '1.4.11 Non-text Contrast — both track states clear 3:1.',
        '2.1.1 Keyboard.',
        '3.2.2 On Input — immediate effect is the point, and must be genuinely immediate and reversible.',
        '4.1.2 Name, Role, Value.',
      ],
      screenReader: 'Announced as "<label>, switch, on / off".',
      targetSize: 'The track is 40x24; the label extends the target further.',
    },
    content: [
      'Label the thing, not the state: "Audit logging", not "Enable audit logging" or "Audit logging on".',
      'If a visible state word is needed, use "On"/"Off".',
      'Explain consequences beneath the label when switching has a cost.',
    ],
    dos: [
      'Apply the change immediately and confirm it.',
      'Show a pending state rather than optimistically lying about the result.',
      'Offer undo for switches with meaningful consequences.',
    ],
    donts: [
      'Do not put a switch in a form with a Save button.',
      'Do not use a switch where the two states are not clearly on/off.',
      'Do not animate the thumb for longer than 200ms; it makes the whole product feel slow.',
    ],
    html: `<div class="sk-switch">
  <span class="sk-switch__content">
    <label class="sk-switch__label" for="audit">Audit logging</label>
    <span class="sk-switch__description" id="audit-desc">Records every change with the actor and a correlation ID.</span>
  </span>
  <input type="checkbox" role="switch" class="sk-switch__input" id="audit"
         checked aria-describedby="audit-desc" />
  <span class="sk-switch__track" aria-hidden="true"><span class="sk-switch__thumb"></span></span>
</div>`,
    css: `.sk-switch {
  display: flex;
  align-items: center;
  gap: var(--sk-space-16);
  min-inline-size: 0;
  position: relative;
  padding-block: var(--sk-space-4);
}

/* Label column absorbs the free space; the control never shrinks. */
.sk-switch__content { flex: 1 1 auto; min-inline-size: 0; display: flex; flex-direction: column; gap: var(--sk-space-2); }
.sk-switch__label { font-size: var(--sk-font-size-body-md); color: var(--sk-color-text-primary); cursor: pointer; }
.sk-switch__description { font-size: var(--sk-font-size-body-sm); line-height: var(--sk-line-height-body-sm); color: var(--sk-color-text-secondary); }

.sk-switch__input {
  position: absolute;
  inset-inline-end: 0;
  inline-size: 2.5rem;
  block-size: 1.5rem;
  margin: 0;
  opacity: 0;
  cursor: pointer;
  z-index: var(--sk-z-raised);
}

.sk-switch__track {
  flex: 0 0 auto;
  order: 2;
  display: inline-flex;
  align-items: center;
  inline-size: 2.5rem;
  block-size: 1.5rem;
  padding: 0.1875rem;
  border-radius: var(--sk-radius-full);
  /* Off is a state, not an absence: the track is held to 3:1 in both themes. */
  background-color: var(--sk-color-control-track);
  transition: background-color var(--sk-duration-normal) var(--sk-easing-standard);
}

.sk-switch__thumb {
  inline-size: 1.125rem;
  block-size: 1.125rem;
  border-radius: var(--sk-radius-full);
  background-color: var(--sk-color-surface-base);
  box-shadow: var(--sk-elevation-1);
  transition: translate var(--sk-duration-normal) var(--sk-easing-emphasised);
}

.sk-switch__input:checked ~ .sk-switch__track { background-color: var(--sk-color-control-checked); }
.sk-switch__input:checked ~ .sk-switch__track .sk-switch__thumb { translate: 1rem 0; }
.sk-switch__input:dir(rtl):checked ~ .sk-switch__track .sk-switch__thumb { translate: -1rem 0; }

.sk-switch__input:focus-visible ~ .sk-switch__track {
  outline: var(--sk-focus-ring-width) solid var(--sk-color-focus-ring);
  outline-offset: var(--sk-focus-ring-offset);
}

.sk-switch__input:disabled ~ .sk-switch__track { background-color: var(--sk-color-surface-disabled); cursor: not-allowed; }
.sk-switch__input:disabled { cursor: not-allowed; }
.sk-switch__input:disabled ~ .sk-switch__track .sk-switch__thumb { box-shadow: none; background-color: var(--sk-color-text-disabled); }

.sk-switch[data-pending] .sk-switch__input { cursor: progress; }
.sk-switch[data-pending] .sk-switch__track .sk-switch__thumb {
  border: 2px solid var(--sk-color-surface-base);
  border-block-start-color: transparent;
  background-color: transparent;
  animation: sk-spin var(--sk-duration-deliberate) linear infinite;
}

.sk-switch[data-pending] .sk-switch__input:disabled ~ .sk-switch__track .sk-switch__thumb {
  border-color: var(--sk-color-text-disabled);
  border-block-start-color: transparent;
  background-color: transparent;
}
.sk-switch--leading { flex-direction: row-reverse; justify-content: flex-end; }
.sk-switch--leading .sk-switch__track { order: 0; }
.sk-switch--leading .sk-switch__input { inset-inline-start: 0; inset-inline-end: auto; }

.sk-switch--sm .sk-switch__input { inline-size: 2rem; }
.sk-switch--sm .sk-switch__track { inline-size: 2rem; block-size: 1.25rem; }
.sk-switch--sm .sk-switch__thumb { inline-size: 0.875rem; block-size: 0.875rem; }
.sk-switch--sm .sk-switch__input:checked ~ .sk-switch__track .sk-switch__thumb { translate: 0.75rem 0; }
.sk-switch--sm .sk-switch__input:dir(rtl):checked ~ .sk-switch__track .sk-switch__thumb { translate: -0.75rem 0; }

@media (prefers-reduced-motion: reduce) {
  .sk-switch__thumb, .sk-switch__track { transition-duration: var(--sk-duration-instant); }
}

@media (forced-colors: active) {
  .sk-switch__track { forced-color-adjust: none; outline: 1px solid ButtonBorder; background-color: ButtonFace; }
  .sk-switch__input:checked ~ .sk-switch__track { background-color: Highlight; }
  .sk-switch__thumb { background-color: ButtonText; }
  .sk-switch__input:checked ~ .sk-switch__track .sk-switch__thumb { background-color: HighlightText; }
  .sk-switch__input:disabled ~ .sk-switch__track { background-color: ButtonFace; }
  .sk-switch__input:disabled ~ .sk-switch__track .sk-switch__thumb { background-color: GrayText; }
  .sk-switch__input:focus-visible ~ .sk-switch__track { outline-color: Highlight; }
  .sk-switch[data-pending] .sk-switch__track .sk-switch__thumb {
    border-color: ButtonText;
    border-block-start-color: transparent;
    background-color: transparent;
  }
  .sk-switch[data-pending] .sk-switch__input:checked ~ .sk-switch__track .sk-switch__thumb {
    border-color: HighlightText;
    border-block-start-color: transparent;
    background-color: transparent;
  }
}`,
    related: ['checkbox', 'form-field', 'theme-toggle'],
  },

  {
    id: 'combobox',
    name: 'Combobox',
    category: 'form',
    status: 'stable',
    summary:
      'Type to filter existing options. Prefer Combobox for one choice and its Multi-select variant for many choices.',
    whenToUse: [
      'Single selection when someone can type a name or code to filter choices, even in a short list.',
      'Server-backed search where results arrive asynchronously.',
      'Searchable Multi-select for several reviewers, teams or filter values. Keep selected chips visible as the next search starts.',
    ],
    whenNotToUse: [
      'A few choices that need side-by-side comparison. Use radios for one or checkboxes for many. Use a native Select for a compact, familiar list without search.',
      'Freeform text with no constraint — use a Text field.',
      'Navigation search — use the Command palette.',
    ],
    anatomy: [
      { part: 'Input', required: true, description: 'role="combobox", aria-expanded, aria-controls pointing at the listbox.' },
      { part: 'Listbox', required: true, description: 'role="listbox" containing role="option" items. Positioned with the CSS anchor API where available, with a JS fallback.' },
      { part: 'Options', required: true, description: 'Each with a stable id so aria-activedescendant can point at it.' },
      { part: 'Empty state', required: true, description: 'A message when nothing matches. Never an empty box.' },
      { part: 'Tokens', required: false, description: 'For multi-select: removable chips shown before the input.' },
      { part: 'Live region', required: true, description: 'Announces the result count as the user types.' },
    ],
    variants: [
      { name: 'Single', className: 'sk-combobox', description: 'One value.', use: 'Most cases.' },
      { name: 'Multi-select', className: 'sk-combobox--multi', description: 'Type to filter and choose several options. Each selected value has a removable chip.', use: 'Reviewers, recipients, filters.' },
      { name: 'Async', className: 'sk-combobox--async', description: 'Loads from the server as the user types, debounced.', use: 'Large or permission-scoped datasets.' },
    ],
    sizes: [
      { name: 'Small', className: 'sk-combobox--sm', height: 'control-height-sm', typeStyle: 'body-sm', description: 'Filter bars.' },
      { name: 'Medium', className: '', height: 'control-height-md', typeStyle: 'body-md', description: 'Default.' },
    ],
    states: [
      { name: 'Collapsed', description: 'Input only.', trigger: 'default' },
      { name: 'Expanded', description: 'Listbox open, aria-expanded="true".', trigger: '[aria-expanded="true"]' },
      { name: 'Active option', description: 'Visually highlighted via aria-activedescendant. DOM focus stays in the input throughout.', trigger: '[data-active]' },
      { name: 'Loading', description: 'Searching message and busy semantics while results load.', trigger: '[aria-busy="true"]' },
      { name: 'No results', description: 'Explanatory empty state offering a next step.', trigger: '[data-sk-combobox-message]' },
    ],
    props: [
      { name: 'options', type: 'Array<{value, label, description?}>', required: true, description: 'Current option list.' },
      { name: 'multiple', type: 'boolean', default: 'false', description: 'Set multiple to true or add data-sk-multiple to the auto-enhanced input for Multi-select.' },
      { name: 'onSearch', type: '(query: string) => void', description: 'Legacy DOM search callback; call refresh after changing options.' },
      { name: 'loadOptions', type: '(query, signal) => Promise<ComboboxItem[]>', description: 'Managed async results with debounce, cancellation, empty and error states.' },
      { name: 'displayLabel', type: 'boolean', default: 'false', description: 'Display labels instead of the legacy value; read selected IDs through values or the change event.' },
      { name: 'allowCustom', type: 'boolean', default: 'false', description: 'Permit values not in the list.' },
    ],
    tokensUsed: ['color-surface-overlay', 'color-surface-selected', 'color-border-default', 'color-focus-ring', 'elevation-3', 'radius-md'],
    darkMode:
      'The listbox uses surface-overlay, which in dark mode is *lighter* than the page (neutral-850 against neutral-950). This is the core dark-mode elevation rule: a floating surface rises by getting lighter, because the drop shadow that carries elevation in light mode is nearly invisible against a dark page. The shadow is still applied, but it is doing much less work, and the surface delta is doing most of it.',
    accessibility: {
      role: 'ARIA 1.2 combobox pattern: input[role=combobox] plus a separate listbox.',
      keyboard: [
        { keys: 'Arrow Down', action: 'Open the list, or move to the next option.' },
        { keys: 'Arrow Up', action: 'Move to the previous option.' },
        { keys: 'Enter', action: 'Select the active option.' },
        { keys: 'Escape', action: 'Close the list, keeping the typed text. A second Escape clears the input.' },
        { keys: 'Home / End', action: 'Move to the first or last option.' },
        { keys: 'Backspace on an empty multi input', action: 'Removes the last token.' },
        { keys: 'Tab', action: 'Close and leave without selecting. Keep selectOnTab off for form lookups.' },
      ],
      aria: [
        'role="combobox" with aria-expanded, aria-controls and aria-autocomplete="list".',
        'aria-activedescendant references the active option id. DOM focus never leaves the input — moving real focus into the list breaks typing.',
        'The listbox is role="listbox"; options are role="option" with aria-selected.',
        'A polite live region announces result counts: "8 results available".',
        'aria-busy while loading.',
        'Tokens in multi-select need individually labelled remove buttons: "Remove tag production".',
      ],
      wcag: ['1.3.1 Info and Relationships.', '2.1.1 Keyboard.', '2.1.2 No Keyboard Trap.', '2.4.11 Focus Not Obscured — the listbox must not cover the input.', '4.1.2 Name, Role, Value.', '4.1.3 Status Messages.'],
      screenReader: 'Announced as "<label>, combo box, expanded, <n> results available", then each option as it becomes active.',
      targetSize: 'Options are at least 32px tall and remove buttons at least 24px. Both grow to 44px for touch.',
    },
    content: [
      'The empty state suggests a next step: "No users match \\"ann\\". Try a different spelling, or invite a new user."',
      'The loading message is "Searching…", not a bare spinner.',
      'Announce counts, not just presence: "8 results available".',
    ],
    dos: [
      'Keep DOM focus in the input and use aria-activedescendant.',
      'For Multi-select wrap the data-sk-multiple input in .sk-combobox__field inside .sk-combobox--multi. Give the listbox aria-multiselectable="true". Keep custom values off for record lookups.',
      'Use sk:combobox:change detail.values for submission. A single ID clears on editing. Multiple IDs remain until removed. Use the form-choices pattern for paired markup.',
      'Give each option a data-value ID and a distinct label. Set data-sk-display-label to display the label. Use sk:combobox:select for individual picks and sk:combobox:change for the complete selection.',
      'Keep the dropdown indicator visible at rest, on touch, and in forced colors. Use the shared sk-input styling for combobox and native datalist inputs; never reveal availability only on hover.',
      'Debounce async search and cancel superseded requests.',
      'Highlight the matched substring in each option, but do not rely on that alone to convey the match.',
    ],
    donts: [
      'Do not move focus into the listbox.',
      'Do not auto-select the first option on typing — Enter would then commit something the user never read.',
      'Do not clear typed text on Escape the first time; that loses work.',
    ],
    html: `<div class="sk-field">
  <label class="sk-field__label" for="owner">Owner</label>
  <div class="sk-combobox">
    <input class="sk-input" id="owner" role="combobox" data-sk-display-label type="text"
           aria-expanded="false" aria-controls="owner-list" aria-autocomplete="list"
           autocomplete="off" />
    <ul class="sk-combobox__list" id="owner-list" role="listbox" aria-label="Owner suggestions" hidden>
      <li class="sk-combobox__option" id="owner-opt-0" role="option" data-value="ana.silva@example.com" aria-selected="false">
        <span class="sk-combobox__option-label">Ana Silva</span>
        <span class="sk-combobox__option-meta">Platform team</span>
      </li>
      <li class="sk-combobox__option" id="owner-opt-1" role="option" data-value="andre.kim@example.com" aria-selected="false">
        <span class="sk-combobox__option-label">Andre Kim</span>
        <span class="sk-combobox__option-meta">Networking team</span>
      </li>
    </ul>
  </div>
</div>`,
    css: `.sk-combobox--sm { --sk-control-size: var(--sk-control-height-sm); }
.sk-combobox { position: relative; display: flex; flex-direction: column; min-inline-size: 0; }

.sk-combobox__list,
.sk-combobox__popup {
  position: absolute;
  inset-block-start: calc(100% + var(--sk-space-4));
  inset-inline: 0;
  z-index: var(--sk-z-popover);
  margin: 0;
  padding: var(--sk-space-4);
  list-style: none;
  max-block-size: 18rem;
  overflow-y: auto;
  overscroll-behavior: contain;
  /* Lighter than the page in dark mode: elevation is carried by surface lightness,
     not by a shadow that a dark page swallows. */
  background-color: var(--sk-color-surface-overlay);
  border: var(--sk-border-width-hairline) solid var(--sk-color-border-default);
  border-radius: var(--sk-radius-md);
  box-shadow: var(--sk-elevation-3);
}

.sk-combobox__popup { inset-inline-end: auto; }
.sk-combobox__popup > .sk-combobox__list { position: static; margin: 0; padding: 0; border: 0; box-shadow: none; max-block-size: min(18rem, calc(100dvh - 4rem)); animation: none; }

.sk-combobox__option {
  display: flex;
  flex-direction: column;
  gap: var(--sk-space-2);
  min-inline-size: 0;
  min-block-size: 2rem;
  padding: var(--sk-control-padding-block) var(--sk-control-padding-inline);
  border-radius: var(--sk-radius-sm);
  cursor: pointer;
}

.sk-combobox--async [aria-busy="true"] { cursor: progress; }
.sk-combobox__option-label {
  font-size: var(--sk-font-size-body-md);
  color: var(--sk-color-text-primary);
  min-inline-size: 0;
  overflow-wrap: anywhere;
}
.sk-combobox__option-meta { font-size: var(--sk-font-size-body-xs); color: var(--sk-color-text-tertiary); }

.sk-combobox__option:hover,
.sk-combobox__option[data-active] {
  background-color: var(--sk-color-surface-selected);
}
/* Selection is not colour-only: the active option also gains a leading brand bar. */
.sk-combobox__option[data-active] { position: relative; }
.sk-combobox__option[data-active]::before { content: ""; position: absolute; inset-inline-start: 0; inset-block: var(--sk-space-4); inline-size: var(--sk-space-4); border-radius: var(--sk-radius-xs); background-color: var(--sk-color-border-brand); }
@media (forced-colors: active) { .sk-combobox__option[data-active]::before { background-color: Highlight; forced-color-adjust: none; } }


.sk-combobox__empty {
  margin: 0;
  padding: var(--sk-space-16) var(--sk-space-12);
  font-size: var(--sk-font-size-body-sm);
  color: var(--sk-color-text-secondary);
}

/* --- Multi-select tokens --- */
.sk-combobox--multi .sk-combobox__field {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--sk-space-4);
  min-inline-size: 0;
  min-block-size: var(--sk-control-size, var(--sk-control-height-md));
  padding-inline: var(--sk-space-4);
  background-color: var(--sk-color-field-bg);
  border: var(--sk-border-width-hairline) solid var(--sk-color-field-border);
  border-radius: var(--sk-radius-md);
}
.sk-combobox--multi .sk-combobox__field:focus-within {
  outline: var(--sk-focus-ring-width) solid var(--sk-color-focus-ring);
  outline-offset: var(--sk-focus-ring-offset);
}
.sk-combobox--multi .sk-combobox__field:has(.sk-input[aria-invalid="true"]) {
  border-color: var(--sk-color-field-border-error);
  box-shadow: inset 0 0 0 1px var(--sk-color-field-border-error);
}
/* The input takes at least 6rem but shares the row with tokens, wrapping as needed. */
.sk-combobox--multi .sk-input {
  flex: 1 1 6rem;
  min-inline-size: 0;
  min-block-size: calc(var(--sk-control-size, var(--sk-control-height-md)) - 2 * var(--sk-border-width-hairline));
  padding-block: 0;
  padding-inline-start: calc(var(--sk-control-padding-inline) - var(--sk-space-4));
  border: none;
  background-color: transparent;
}
.sk-combobox--multi .sk-combobox__field:has(.sk-combobox__token) { padding-block: var(--sk-space-2); }
.sk-combobox--multi .sk-combobox__field:has(.sk-combobox__token) .sk-input { min-block-size: 1lh; }
.sk-combobox--multi .sk-input:focus-visible { outline: none; }

.sk-combobox__tokens { display: contents; }
.sk-combobox__remove { display: inline-flex; align-items: center; justify-content: center; min-inline-size: 1.5rem; min-block-size: 1.5rem; padding: 0; border: 0; border-radius: var(--sk-radius-sm); background: transparent; color: inherit; cursor: pointer; }
.sk-combobox__remove:focus-visible { outline: var(--sk-focus-ring-width) solid var(--sk-color-focus-ring); outline-offset: var(--sk-focus-ring-offset); }
.sk-combobox__remove:disabled, .sk-combobox__option[aria-disabled="true"] { cursor: not-allowed; }
.sk-combobox__option[aria-selected="true"] { font-weight: var(--sk-font-weight-semibold); }
.sk-combobox__token {
  flex: 0 1 auto;
  min-inline-size: 0;
  overflow-wrap: anywhere;
  display: inline-flex;
  align-items: center;
  gap: var(--sk-space-4);
  padding-inline: var(--sk-space-8);
  padding-block: var(--sk-space-2);
  background-color: var(--sk-color-surface-selected);
  border: var(--sk-border-width-hairline) solid var(--sk-color-border-brand);
  border-radius: var(--sk-radius-sm);
  font-size: var(--sk-font-size-label-sm);
  color: var(--sk-color-text-brand);
}

@media (pointer: coarse) {
  .sk-combobox__remove, .sk-combobox__option {
    min-inline-size: var(--sk-layout-touch-target);
    min-block-size: var(--sk-layout-touch-target);
  }
  .sk-combobox--multi .sk-combobox__field,
  .sk-combobox--multi .sk-combobox__field .sk-input,
  .sk-combobox--multi .sk-combobox__field:has(.sk-combobox__token) .sk-input {
    min-block-size: var(--sk-layout-touch-target);
  }
  .sk-combobox--multi .sk-combobox__field .sk-input {
    margin-block: calc(-1 * var(--sk-border-width-hairline));
  }
}
@media (prefers-reduced-motion: no-preference) {
  .sk-combobox__list { animation: sk-fade-in var(--sk-duration-fast) var(--sk-easing-entrance); }
}
@keyframes sk-fade-in { from { opacity: 0; translate: 0 -4px; } }

/* The listbox floats on a shadow, and the active option is marked by a
   background — both discarded. aria-activedescendant is still correct, but a
   sighted HCM user would have nothing to look at. */
@media (forced-colors: active) {
  .sk-combobox__list, .sk-combobox__popup { border: 1px solid CanvasText; }
  .sk-combobox__popup > .sk-combobox__list { border: 0; }
  .sk-combobox__option[data-active],
  .sk-combobox__option:hover { outline: 2px solid Highlight; outline-offset: -2px; color: CanvasText; }
}
`,
    related: ['select', 'text-field', 'command-palette', 'badge'],
  },

  {
    id: 'search-field',
    name: 'Search field',
    category: 'form',
    status: 'stable',
    summary:
      'A text input specialised for querying. Distinguished from a plain text field by its submit affordance, clear button, and the live announcement of result counts.',
    whenToUse: ['Filtering a list or table.', 'Global product search.', 'Any query with a visible result count.'],
    whenNotToUse: ['Picking from a constrained list — use Combobox.', 'A form field that happens to be about searching — use Text field.'],
    anatomy: [
      { part: 'Search input', required: true, description: 'type="search" inside a <form role="search">.' },
      { part: 'Search icon', required: true, description: 'Leading, decorative.' },
      { part: 'Clear button', required: false, description: 'Appears once there is a value. Returns focus to the input.' },
      { part: 'Submit button', required: false, description: 'Explicit submit, for searches that are expensive or navigate.' },
      { part: 'Result live region', required: true, description: 'Polite announcement of the count after results settle.' },
    ],
    variants: [
      { name: 'Filter', className: 'sk-search', description: 'Update local results as you type. Debounce remote requests.', use: 'Filtering a visible list.' },
      { name: 'Submit', className: 'sk-search--submit', description: 'Requires Enter or the button.', use: 'Expensive queries, wildcard searches, and searches that navigate.' },
      { name: 'Global', className: 'sk-search--global', description: 'Header-mounted. Add data-sk-palette-open with the command palette ID to the search button to open on activation.', use: 'Application-wide search.' },
    ],
    sizes: [
      { name: 'Small', className: 'sk-search--sm', height: 'control-height-sm', typeStyle: 'body-sm', description: 'Table toolbars.' },
      { name: 'Medium', className: '', height: 'control-height-md', typeStyle: 'body-md', description: 'Default.' },
    ],
    states: [
      { name: 'Empty', description: 'Placeholder shown, no clear button.', trigger: 'default' },
      { name: 'Has value', description: 'Clear button appears.', trigger: '[data-has-value]' },
      { name: 'Searching', description: 'Spinner replaces the search icon; live region says "Searching".', trigger: '[data-loading]' },
      { name: 'Results', description: 'Count announced politely once results settle.', trigger: '[data-results]' },
      { name: 'No results', description: 'Empty state with suggestions.', trigger: '[data-empty]' },
    ],
    props: [
      { name: 'mode', type: "'filter' | 'submit'", default: "'filter'", description: 'The host updates results as you type or submits a separate search.' },
      { name: 'debounceMs', type: 'number', default: '250', description: 'Delay expensive remote requests and announcements. Update local matches immediately.' },
      { name: 'resultCount', type: 'number', description: 'Drives the live announcement.' },
    ],
    tokensUsed: ['color-field-bg', 'color-field-border', 'color-text-placeholder', 'color-focus-ring', 'radius-md'],
    darkMode:
      'The search icon uses currentColor and inherits text-secondary, so it flips automatically. The one thing that does not flip automatically is the WebKit-injected clear button on type="search"; it is a dark glyph that becomes invisible on a dark field, so it is suppressed with ::-webkit-search-cancel-button and replaced with our own button.',
    accessibility: {
      role: '<form role="search"> wrapping <input type="search">.',
      keyboard: [
        { keys: 'Tab', action: 'Focus.' },
        { keys: 'Enter', action: 'Submit.' },
        { keys: 'Escape', action: 'Clear the field, keeping focus in it.' },
        { keys: '/ (slash)', action: 'Optional global shortcut to focus search. Must not fire while another text input has focus.' },
      ],
      aria: [
        'role="search" is a landmark — it is how screen reader users jump straight to search.',
        'A visible label, or a visually hidden one when the placeholder plus icon genuinely suffice.',
        'The result count lives in an aria-live="polite" region, announced after debounce settles rather than per keystroke.',
        'aria-controls linking the field to the results region.',
        'The clear button needs its own name: "Clear search".',
      ],
      wcag: ['1.3.1 Info and Relationships.', '2.4.1 Bypass Blocks — the search landmark.', '3.3.2 Labels or Instructions.', '4.1.3 Status Messages.'],
      screenReader: 'Announced as "<label>, search text field". After a search: "24 results".',
      targetSize: 'Give Clear search at least 24px and expand it to 44px for touch.',
    },
    content: [
      'Placeholder shows what can be searched: "Search projects, tasks and people".',
      'Announce counts with the query: "24 results for cdn".',
      'The empty state suggests broadening: "No projects match \\"cdnn\\". Check the spelling or clear the environment filter."',
    ],
    dos: [
      'Keep the query visible after searching.',
      'Keep controls mounted, focused and editable while updating the separate results region. Preserve the open panel, caret and scroll position.',
      'Preserve shareable query state in the URL. Keep sensitive input private.',
      'Cancel superseded requests and discard late responses. Mark only results busy. Announce the settled count politely.',
    ],
    donts: [
      'Do not clear the query when results return.',
      'Do not block input or send an expensive request on every keystroke.',
      'Do not hide the search behind an icon on desktop where there is room for the field.',
    ],
    html: `<form class="sk-search" role="search" action="example-list.html">
  <label class="sk-visually-hidden" for="q">Search projects</label>
  <svg class="sk-search__icon" aria-hidden="true" focusable="false" width="16" height="16"><use href="#sk-icon-search" /></svg>
  <input class="sk-search__input" id="q" name="q" type="search" placeholder="Search projects"
         autocomplete="off" aria-controls="search-results" data-sk-filter-input="#search-results" />
  <button type="button" class="sk-search__clear" hidden>
    <svg aria-hidden="true" focusable="false" width="16" height="16"><use href="#sk-icon-close" /></svg>
    <span class="sk-visually-hidden">Clear search</span>
  </button>
</form>

<!-- Keep the input and polite announcement mounted when replacing results. -->
<p class="sk-visually-hidden" role="status" aria-atomic="true" data-sk-search-announcement></p>
<div id="search-results" class="sk-stack sk-stack--gap-8" role="region" aria-label="Search results">
  <p data-sk-filter-status>3 projects</p>
  <ul>
    <li>Website redesign</li>
    <li>Design system rollout</li>
    <li>Accessibility audit</li>
  </ul>
  <p data-sk-filter-empty hidden>Try another name or clear the search.</p>
</div>`,
    css: `.sk-search {
  display: flex;
  align-items: center;
  gap: var(--sk-space-8);
  /* Grows to fill a toolbar but never below 12rem, and never forces overflow. */
  flex: 1 1 20rem;
  min-inline-size: 0;
  max-inline-size: 32rem;
  min-block-size: var(--sk-control-size, var(--sk-control-height-md));
  padding-inline: var(--sk-control-padding-inline);
  background-color: var(--sk-color-field-bg);
  border: var(--sk-border-width-hairline) solid var(--sk-color-field-border);
  border-radius: var(--sk-radius-md);
}

.sk-search:focus-within {
  outline: var(--sk-focus-ring-width) solid var(--sk-color-focus-ring);
  outline-offset: var(--sk-focus-ring-offset);
  border-color: var(--sk-color-border-interactive);
}

.sk-search__icon { flex: 0 0 auto; fill: var(--sk-color-text-secondary); }

.sk-search__input {
  flex: 1 1 auto;
  min-inline-size: 0;
  border: none;
  background: transparent;
  color: var(--sk-color-text-primary);
  font-family: var(--sk-font-family-sans);
  font-size: var(--sk-font-size-body-md);
  line-height: 1.25;
  padding-block: max(0px, calc((var(--sk-control-size, var(--sk-control-height-md)) - 1lh - 2 * var(--sk-border-width-hairline)) / 2));
}
/* Match native single-line metrics without changing search-button placeholders. */
input.sk-search__input { line-height: normal; }
.sk-search__input:focus-visible { outline: none; }
.sk-search__input::placeholder { color: var(--sk-color-text-placeholder); opacity: 1; }

/* WebKit injects a dark clear glyph that vanishes on a dark field. Suppress it
   and use our own button, which inherits currentColor. */
.sk-search__input::-webkit-search-cancel-button,
.sk-search__input::-webkit-search-decoration { appearance: none; display: none; }

.sk-search__clear {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  inline-size: 1.5rem;
  block-size: min(1.5rem, calc(var(--sk-control-size, var(--sk-control-height-md)) - 2 * var(--sk-border-width-hairline)));
  padding: 0;
  border: none;
  border-radius: var(--sk-radius-full);
  background: transparent;
  color: var(--sk-color-text-secondary);
  cursor: pointer;
  position: relative;
}
.sk-search__clear::after { content: ""; position: absolute; inset: 50% auto auto 50%; translate: -50% -50%; min-inline-size: 24px; min-block-size: 24px; }
.sk-search__clear:hover { background-color: var(--sk-color-surface-hover); color: var(--sk-color-text-primary); }
.sk-search__clear > svg { fill: currentColor; }

.sk-search--submit { padding-inline-end: var(--sk-space-4); }
.sk-search--submit > [type="submit"] { flex: 0 1 auto; }
.sk-search--global { max-inline-size: 40rem; }
.sk-search--sm { --sk-control-size: var(--sk-control-height-sm); min-block-size: var(--sk-control-height-sm); flex-basis: 14rem; }
.sk-search--sm .sk-search__input { font-size: var(--sk-font-size-body-sm); }
@media (pointer: coarse) {
  .sk-search { min-block-size: var(--sk-layout-touch-target); }
  .sk-search__clear {
    flex-shrink: 0;
    inline-size: var(--sk-layout-touch-target);
    block-size: var(--sk-layout-touch-target);
    /* Include the field border in the target without moving adjacent fields. */
    margin-block: calc(-1 * var(--sk-border-width-hairline));
  }
}
@media (forced-colors: active) {
  .sk-search { border-color: CanvasText; }
  .sk-search:focus-within { outline-color: Highlight; }
  .sk-search__icon { color: CanvasText; }
}
`,
    related: ['text-field', 'combobox', 'command-palette', 'empty-state'],
  },

  {
    id: 'slider',
    name: 'Slider',
    category: 'form',
    status: 'stable',
    summary:
      'Selects a value from a continuous or stepped range where the approximate position matters more than the exact number. Always paired with a numeric readout, because a slider alone cannot be set precisely.',
    whenToUse: [
      'Values where relative position is meaningful: thresholds, sampling rates, opacity.',
      'Ranges the user will adjust and observe repeatedly.',
    ],
    whenNotToUse: [
      'A precise value the user already knows — use a number field.',
      'More than about two decimal places of precision.',
      'Fewer than five discrete options — use a Radio group or Segmented control.',
    ],
    anatomy: [
      { part: 'Track', required: true, description: 'The full range. Held to 3:1 as a graphical object.' },
      { part: 'Fill', required: true, description: 'The portion from the minimum to the current value.' },
      { part: 'Thumb', required: true, description: 'The draggable handle, at least 20px so it can be grabbed.' },
      { part: 'Value readout', required: true, description: 'A live numeric display, editable where practical.' },
      { part: 'Tick marks', required: false, description: 'For stepped ranges with few steps.' },
    ],
    variants: [
      { name: 'Single', className: 'sk-slider', description: 'One thumb.', use: 'Most cases.' },
      { name: 'Range', className: 'sk-slider--range', description: 'Two thumbs bounding a span.', use: 'Date and numeric ranges. Needs careful thumb-crossing rules.' },
      { name: 'With input', className: 'sk-slider--with-input', description: 'Slider plus an editable number field.', use: 'When both approximate dragging and exact entry are needed. Preferred default.' },
    ],
    sizes: [
      { name: 'Medium', className: '', height: '1.5rem', typeStyle: 'body-sm readout', description: 'The only size. A smaller thumb is not reliably grabbable.' },
    ],
    states: [
      { name: 'Rest', description: 'Track, fill and thumb.', trigger: 'default' },
      { name: 'Hover', description: 'Thumb grows slightly.', trigger: ':hover' },
      { name: 'Focus visible', description: 'Ring around the thumb.', trigger: ':focus-visible' },
      { name: 'Dragging', description: 'Native range value and readout update; no duplicate live-region announcements.', trigger: ':active' },
      { name: 'Disabled', description: 'Grey throughout.', trigger: ':disabled' },
    ],
    props: [
      { name: 'min', type: 'number', required: true, description: 'Lower bound.' },
      { name: 'max', type: 'number', required: true, description: 'Upper bound.' },
      { name: 'step', type: 'number', default: '1', description: 'Increment.' },
      { name: 'value', type: 'number | [number, number]', required: true, description: 'Current value, or range bounds.' },
      { name: 'formatValue', type: '(n: number) => string', description: 'Formats the readout and aria-valuetext. Raw numbers rarely carry units.' },
    ],
    tokensUsed: ['color-progress-track', 'color-border-strong', 'color-control-checked', 'color-surface-base', 'color-focus-ring', 'radius-full'],
    darkMode:
      'Use color-progress-track and color-control-checked for adjacent segments with at least 3:1 contrast. A strong outline shows the full scale. The thumb keeps a surface-base fill and a brand border.',
    accessibility: {
      role: 'Native <input type="range">, or role="slider" when a native input cannot express the interaction.',
      keyboard: [
        { keys: 'Arrow Left / Right / Up / Down', action: 'Change by one step.' },
        { keys: 'Page Up / Page Down', action: 'Change by a larger increment, typically ten steps.' },
        { keys: 'Home / End', action: 'Jump to minimum or maximum.' },
      ],
      aria: [
        'aria-valuenow, aria-valuemin and aria-valuemax are supplied by the native input.',
        'aria-valuetext is essential whenever the raw number is not self-explanatory: "3600 seconds (1 hour)", not "3600".',
        'Each thumb of a range slider needs its own accessible name: "Earliest due date", "Latest due date".',
        'Let the native slider announce value changes; keep the duplicate output aria-live=off.',
      ],
      wcag: ['1.4.11 Non-text Contrast.', '2.1.1 Keyboard.', '2.5.1 Pointer Gestures — dragging must have a keyboard equivalent, which the native input provides.', '2.5.8 Target Size.', '4.1.2 Name, Role, Value.'],
      screenReader: 'Announced as "<label>, slider, <valuetext>, minimum <min>, maximum <max>".',
      targetSize: 'The thumb is 20px visually with a 24px hit area; 44px on coarse pointers.',
    },
    content: [
      'Always show the current value as text.',
      'Label the bounds when they are not obvious.',
      'Use aria-valuetext to give raw numbers meaning and units.',
    ],
    dos: [
      'Pair the slider with a number input for exact entry.',
      'Snap to sensible steps.',
      'Show the unit in the readout.',
    ],
    donts: [
      'Do not use a slider as the only way to set a precise value.',
      'Do not announce every intermediate value during a drag.',
      'Do not use a slider for fewer than five options.',
    ],
    html: `<div class="sk-field">
  <label class="sk-field__label" for="reminder-slider">Reminder lead time</label>
  <div class="sk-slider sk-slider--with-input">
    <input class="sk-slider__input" id="reminder-slider" type="range"
           min="60" max="86400" step="60" value="3600"
           data-sk-unit="seconds" aria-valuetext="3600 seconds, 1 hour" />
    <input class="sk-input sk-slider__number" type="number" data-sk-slider-value="reminder-slider" aria-label="Exact reminder lead time in seconds" min="60" max="86400" step="60" value="3600" />
    <output class="sk-slider__output" for="reminder-slider">1 hour</output>
  </div>
</div>`,
    css: `.sk-slider {
  display: flex;
  align-items: center;
  gap: var(--sk-space-16);
  min-inline-size: 0;
}

.sk-slider--with-input { flex-wrap: wrap; }
.sk-slider__number { flex: 0 1 7rem; inline-size: 7rem; min-inline-size: 0; }
.sk-slider--range { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--sk-space-12); }
.sk-slider__bound { display: grid; grid-template-columns: minmax(0, 1fr) minmax(4rem, 7rem); align-items: center; gap: var(--sk-space-8); }
.sk-slider__bound > label { grid-column: 1 / -1; }
.sk-slider__bound .sk-slider__number { inline-size: 100%; }

/* The track takes all available width; the readout keeps its intrinsic size. */
.sk-slider__input {
  flex: 1 1 auto;
  min-inline-size: 0;
  appearance: none;
  background: transparent;
  block-size: 1.5rem;
  margin: 0;
  cursor: pointer;
}

.sk-slider__input::-webkit-slider-runnable-track {
  block-size: 0.375rem;
  border-radius: var(--sk-radius-full);
  background: linear-gradient(
    var(--sk-slider-direction, to right),
    var(--sk-color-control-checked) 0 var(--sk-slider-progress, 50%),
    var(--sk-color-progress-track) var(--sk-slider-progress, 50%) 100%
  );
  outline: 1px solid var(--sk-color-border-strong);
}
:dir(rtl) .sk-slider__input { --sk-slider-direction: to left; }
.sk-slider__input::-moz-range-track {
  block-size: 0.375rem;
  border-radius: var(--sk-radius-full);
  background-color: var(--sk-color-progress-track);
  outline: 1px solid var(--sk-color-border-strong);
}
.sk-slider__input::-moz-range-progress {
  block-size: 0.375rem;
  border-radius: var(--sk-radius-full);
  background-color: var(--sk-color-control-checked);
}

/* Thumb keeps a page-coloured fill plus a brand border so it stays a distinct
   object over both the filled and unfilled parts of the track. */
.sk-slider__input::-webkit-slider-thumb {
  appearance: none;
  inline-size: 1.25rem;
  block-size: 1.25rem;
  margin-block-start: -0.4375rem;
  border: var(--sk-border-width-thick) solid var(--sk-color-control-checked);
  border-radius: var(--sk-radius-full);
  background-color: var(--sk-color-surface-base);
  box-shadow: var(--sk-elevation-1);
  transition: scale var(--sk-duration-fast) var(--sk-easing-standard);
}
.sk-slider__input::-moz-range-thumb {
  inline-size: 1.25rem;
  block-size: 1.25rem;
  border: var(--sk-border-width-thick) solid var(--sk-color-control-checked);
  border-radius: var(--sk-radius-full);
  background-color: var(--sk-color-surface-base);
}

.sk-slider__input:hover::-webkit-slider-thumb { scale: 1.1; }
.sk-slider__input:focus-visible { outline: none; }
.sk-slider__input:focus-visible::-webkit-slider-thumb {
  outline: var(--sk-focus-ring-width) solid var(--sk-color-focus-ring);
  outline-offset: var(--sk-focus-ring-offset);
}
.sk-slider__input:focus-visible::-moz-range-thumb {
  outline: var(--sk-focus-ring-width) solid var(--sk-color-focus-ring);
  outline-offset: var(--sk-focus-ring-offset);
}

.sk-slider__input:disabled { cursor: not-allowed; }
.sk-slider__input:disabled::-webkit-slider-thumb { border-color: var(--sk-color-border-disabled); }

.sk-slider__output {
  flex: 0 0 auto;
  min-inline-size: 0;
  max-inline-size: 9rem;
  text-align: end;
  font-size: var(--sk-font-size-body-sm);
  font-variant-numeric: tabular-nums;
  color: var(--sk-color-text-primary);
}

@media (pointer: coarse) {
  .sk-slider__input { min-block-size: 2.75rem; }
  .sk-slider__input::-moz-range-thumb { inline-size: 1.75rem; block-size: 1.75rem; }
  .sk-slider__input::-webkit-slider-thumb { inline-size: 1.75rem; block-size: 1.75rem; margin-block-start: -0.6875rem; }
}

@media (prefers-reduced-motion: reduce) {
  .sk-slider__input::-webkit-slider-thumb { transition: none; }
}

/* The filled portion of the track is what shows the value. It is a background,
   so in HCM the slider reads as empty at every position. */
@media (forced-colors: active) {
  .sk-slider__input { forced-color-adjust: none; }
  .sk-slider__input::-webkit-slider-runnable-track { background: CanvasText; outline-color: CanvasText; }
  .sk-slider__input::-moz-range-track { background-color: CanvasText; }
  .sk-slider__input::-webkit-slider-thumb { background-color: Highlight; border: 1px solid CanvasText; }
  .sk-slider__input::-moz-range-thumb { background-color: Highlight; border: 1px solid CanvasText; }
  .sk-slider__input:focus-visible { outline-color: Highlight; }
}
`,
    related: ['text-field', 'form-field', 'progress'],
  },

  {
    id: 'file-upload',
    name: 'File upload',
    category: 'form',
    status: 'stable',
    summary:
      'Accepts one or more files by click or drag. The drop zone is a convenience; the button is the real control, because drag and drop is not keyboard-operable.',
    whenToUse: ['Importing task exports, certificates, CSVs.', 'Attaching evidence to a change request.'],
    whenNotToUse: ['Pasted text — offer a Textarea instead, which is faster for small content.', 'A single well-known file the system can fetch itself.'],
    anatomy: [
      { part: 'File input', required: true, description: 'A real <input type="file">, visually hidden but focusable and in the accessibility tree.' },
      { part: 'Drop zone', required: false, description: 'The dashed region. Purely a pointer enhancement.' },
      { part: 'Browse button', required: true, description: 'The keyboard and assistive-technology path. Never optional.' },
      { part: 'Constraints text', required: true, description: 'Accepted types and maximum size, stated before selection rather than as an error after.' },
      { part: 'File list', required: true, description: 'Selected files with size, progress and a remove button each.' },
    ],
    variants: [
      { name: 'Drop zone', className: 'sk-upload', description: 'Large dashed region.', use: 'Primary import screens.' },
      { name: 'Compact', className: 'sk-upload--compact', description: 'Button plus a file list.', use: 'Inside a form among other fields.' },
    ],
    sizes: [
      { name: 'Medium', className: '', height: 'auto', typeStyle: 'body-md', description: 'The only size.' },
    ],
    states: [
      { name: 'Empty', description: 'Prompt and constraints.', trigger: 'default' },
      { name: 'Drag over', description: 'Brand border and tint. Must not be the only indication a drop will work.', trigger: '[data-dragover]' },
      { name: 'Uploading', description: 'Per-file progress bar with a cancel button.', trigger: '[data-uploading]' },
      { name: 'Complete', description: 'Explicit Uploaded text per file.', trigger: '[data-complete]' },
      { name: 'Rejected', description: 'Visible status names each refused file and its reason; accepted files remain selected.', trigger: 'role=status text' },
      { name: 'Failed', description: 'Keep the file with Retry and Remove buttons.', trigger: '[data-error]' },
    ],
    props: [
      { name: 'accept', type: 'string', description: 'MIME types or extensions. Also state them in visible text — accept is a hint, not validation.' },
      { name: 'multiple', type: 'boolean', default: 'false', description: 'Allow several files.' },
      { name: 'maxSize', type: 'number', description: 'Bytes. Map to createUpload(root, { maxBytes }) or data-sk-max-bytes. Enforce on the server as well.' },
      { name: 'upload', type: '(file, signal, progress) => Promise<void>', description: 'Application transport. Without it this control selects files only.' },
    ],
    tokensUsed: ['color-border-default', 'color-border-brand', 'color-surface-sunken', 'color-surface-selected', 'color-status-danger-text', 'radius-lg'],
    darkMode:
      'The dashed drop zone uses surface-sunken, which in dark mode is *darker* than the page — the opposite direction from floating surfaces. A recessed region reads as recessed by going darker, and this is the one place in dark mode where a surface should be darker than its parent. The drag-over tint uses surface-selected plus a 2px brand border, since the tint alone is imperceptible on dark.',
    accessibility: {
      role: 'Native <input type="file">.',
      keyboard: [
        { keys: 'Tab', action: 'Focus the input or its associated button.' },
        { keys: 'Enter / Space', action: 'Open the system file picker.' },
        { keys: 'Tab through the file list', action: 'Reach each remove button.' },
      ],
      aria: [
        'The input must be visually hidden with the clip technique, not display:none, so it remains focusable and announced.',
        'A <label> wraps or points at the input; the "Browse" button is that label styled as a button.',
        'Constraints are linked with aria-describedby so they are announced before the picker opens.',
        'Upload progress goes in an aria-live="polite" region, announced at milestones, not continuously.',
        'Each remove button names its file: "Remove tasks-export.csv".',
        'Drag and drop must never be the only way to add a file (WCAG 2.5.7).',
      ],
      wcag: ['1.3.1 Info and Relationships.', '2.1.1 Keyboard.', '2.5.7 Dragging Movements — a single-pointer alternative is required.', '3.3.1 Error Identification.', '4.1.3 Status Messages.'],
      screenReader: 'Announced as "<label>, button" for the browse control, then the file list as a normal list with per-file status.',
      targetSize: 'The browse button and each remove button meet minimums; the drop zone is large by construction.',
    },
    content: [
      'State constraints up front: "CSV or task export, up to 10 MB".',
      'Rejection messages name the file and the reason: "records.pdf was not added. Only CSV and task exports are accepted."',
      'Show file sizes in human units.',
    ],
    dos: [
      'Always provide the button path alongside drag and drop.',
      'Validate on the server regardless of the accept attribute.',
      'Allow cancelling an in-progress upload.',
    ],
    donts: [
      'Do not hide the input with display:none.',
      'Do not make drag and drop the only mechanism.',
      'Do not clear the whole list because one file was rejected.',
    ],
    html: `<div class="sk-upload">
  <input class="sk-upload__input sk-visually-hidden" id="import" type="file"
         accept=".csv,.json" multiple aria-describedby="import-constraints" />
  <div class="sk-upload__zone">
    <svg class="sk-upload__icon" aria-hidden="true" focusable="false" width="32" height="32"><use href="#sk-icon-upload" /></svg>
    <p class="sk-upload__prompt">
      <label class="sk-button sk-button--secondary" for="import">Choose files</label>
      <span class="sk-upload__hint-drag">or drag them here</span>
    </p>
    <p class="sk-upload__constraints" id="import-constraints">CSV or task export, up to 10 MB each.</p>
  </div>

  <ul class="sk-upload__list">
    <li class="sk-upload__file">
      <span class="sk-upload__file-name">tasks-export.csv</span>
      <span class="sk-upload__file-meta">2.4 MB</span>
      <button type="button" class="sk-icon-button sk-icon-button--sm">
        <svg aria-hidden="true" focusable="false" width="16" height="16"><use href="#sk-icon-close" /></svg>
        <span class="sk-visually-hidden">Remove tasks-export.csv</span>
      </button>
    </li>
  </ul>
  <p class="sk-visually-hidden" role="status">1 file selected.</p>
</div>`,
    css: `.sk-upload { display: flex; flex-direction: column; gap: var(--sk-space-12); min-inline-size: 0; }

.sk-upload__zone {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--sk-space-8);
  padding: var(--sk-space-32) var(--sk-space-16);
  text-align: center;
  /* Recessed regions go darker in dark mode — the opposite of floating surfaces. */
  background-color: var(--sk-color-surface-sunken);
  border: var(--sk-border-width-thick) dashed var(--sk-color-border-default);
  border-radius: var(--sk-radius-lg);
  transition: border-color var(--sk-duration-fast) var(--sk-easing-standard),
              background-color var(--sk-duration-fast) var(--sk-easing-standard);
}

.sk-upload--compact .sk-upload__zone { align-items: flex-start; padding: 0; border: 0; background: transparent; }
.sk-upload--compact .sk-upload__icon, .sk-upload--compact .sk-upload__hint-drag { display: none; }
.sk-upload__file[data-error] { border-color: var(--sk-color-field-border-error); }
.sk-upload__icon { fill: var(--sk-color-text-tertiary); }

.sk-upload__prompt {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--sk-space-8);
  margin: 0;
}
.sk-upload__hint-drag { color: var(--sk-color-text-secondary); font-size: var(--sk-font-size-body-sm); }
.sk-upload__constraints { margin: 0; font-size: var(--sk-font-size-body-sm); color: var(--sk-color-text-secondary); }

.sk-upload[data-dragover] .sk-upload__zone {
  border-color: var(--sk-color-border-brand);
  background-color: var(--sk-color-surface-selected);
  border-style: solid;
}

/* Focusing the hidden input must still show a visible indicator on the drop area. */
.sk-upload__input:focus-visible ~ .sk-upload__zone {
  outline: var(--sk-focus-ring-width) solid var(--sk-color-focus-ring);
  outline-offset: var(--sk-focus-ring-offset);
}

.sk-upload__list { display: flex; flex-direction: column; gap: var(--sk-space-4); margin: 0; padding: 0; list-style: none; }

.sk-upload__file {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--sk-space-8);
  min-inline-size: 0;
  padding: var(--sk-control-padding-block) var(--sk-control-padding-inline);
  background-color: var(--sk-color-surface-raised);
  border: var(--sk-border-width-hairline) solid var(--sk-color-border-subtle);
  border-radius: var(--sk-radius-md);
}
/* Name absorbs slack and truncates; meta and the remove button never shrink. */
.sk-upload__file-name {
  flex: 1 1 auto;
  min-inline-size: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--sk-font-size-body-sm);
  color: var(--sk-color-text-primary);
}
.sk-upload__file-meta { flex: 0 0 auto; font-size: var(--sk-font-size-body-xs); color: var(--sk-color-text-tertiary); font-variant-numeric: tabular-nums; }
.sk-upload__file[data-rejected] { border-color: var(--sk-color-field-border-error); }
.sk-upload__file-error { flex: 1 0 100%; font-size: var(--sk-font-size-body-xs); color: var(--sk-color-status-danger-text); }
/* The drop zone is a dashed border and a tinted background. The tint goes, so
   the border is the whole component; the drag state needs its own signal
   because a background change alone would be invisible. */
@media (forced-colors: active) {
  .sk-upload__zone { border-color: CanvasText; }
  .sk-upload[data-dragover] .sk-upload__zone { border-color: Highlight; outline: 2px solid Highlight; outline-offset: -4px; }
  .sk-upload__input:focus-visible ~ .sk-upload__zone { outline-color: Highlight; }
  .sk-upload__icon { color: CanvasText; }
}
`,
    related: ['form-field', 'progress', 'alert'],
  },

  {
    id: 'fieldset',
    name: 'Fieldset',
    category: 'form',
    status: 'stable',
    summary:
      'Groups related fields under one heading, giving screen reader users the context sighted users get from visual proximity.',
    whenToUse: [
      'Any group of radios or checkboxes. Mandatory there, not optional.',
      'Sections of a long form: "Contact details", "Network settings".',
      'Composite values split across inputs, such as a date entered as three fields.',
    ],
    whenNotToUse: ['A single unrelated field.', 'Purely visual grouping with no shared meaning — use a Card.'],
    anatomy: [
      { part: 'Fieldset', required: true, description: 'The native element. Its default border and padding are reset.' },
      { part: 'Legend', required: true, description: 'The group name, announced before each contained control.' },
      { part: 'Description', required: false, description: 'Guidance for the group, referenced by aria-describedby from the fieldset.' },
      { part: 'Fields', required: true, description: 'The controls.' },
    ],
    variants: [
      { name: 'Plain', className: 'sk-fieldset', description: 'Legend and fields, no chrome.', use: 'Inside an already-sectioned form.' },
      { name: 'Bordered', className: 'sk-fieldset--bordered', description: 'Boxed with a visible boundary.', use: 'Visually separating an optional or advanced group.' },
      { name: 'Section', className: 'sk-fieldset--section', description: 'Legend styled as a section heading with a rule beneath.', use: 'Top-level sections of a long form.' },
    ],
    sizes: [{ name: 'Medium', className: '', height: 'auto', typeStyle: 'heading-sm legend', description: 'The only size.' }],
    states: [
      { name: 'Rest', description: 'Normal.', trigger: 'default' },
      { name: 'Disabled', description: 'The native disabled attribute cascades to every contained control — the only element in HTML that does this.', trigger: '[disabled]' },
      { name: 'Invalid', description: 'A group-level error under the legend.', trigger: '[data-invalid]' },
    ],
    props: [
      { name: 'legend', type: 'string', required: true, description: 'Group name.' },
      { name: 'description', type: 'string', description: 'Guidance for the whole group.' },
      { name: 'variant', type: "'plain' | 'bordered' | 'section'", default: "'plain'", description: 'Treatment.' },
    ],
    tokensUsed: ['color-text-primary', 'color-border-subtle', 'color-surface-raised', 'space-16', 'space-24'],
    darkMode:
      'The bordered variant relies on border-default, which steps from neutral-300 to neutral-700. A common mistake is reusing the light-mode border on dark, where it glares; the correct direction for a boundary on a dark surface is *darker* relative to white, i.e. lower in the ramp than the eye first expects.',
    accessibility: {
      role: 'Native <fieldset> and <legend>.',
      keyboard: [{ keys: 'Tab', action: 'Moves through contained fields. The fieldset is not a tab stop.' }],
      aria: [
        'The <legend> must be the first child of the <fieldset>. Out of order, browsers stop associating them.',
        'aria-describedby on the fieldset for group guidance.',
        'The disabled attribute on a fieldset disables all descendants natively — useful, and easy to forget you have applied.',
        'Do not replace a fieldset with a div plus a heading unless you also add role="group" and aria-labelledby.',
      ],
      wcag: ['1.3.1 Info and Relationships.', '2.4.6 Headings and Labels.', '3.3.2 Labels or Instructions.'],
      screenReader: 'The legend is announced when focus first enters the group, and often prepended to each control label.',
      targetSize: 'Not applicable.',
    },
    content: [
      'Legends are short noun phrases: "Network settings", not "Please enter your network settings".',
      'Do not repeat the legend inside each field label — screen readers would read it twice.',
    ],
    dos: [
      'Put the legend first.',
      'Use a fieldset for every radio and checkbox group.',
      'Keep groups to a coherent set of about seven fields.',
    ],
    donts: [
      'Do not nest fieldsets more than one level deep.',
      'Do not use a fieldset purely for visual boxing.',
      'Do not apply display:flex directly to a fieldset in older browsers — wrap the contents in a div instead, since legacy engines mishandle it.',
    ],
    html: `<fieldset class="sk-fieldset sk-fieldset--section" aria-describedby="defaults-desc">
  <legend class="sk-fieldset__legend">Task defaults</legend>
  <p class="sk-fieldset__description" id="defaults-desc">Applies to new tasks in this project.</p>
  <div class="sk-fieldset__body">
    <div class="sk-field">
      <label class="sk-field__label" for="default-priority">Priority</label>
      <select class="sk-select" id="default-priority" name="priority">
        <option>Low</option><option selected>Normal</option><option>High</option>
      </select>
    </div>
    <div class="sk-field">
      <label class="sk-field__label" for="default-reviewer">Reviewer</label>
      <input class="sk-input" id="default-reviewer" name="reviewer" value="Kim Lee" />
    </div>
  </div>
</fieldset>`,
    css: `.sk-fieldset {
  min-inline-size: 0;
  margin: 0;
  padding: 0;
  border: none;
}

.sk-fieldset__legend {
  padding: 0;
  font-size: var(--sk-font-size-heading-sm);
  line-height: var(--sk-line-height-heading-sm);
  font-weight: var(--sk-font-weight-semibold);
  color: var(--sk-color-text-primary);
}

.sk-fieldset__description {
  margin-block: var(--sk-space-4) 0;
  font-size: var(--sk-font-size-body-sm);
  color: var(--sk-color-text-secondary);
}

/* Contents live in a flex column: legacy engines mishandle display:flex applied
   directly to a fieldset, so the body wrapper does the layout. */
.sk-fieldset__body {
  display: flex;
  flex-direction: column;
  gap: var(--sk-space-16);
  min-inline-size: 0;
  margin-block-start: var(--sk-space-16);
}

.sk-fieldset--bordered {
  padding: var(--sk-space-16);
  border: var(--sk-border-width-hairline) solid var(--sk-color-border-default);
  border-radius: var(--sk-radius-lg);
  background-color: var(--sk-color-surface-raised);
}
.sk-fieldset--bordered .sk-fieldset__legend { padding-inline: var(--sk-space-8); margin-inline-start: calc(var(--sk-space-8) * -1); }

.sk-fieldset--section .sk-fieldset__legend {
  inline-size: 100%;
  padding-block-end: var(--sk-space-8);
  border-block-end: var(--sk-border-width-hairline) solid var(--sk-color-border-subtle);
}

.sk-fieldset:disabled .sk-fieldset__legend,
.sk-fieldset:disabled .sk-fieldset__description { color: var(--sk-color-text-secondary); }
@media (forced-colors: active) {
  .sk-fieldset--bordered { border-color: CanvasText; }
  .sk-fieldset:disabled .sk-fieldset__legend { color: GrayText; }
}
`,
    related: ['form-field', 'checkbox', 'radio-group'],
  },

  /* ------------------------------------------------------------------ *
   * Number input
   * ------------------------------------------------------------------ */
  {
    id: 'number-input',
    name: 'Number input',
    category: 'form',
    status: 'stable',
    summary:
      'A numeric field with steppers, clamping and a spinbutton contract. Built on type="text" with inputmode="numeric", never type="number".',
    whenToUse: [
      'Quantities, limits, prices, durations — any value with a meaningful minimum, maximum or step.',
      'Where the user may want to nudge a value rather than retype it.',
    ],
    whenNotToUse: [
      'Identifiers that merely happen to be digits: a phone number, a postcode, a card number, a year. Those are text, and treating them as numbers strips leading zeros and offers arithmetic nobody wants.',
      'A value from a small fixed set — use a Select or a Radio group.',
      'A value best chosen by feel rather than by figure — use a Slider, or pair one with this.',
    ],
    anatomy: [
      { part: 'Input', required: true, description: 'type="text" with inputmode="numeric" and role="spinbutton".' },
      { part: 'Steppers', required: false, description: 'Increment and decrement buttons. aria-hidden and tabindex="-1" — the spinbutton already exposes the operation.' },
      { part: 'Unit suffix', required: false, description: 'An adornment reading "days" or "kg", so the label need not carry the unit in brackets.' },
    ],
    variants: [
      { name: 'Plain', className: 'sk-number', description: 'Input only.', use: 'Default. Keyboard and typing cover most cases.' },
      { name: 'Stepped', className: 'sk-number--stepped', description: 'With increment and decrement buttons.', use: 'Small ranges a pointer user will nudge, such as a quantity from 1 to 10.' },
      { name: 'Grouped', className: 'sk-number--grouped', description: 'Thousands separators while unfocused.', use: 'Large figures read more than edited. Off by default because grouping breaks copy-paste into a spreadsheet.' },
    ],
    sizes: [
      { name: 'Small', className: 'sk-number--sm', height: 'control-height-sm', typeStyle: 'body-sm', description: 'Inside a table row or a toolbar.' },
      { name: 'Medium', className: '', height: '2.75rem', typeStyle: 'body-md', description: 'Default.' },
    ],
    states: [
      { name: 'Rest', description: 'Default border.', trigger: 'default' },
      { name: 'Focus visible', description: 'Focus ring, brand border.', trigger: ':focus-visible' },
      { name: 'Invalid', description: 'Danger border, message referenced by aria-describedby.', trigger: '[aria-invalid="true"]' },
      { name: 'At a bound', description: 'The stepper for that direction is dimmed and a further press announces the bound rather than doing nothing.', trigger: '[data-at-min], [data-at-max]' },
      { name: 'Disabled', description: 'Not focusable, no steppers.', trigger: ':disabled' },
    ],
    props: [
      { name: 'min', type: 'number', description: 'Lower bound. Exposed as aria-valuemin.' },
      { name: 'max', type: 'number', description: 'Upper bound. Exposed as aria-valuemax.' },
      { name: 'step', type: 'number', default: '1', description: 'Arrow-key increment, and the grid values snap to.' },
      { name: 'bigStep', type: 'number', default: 'step x 10', description: 'PageUp and PageDown increment.' },
      { name: 'precision', type: 'number', description: 'Decimal places. Inferred from step when omitted.' },
      { name: 'format', type: 'boolean', default: 'false', description: 'Group thousands while unfocused.' },
    ],
    tokensUsed: ['color-field-bg', 'color-field-border', 'color-text-primary', 'color-text-secondary', 'color-focus-ring'],
    darkMode:
      'The field background is surface-sunken on dark rather than a lighter step — an input is a recess, and recesses go darker as the page goes dark. The stepper divider uses border-subtle, which steps darker too, so it does not outrank the field border beside it.',
    accessibility: {
      role: 'role="spinbutton" on the input, which is what gives the user the bounds and the current value without a separate hint.',
      keyboard: [
        { keys: 'Arrow Up / Down', action: 'Increment or decrement by step.' },
        { keys: 'Page Up / Page Down', action: 'By bigStep, ten steps by default.' },
        { keys: 'Home / End', action: 'Jump to min or max, where those exist.' },
        { keys: 'Typing', action: 'Free text entry. Clamping happens on blur, not per keystroke.' },
      ],
      aria: [
        'aria-valuenow, aria-valuemin and aria-valuemax reflect the live state.',
        'aria-valuetext carries the formatted value, so 1500 is announced as "1,500" when grouping is on.',
        'Steppers are aria-hidden with tabindex="-1". They duplicate an operation the spinbutton already exposes, and announcing them makes every numeric field three controls instead of one.',
        'aria-invalid when the field holds something unparseable.',
      ],
      wcag: [
        '4.1.2 Name, Role, Value — the spinbutton contract is the value.',
        '2.1.1 Keyboard',
        '3.3.1 Error Identification — the clamp announces what it changed and why.',
        '2.5.8 Target Size — steppers are 24x24 minimum, which the native type="number" spinners are not.',
      ],
      screenReader:
        'Announced as "Target length, spin button, 45, minimum 1, maximum 260". Clamping on blur announces "Adjusted to 260, the nearest allowed value" rather than silently changing what was typed.',
      targetSize: 'Steppers are 24x24 CSS px minimum at every density.',
    },
    content: [
      'The label names the quantity, not the unit: "Target length" with a "days" suffix, not "Length (days)".',
      'State the range in the hint before the user types, not in an error after: "Between 1 and 260".',
      'Never write "Invalid number". Say what a valid one looks like.',
    ],
    dos: [
      'Use type="text" with inputmode="numeric".',
      'Clamp on blur so partial input stays typeable.',
      'Announce a clamp rather than silently rewriting.',
      'Put the unit in a suffix adornment.',
    ],
    donts: [
      'Never use type="number". It changes value on scroll, discards invalid input before you can show it, and its spinners are unstyleable and too small.',
      'Never bind the mouse wheel. Scrolling a page must not change a value the user is not looking at.',
      'Never clamp on every keystroke — "10" becomes impossible to type when the minimum is 5.',
      'Never use this for identifiers that merely look numeric.',
    ],
    html: `<div class="sk-field">
  <label class="sk-field__label" for="target-days">Target length</label>
  <p class="sk-field__hint" id="target-days-hint">Working days from the start date. Between 1 and 260.</p>
  <div class="sk-number sk-number--stepped sk-input-group">
    <!-- type="text" + inputmode, never type="number". -->
    <input class="sk-input" id="target-days" name="targetDays" type="text"
           inputmode="numeric" value="45"
           data-sk-number min="1" max="260" step="1"
           aria-describedby="target-days-hint" />
    <span class="sk-input-group__suffix" aria-hidden="true">days</span>
    <span class="sk-number__steppers">
      <button type="button" class="sk-number__step" data-sk-step="1" tabindex="-1" aria-hidden="true">
        <svg focusable="false" width="12" height="12"><use href="#sk-icon-chevron-up" /></svg>
      </button>
      <button type="button" class="sk-number__step" data-sk-step="-1" tabindex="-1" aria-hidden="true">
        <svg focusable="false" width="12" height="12"><use href="#sk-icon-chevron-down" /></svg>
      </button>
    </span>
  </div>
</div>`,
    css: `.sk-number { display: flex; align-items: stretch; flex-wrap: wrap; }
.sk-number .sk-input { flex: 1 1 5ch; min-inline-size: min(100%, calc(5ch + var(--sk-space-24))); }
.sk-number .sk-input-group__suffix { flex: 0 1 auto; min-inline-size: 0; white-space: normal; overflow-wrap: anywhere; }

.sk-number--stepped .sk-input { font-variant-numeric: tabular-nums; }
.sk-number__steppers {
  margin-inline-start: auto;
  /* Include the wrapper border in the hit area at the smallest density. */
  margin-block: calc(-1 * var(--sk-border-width-hairline));
  display: flex;
  flex-direction: row;
  flex: 0 0 auto;
  border-inline-start: var(--sk-border-width-hairline) solid var(--sk-color-border-subtle);
}
.sk-number__step {
  font-size: var(--sk-font-size-label-md);
  line-height: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  /* 24x24 minimum per 2.5.8, which the native spinners miss. */
  inline-size: 1.75rem;
  align-self: stretch;
  min-block-size: 1.5rem;
  padding: 0;
  background: none;
  border: none;
  color: var(--sk-color-text-secondary);
  cursor: pointer;
}
.sk-number__step:hover { background-color: var(--sk-color-surface-hover); color: var(--sk-color-text-primary); }
.sk-number__step svg { fill: currentColor; }
.sk-number__step + .sk-number__step { border-inline-start: var(--sk-border-width-hairline) solid var(--sk-color-border-subtle); }

.sk-number[data-at-max] .sk-number__step[data-sk-step="1"],
.sk-number[data-at-min] .sk-number__step[data-sk-step="-1"] { color: var(--sk-color-text-disabled); }

.sk-number--grouped .sk-input { font-variant-numeric: tabular-nums; }

.sk-number--sm .sk-number__step { inline-size: 1.5rem; min-block-size: 1.5rem; }
@media (pointer: coarse) {
  .sk-number .sk-number__step {
    inline-size: var(--sk-layout-touch-target);
    min-block-size: var(--sk-layout-touch-target);
  }
}

@media (forced-colors: active) {
  .sk-number__steppers { border-inline-start-color: CanvasText; }
  .sk-number__step + .sk-number__step { border-inline-start-color: CanvasText; }
  .sk-number__step { color: CanvasText; }
  .sk-number[data-at-max] .sk-number__step[data-sk-step="1"],
  .sk-number[data-at-min] .sk-number__step[data-sk-step="-1"] { color: GrayText; }
}`,
    related: ['text-field', 'slider', 'form-field'],
  },

  /* ------------------------------------------------------------------ *
   * Tag input
   * ------------------------------------------------------------------ */
  {
    id: 'tag-input',
    name: 'Tag input',
    category: 'form',
    status: 'stable',
    summary:
      'Enter or paste several labels as removable tokens. Suggestions can help people reuse an existing label.',
    whenToUse: [
      'Labels or keywords people can create or paste in batches.',
      'Free-form entry where the set is not known in advance.',
    ],
    whenNotToUse: [
      'A single value — use a Combobox.',
      'Several existing records found by typing. Prefer the Multi-select variant of Combobox. Keep a checkbox group for a few visible options.',
      'A very large fixed set where the user must browse rather than search — use a transfer list or a dedicated picker.',
    ],
    anatomy: [
      { part: 'Tokens', required: true, description: 'One per value, each with a remove button naming its own tag.' },
      { part: 'Input', required: true, description: 'role="combobox" with aria-autocomplete="list".' },
      { part: 'Suggestions', required: false, description: 'role="listbox" of matches, filtered as the user types.' },
      { part: 'Count', required: false, description: 'A live count where a maximum applies.' },
    ],
    variants: [
      { name: 'Free', className: 'sk-tag-input', description: 'Any value may be added.', use: 'Labels and keywords the user invents.' },
      { name: 'Strict', className: 'sk-tag-input--strict', description: 'Only values from the suggestion list.', use: 'People, projects, anything that must resolve to a real record.' },
    ],
    sizes: [
      { name: 'Small', className: 'sk-tag-input--sm', height: 'control-height-sm', typeStyle: 'body-sm', description: 'Filter bars.' },
      { name: 'Medium', className: '', height: '2.75rem', typeStyle: 'body-md', description: 'Default.' },
    ],
    states: [
      { name: 'Rest', description: 'Tokens and an empty input.', trigger: 'default' },
      { name: 'Focus within', description: 'The whole control takes the focus ring, not just the input inside it.', trigger: ':focus-within' },
      { name: 'Armed', description: 'A token selected by Backspace or arrow key, awaiting a second press to remove.', trigger: '[data-armed]' },
      { name: 'Suggesting', description: 'Listbox open, aria-expanded="true".', trigger: '[aria-expanded="true"]' },
      { name: 'Full', description: 'The maximum is reached; adding announces the limit.', trigger: '[data-full]' },
    ],
    props: [
      { name: 'value', type: 'string[]', required: true, description: 'Current tags.' },
      { name: 'options', type: 'string[]', description: 'Suggestions.' },
      { name: 'strict', type: 'boolean', default: 'false', description: 'Reject anything not in options.' },
      { name: 'max', type: 'number', description: 'Maximum tags.' },
      { name: 'normalise', type: '(raw: string) => string | null', description: 'Rewrite or reject a tag. Null rejects.' },
    ],
    tokensUsed: ['color-field-bg', 'color-field-border', 'color-surface-brand-subtle', 'color-text-brand', 'color-focus-ring', 'color-border-brand'],
    darkMode:
      'Tokens use surface-brand-subtle, which on dark is the 950 step of the brand ramp rather than a darkened 50 — a darkened light tint goes muddy and stops reading as brand. Each token also carries a border on dark, because a 950 tint on a 900 surface has almost no edge; this is the same rule tinted badges follow.',
    accessibility: {
      role: 'A combobox whose value is a list. Tokens are not focusable in the tab order; they are reached from the input with arrow keys, so the control is one tab stop however many tags it holds.',
      keyboard: [
        { keys: 'Typing', action: 'Filters suggestions.' },
        { keys: 'Enter / Comma', action: 'Commits the typed value as a tag.' },
        { keys: 'Backspace on an empty input', action: 'Selects the last token. A second press removes it — never the first.' },
        { keys: 'Arrow toward the tokens', action: 'Moves selection through the tokens, following text direction.' },
        { keys: 'Escape', action: 'Closes the suggestions.' },
      ],
      aria: [
        'The input carries role="combobox", aria-expanded and aria-autocomplete="list".',
        'Every remove button names its own tag: "Remove urgent", never a bare "Remove" repeated eight times.',
        'Adding and removing are announced with the new total, because the visible change is somewhere the user is not looking.',
        'A rejected value says why — duplicate, not allowed, or over the limit.',
      ],
      wcag: [
        '4.1.2 Name, Role, Value',
        '2.1.1 Keyboard — every token must be removable without a pointer.',
        '4.1.3 Status Messages — additions and removals are announced.',
        '3.3.1 Error Identification — a rejection states its reason.',
      ],
      screenReader:
        'Adding announces "urgent added. 3 total." Backspace announces "urgent selected. Press Backspace again to remove it," which is what makes the two-step removal discoverable rather than merely safe.',
      targetSize: 'Remove buttons are 24x24 CSS px minimum.',
    },
    content: [
      'The hint says how to commit: "Press Enter or comma to add".',
      'Where a maximum applies, show the count before it is reached, not only on rejection.',
      'Remove buttons name their tag, always.',
    ],
    dos: [
      'Make Backspace arm the last token, then remove on a second press.',
      'Announce every add and remove with the running total.',
      'Give the whole control the focus ring, so it reads as one field.',
      'Accept comma and Enter — both are what people expect.',
    ],
    donts: [
      'Never make each token a tab stop. Twelve labels would be twelve presses to get past.',
      'Never delete on the first Backspace.',
      'Never reject silently.',
      'Never label every remove button "Remove".',
    ],
    html: `<div class="sk-field">
  <label class="sk-field__label" for="labels">Labels</label>
  <p class="sk-field__hint" id="labels-hint">Press Enter or comma to add. Up to 8.</p>
  <div class="sk-tag-input">
    <!-- Tokens are inserted before the input by the controller. -->
    <input class="sk-tag-input__input" id="labels" type="text"
           data-sk-tag-input="labels-list"
           data-sk-tags="urgent,design"
           data-sk-options="urgent,design,backend,research,blocked"
           aria-describedby="labels-hint" autocomplete="off" />
  </div>
  <ul class="sk-tag-input__list" id="labels-list" role="listbox" aria-label="Label suggestions" hidden></ul>
</div>`,
    css: `.sk-tag-input {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--sk-space-4);
  min-block-size: var(--sk-control-size, var(--sk-control-height-md));
  padding: var(--sk-space-4) var(--sk-space-8);
  background-color: var(--sk-color-field-bg);
  border: var(--sk-border-width-hairline) solid var(--sk-color-field-border);
  border-radius: var(--sk-radius-md);
}
/* The ring goes on the whole control, so it reads as one field rather than a
   text box that happens to sit beside some chips. */
.sk-tag-input:focus-within {
  border-color: var(--sk-color-border-interactive);
  outline: var(--sk-focus-ring-width) solid var(--sk-color-focus-ring);
  outline-offset: var(--sk-focus-ring-offset);
}

.sk-tag-input__tokens { display: contents; }

.sk-tag-input__token {
  display: inline-flex;
  min-inline-size: 0;
  overflow-wrap: anywhere;
  align-items: center;
  gap: var(--sk-space-4);
  padding-block: var(--sk-space-2);
  padding-inline: var(--sk-space-8) var(--sk-space-4);
  background-color: var(--sk-color-surface-brand-subtle);
  color: var(--sk-color-text-brand);
  /* On dark the tint is a 950 step on a 900 surface, which has almost no edge
     of its own. The border is what makes it a discrete object. */
  border: var(--sk-border-width-hairline) solid var(--sk-color-border-brand);
  border-radius: var(--sk-radius-sm);
  font-size: var(--sk-font-size-body-sm);
}
.sk-tag-input__token[data-armed] {
  background-color: var(--sk-color-surface-selected);
  outline: var(--sk-focus-ring-width) solid var(--sk-color-focus-ring);
}

.sk-tag-input__remove {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  inline-size: 1.5rem;
  block-size: 1.5rem;
  padding: 0;
  background: none;
  border: none;
  border-radius: var(--sk-radius-sm);
  color: inherit;
  cursor: pointer;
}
.sk-tag-input__remove:hover { background-color: var(--sk-color-surface-hover); }
.sk-tag-input__remove svg { fill: currentColor; }

.sk-tag-input__input {
  flex: 1 1 6rem;
  min-inline-size: 0;
  padding: 0;
  background: none;
  border: none;
  color: var(--sk-color-text-primary);
  font: inherit;
}
.sk-tag-input__input:focus { outline: none; }

.sk-tag-input__list {
  margin: var(--sk-space-4) 0 0;
  padding: var(--sk-space-4);
  list-style: none;
  background-color: var(--sk-color-surface-overlay);
  border: var(--sk-border-width-hairline) solid var(--sk-color-border-default);
  border-radius: var(--sk-radius-md);
  box-shadow: var(--sk-elevation-2);
}
.sk-tag-input__option {
  padding: var(--sk-space-8);
  border-radius: var(--sk-radius-sm);
  cursor: pointer;
}
.sk-tag-input__option:hover { background-color: var(--sk-color-surface-hover); }
.sk-tag-input__option[aria-selected="true"] {
  background-color: var(--sk-color-surface-selected);
  border-inline-start: var(--sk-space-4) solid var(--sk-color-border-brand);
  padding-inline-start: var(--sk-space-4);
  font-weight: var(--sk-font-weight-medium);
}

.sk-tag-input--sm { min-block-size: var(--sk-control-height-sm); }
@media (pointer: coarse) {
  .sk-tag-input__input, .sk-tag-input__option, .sk-tag-input__remove { min-block-size: var(--sk-layout-touch-target); }
  .sk-tag-input__remove { min-inline-size: var(--sk-layout-touch-target); }
}

@media (forced-colors: active) {
  .sk-tag-input { border-color: CanvasText; }
  .sk-tag-input__token { border-color: CanvasText; }
  .sk-tag-input__token[data-armed] { outline: 2px solid Highlight; outline-offset: -2px; color: CanvasText; }
  .sk-tag-input__list { border-color: CanvasText; }
  .sk-tag-input__option[aria-selected="true"] { outline: 2px solid Highlight; outline-offset: -2px; color: CanvasText; }
}`,
    related: ['combobox', 'badge', 'checkbox', 'search-field'],
  },

  /* ------------------------------------------------------------------ *
   * Date picker
   * ------------------------------------------------------------------ */
  {
    id: 'date-picker',
    name: 'Date picker',
    category: 'form',
    status: 'stable',
    summary:
      'A text input paired with a calendar dialog. Typing and picking are both first-class; removing either one locks somebody out.',
    whenToUse: [
      'Any single calendar date: a due date, a start date, a birthday.',
      'Dates the user may want to see in context — "the Tuesday after the bank holiday" is a calendar question, not a typing one.',
    ],
    whenNotToUse: [
      'A date range — use the Date range picker, which shares one calendar between two inputs.',
      'A year alone, or a month alone. A calendar grid to pick "2026" is twelve times more work than a select.',
      'A moment in time with a timezone. That is a different problem and a naive date field will get it wrong.',
    ],
    anatomy: [
      { part: 'Input', required: true, description: 'Text, ISO format. The source of truth — the calendar writes into it.' },
      { part: 'Trigger', required: true, description: 'A button with aria-haspopup="dialog", opening the calendar.' },
      { part: 'Calendar dialog', required: true, description: 'role="dialog" with aria-modal, containing the grid.' },
      { part: 'Grid', required: true, description: 'role="grid", six rows always, so the panel never reflows between months.' },
      { part: 'Month navigation', required: true, description: 'Previous and next, with an aria-live month heading.' },
    ],
    variants: [
      { name: 'Default', className: 'sk-date-picker', description: 'Input plus calendar button.', use: 'Almost always.' },
      { name: 'Inline', className: 'sk-date-picker--inline', description: 'Calendar always visible, no dialog.', use: 'A booking screen where choosing the date is the whole task.' },
    ],
    sizes: [
      { name: 'Small', className: 'sk-date-picker--sm', height: 'control-height-sm', typeStyle: 'body-sm', description: 'Filter bars.' },
      { name: 'Medium', className: '', height: '2.75rem', typeStyle: 'body-md', description: 'Default.' },
    ],
    states: [
      { name: 'Closed', description: 'Input only; panel hidden and out of the tab order.', trigger: '[aria-expanded="false"]' },
      { name: 'Open', description: 'Dialog shown, focus trapped, focus on the selected or focused day.', trigger: '[aria-expanded="true"]' },
      { name: 'Invalid', description: 'The typed value did not parse. The field is marked, the value is left alone.', trigger: '[aria-invalid="true"]' },
      { name: 'Out of range', description: 'A day outside min/max is aria-disabled and announces why when activated.', trigger: '[aria-disabled="true"]' },
    ],
    props: [
      { name: 'value', type: 'string', description: 'ISO YYYY-MM-DD.' },
      { name: 'min', type: 'string', description: 'Earliest selectable date.' },
      { name: 'max', type: 'string', description: 'Latest selectable date.' },
      { name: 'weekStartsOn', type: '0 | 1', default: '1', description: 'Monday by default: ISO-8601, and most of the world.' },
      { name: 'isDisabled', type: '(date) => string | null', description: 'Block a date and give the reason, which is announced.' },
      { name: 'locale', type: 'string', description: 'BCP 47 tag for month and weekday names.' },
    ],
    tokensUsed: ['color-field-bg', 'color-field-border', 'color-surface-overlay', 'color-action-primary-bg', 'color-text-on-brand', 'color-border-brand', 'color-focus-ring'],
    darkMode:
      'The panel is surface-overlay, the highest step, so it reads as floating above the page — on dark that is *lighter* than the field beneath it, the opposite of the light-mode instinct to darken a popup. The selected day keeps action-primary-bg, which steps up the brand ramp on dark so its label flips to near-black and stays at 4.5:1.',
    accessibility: {
      role: 'ARIA Date Picker Dialog. The input is a plain text field; the panel is a modal dialog containing a grid.',
      keyboard: [
        { keys: 'Tab', action: 'Moves to the input, then the calendar button. The open calendar is one tab stop, not forty-two.' },
        { keys: 'Arrow keys', action: 'One day horizontally, one week vertically, following reading order — Left is the previous day in LTR and the next day in RTL.' },
        { keys: 'Page Up / Page Down', action: 'One month. With Shift, one year.' },
        { keys: 'Home / End', action: 'First or last day of the displayed week.' },
        { keys: 'Enter / Space', action: 'Selects the focused day and closes.' },
        { keys: 'Escape', action: 'Closes without selecting and returns focus to the trigger.' },
      ],
      aria: [
        'The grid is role="grid" with a roving tabindex: exactly one day is tabbable.',
        'Every day carries a full aria-label — "Friday, 21 August 2026" — because "21" alone is meaningless out of the grid.',
        'The month heading is aria-live="polite", so paging announces where you have arrived.',
        'aria-current="date" marks today. It is distinct from aria-selected, which marks the chosen date.',
        'Focus is trapped in the open dialog and returns to the trigger on close.',
        'A blocked day is aria-disabled and, when activated, announces the reason rather than doing nothing.',
      ],
      wcag: [
        '2.1.1 Keyboard — a calendar reachable only by pointer excludes every keyboard and switch user.',
        '2.1.2 No Keyboard Trap — Escape must always get out.',
        '2.4.3 Focus Order — focus enters the grid on open and returns to the trigger on close.',
        '4.1.2 Name, Role, Value',
        '1.3.5 Identify Input Purpose — the input takes autocomplete="bday" where it is a birthday.',
        '2.5.8 Target Size — day cells are 32x32.',
      ],
      screenReader:
        'Opening announces "Choose a date, dialog". Arrowing announces each full date. Paging announces the new month from the live heading. Selecting announces the value through the input, because the input is what actually changed.',
      targetSize: 'Day cells are 2rem square, past the 24x24 minimum with room for the focus ring.',
    },
    content: [
      'Show the expected format in the hint, not only in the placeholder: a placeholder disappears the moment someone starts typing, which is exactly when they need it.',
      'Use ISO YYYY-MM-DD as the stored and default typed format. It is unambiguous; 03/04/2026 is not.',
      'Name the bounds when they exist: "Any date from today", not a silently dead half of the calendar.',
    ],
    dos: [
      'Always ship the text input alongside the calendar.',
      'Give every day cell a full date label.',
      'Keep six rows always, so the panel does not resize between months.',
      'Announce why a blocked date is blocked.',
    ],
    donts: [
      'Never use <input type="date">. Its keyboard model, layout and format differ on every platform.',
      'Never make the calendar the only route to a value.',
      'Never make every day a tab stop.',
      'Never mark today with a fill — it becomes indistinguishable from the selected date.',
    ],
    html: `<div class="sk-field">
  <label class="sk-field__label" for="due">Due date</label>
  <p class="sk-field__hint" id="due-hint">Format YYYY-MM-DD. Any date from today.</p>
  <div class="sk-date-picker" data-sk-datepicker>
    <input class="sk-input" id="due" name="due" type="text"
           inputmode="numeric" placeholder="2026-08-21" min="2026-08-07"
           autocomplete="off" spellcheck="false" aria-describedby="due-hint" />
    <button type="button" class="sk-date-picker__trigger" data-sk-datepicker-trigger>
      <svg aria-hidden="true" focusable="false" width="16" height="16"><use href="#sk-icon-calendar" /></svg>
      <span class="sk-visually-hidden">Choose a date from the calendar</span>
    </button>
    <!-- The controller renders the grid into here and manages the dialog. -->
    <div class="sk-date-picker__panel" data-sk-datepicker-panel aria-label="Choose a date" hidden></div>
  </div>
</div>`,
    css: `.sk-date-picker { position: relative; display: flex; align-items: stretch; }
.sk-date-picker .sk-input { flex: 1 1 auto; min-inline-size: 0; }

.sk-date-picker__trigger {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  inline-size: 2.5rem;
  flex: 0 0 auto;
  background: none;
  border: var(--sk-border-width-hairline) solid var(--sk-color-field-border);
  border-start-start-radius: 0;
  border-end-start-radius: 0;
  border-start-end-radius: var(--sk-radius-md);
  border-end-end-radius: var(--sk-radius-md);
  border-inline-start: none;
  color: var(--sk-color-text-secondary);
  cursor: pointer;
}
.sk-date-picker__trigger:hover { background-color: var(--sk-color-surface-hover); color: var(--sk-color-text-primary); }
.sk-date-picker__trigger svg { fill: currentColor; }
.sk-date-picker__trigger:focus-visible {
  outline: var(--sk-focus-ring-width) solid var(--sk-color-focus-ring);
  outline-offset: var(--sk-focus-ring-offset);
}

/* The panel floats, so it is surface-overlay — the highest step, which on dark
   is LIGHTER than the field beneath it rather than darker. */
.sk-date-picker__panel {
  position: absolute;
  inset-block-start: calc(100% + var(--sk-space-4));
  inset-inline-start: 0;
  z-index: var(--sk-z-popover);
  padding: var(--sk-space-12);
  background-color: var(--sk-color-surface-overlay);
  border: var(--sk-border-width-hairline) solid var(--sk-color-border-default);
  border-radius: var(--sk-radius-lg);
  box-shadow: var(--sk-elevation-3);
}
.sk-date-picker__panel[hidden] { display: none !important; }

.sk-date-picker--sm { --sk-control-size: var(--sk-control-height-sm); }
.sk-date-picker--inline { display: block; }
.sk-date-picker--inline .sk-date-picker__panel {
  position: static;
  box-shadow: none;
}

@media (forced-colors: active) {
  .sk-date-picker__trigger { border-color: CanvasText; color: CanvasText; }
  .sk-date-picker__panel { border-color: CanvasText; }
}

.sk-calendar {
  display: flex;
  flex-direction: column;
  gap: var(--sk-space-8);
  inline-size: max-content;
}

.sk-calendar__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sk-space-8);
}
.sk-calendar__month {
  margin: 0;
  min-inline-size: 0;
  overflow-wrap: anywhere;
  text-align: center;
  font-size: var(--sk-font-size-label-md);
  font-weight: var(--sk-font-weight-semibold);
  color: var(--sk-color-text-primary);
}
.sk-calendar__nav {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  inline-size: 2rem;
  block-size: 2rem;
  background: none;
  border: none;
  border-radius: var(--sk-radius-sm);
  color: var(--sk-color-text-secondary);
  cursor: pointer;
}
.sk-calendar__nav:hover { background-color: var(--sk-color-surface-hover); color: var(--sk-color-text-primary); }
.sk-calendar__nav svg { fill: currentColor; }
.sk-calendar__nav:focus-visible {
  outline: var(--sk-focus-ring-width) solid var(--sk-color-focus-ring);
  outline-offset: var(--sk-focus-ring-offset);
}

.sk-calendar__grid { border-collapse: collapse; }
.sk-calendar__grid td { padding: 0; }
.sk-calendar__weekday {
  padding-block-end: var(--sk-space-4);
  font-size: var(--sk-font-size-body-xs);
  font-weight: var(--sk-font-weight-medium);
  color: var(--sk-color-text-tertiary);
}

.sk-calendar__day {
  display: flex;
  align-items: center;
  justify-content: center;
  /* 2rem is 32px: past the 24x24 floor of 2.5.8 with room for the ring. */
  inline-size: 2rem;
  block-size: 2rem;
  background: none;
  border: none;
  border-radius: var(--sk-radius-sm);
  color: var(--sk-color-text-primary);
  font-size: var(--sk-font-size-body-sm);
  font-variant-numeric: tabular-nums;
  cursor: pointer;
}
.sk-calendar__day:hover:not([aria-disabled="true"]) { background-color: var(--sk-color-surface-hover); }
.sk-calendar__day:focus-visible {
  outline: var(--sk-focus-ring-width) solid var(--sk-color-focus-ring);
  outline-offset: calc(var(--sk-focus-ring-offset) * -1);
}

/* Days from the adjacent month are shown so the grid is always six rows and
   never reflows, but they are quieter than the month being chosen. */
.sk-calendar__day[data-outside] { color: var(--sk-color-text-tertiary); }

.sk-calendar__day[aria-disabled="true"] { color: var(--sk-color-text-disabled); cursor: not-allowed; }

/* Today is marked by a ring, not a fill — a fill here is indistinguishable
   from selection, which is the mistake most calendars make. */
.sk-calendar__day[aria-current="date"] {
  box-shadow: inset 0 0 0 var(--sk-border-width-hairline) var(--sk-color-border-brand);
  font-weight: var(--sk-font-weight-semibold);
}

.sk-calendar [aria-selected="true"] > .sk-calendar__day {
  background-color: var(--sk-color-action-primary-bg);
  color: var(--sk-color-text-on-brand);
}
.sk-calendar [aria-selected="true"] > .sk-calendar__day:focus-visible {
  outline-color: var(--sk-color-focus-ring-inverse);
  outline-offset: -4px;
}
.sk-calendar__day[data-in-range] {
  background-color: var(--sk-color-surface-selected);
  border-block: 1px solid var(--sk-color-border-brand);
  border-radius: 0;
}
@media (pointer: coarse) {
  .sk-date-picker__trigger, .sk-calendar__nav {
    min-inline-size: var(--sk-layout-touch-target);
    min-block-size: var(--sk-layout-touch-target);
  }
}

@media (forced-colors: active) {
  .sk-calendar__nav { color: CanvasText; }
  .sk-calendar [aria-selected="true"] > .sk-calendar__day { border: 2px solid Highlight; text-decoration: underline; }
  .sk-calendar [aria-selected="true"] > .sk-calendar__day:focus-visible { outline-color: CanvasText; }
  .sk-calendar__day[data-in-range] { border-block-color: Highlight; }
  .sk-calendar__day[aria-current="date"]:not(:focus-visible) { outline: 1px solid CanvasText; outline-offset: -1px; }
  .sk-calendar__day[aria-disabled="true"] { color: GrayText; }
  .sk-calendar__day[data-outside] { color: GrayText; }
}`,
    related: ['date-range-picker', 'text-field', 'form-field', 'popover'],
  },

  /* ------------------------------------------------------------------ *
   * Date range picker
   * ------------------------------------------------------------------ */
  {
    id: 'date-range-picker',
    name: 'Date range picker',
    category: 'form',
    status: 'stable',
    summary:
      'Two date inputs sharing one calendar. Picking a start then an end, with the span between them shown.',
    whenToUse: [
      'Report and dashboard filters — "1 to 31 August".',
      'Bookings, leave requests, campaign windows.',
      'Anywhere a preset like "Last 7 days" needs an "or choose your own" escape hatch.',
    ],
    whenNotToUse: [
      'A single date — use the Date picker.',
      'Where presets alone are enough. A segmented control reading 24h / 7d / 30d is less work than a calendar, and most dashboard users never leave the presets.',
      'Open-ended ranges where one end is usually "now". Two fields imply both are required.',
    ],
    anatomy: [
      { part: 'Start input', required: true, description: 'Its own labelled field.' },
      { part: 'End input', required: true, description: 'Its own labelled field — never one combined box.' },
      { part: 'Calendar', required: true, description: 'One grid serving both, highlighting the span between.' },
      { part: 'Presets', required: false, description: 'Common ranges as buttons beside the calendar.' },
    ],
    variants: [
      { name: 'Default', className: 'sk-date-range', description: 'Two inputs and one calendar.', use: 'Default.' },
      { name: 'With presets', className: 'sk-date-range--presets', description: 'A preset list beside the grid.', use: 'Dashboards, where a preset answers most of the time.' },
    ],
    sizes: [
      { name: 'Small', className: 'sk-date-range--sm', height: 'control-height-sm', typeStyle: 'body-sm', description: 'Filter bars.' },
      { name: 'Medium', className: '', height: '2.75rem', typeStyle: 'body-md', description: 'Default.' },
    ],
    states: [
      { name: 'Empty', description: 'Neither end chosen; the next click sets the start.', trigger: 'default' },
      { name: 'Awaiting end', description: 'Start chosen. The calendar announces that an end is expected.', trigger: '[data-awaiting="end"]' },
      { name: 'Complete', description: 'Both ends set; the span is tinted.', trigger: '[data-complete]' },
      { name: 'Inverted', description: 'A date before the start restarts the range rather than producing a negative one.', trigger: 'handled by the controller' },
    ],
    props: [
      { name: 'start', type: 'string', description: 'ISO date.' },
      { name: 'end', type: 'string', description: 'ISO date.' },
      { name: 'min', type: 'string', description: 'Earliest selectable.' },
      { name: 'max', type: 'string', description: 'Latest selectable.' },
      { name: 'presets', type: 'Array<{label, start, end}>', description: 'Common ranges.' },
    ],
    tokensUsed: ['color-surface-selected', 'color-border-brand', 'color-action-primary-bg', 'color-text-on-brand', 'color-surface-overlay', 'color-focus-ring'],
    darkMode:
      'Dates in the range have a selected background and borders above and below. A selected endpoint uses a solid fill with an inset ring matching its high-contrast numeral.',
    accessibility: {
      role: 'Two text inputs and one grid. The grid is not a second set of controls; it writes into the inputs.',
      keyboard: [
        { keys: 'Tab', action: 'Start input, end input, then the calendar as one stop.' },
        { keys: 'Arrow keys', action: 'Move within the grid exactly as in the single date picker.' },
        { keys: 'Enter / Space', action: 'Sets the start, then the end.' },
        { keys: 'Escape', action: 'Closes without changing either input.' },
      ],
      aria: [
        'Two separately labelled inputs. One combined "12 Aug – 21 Aug" text box is announced as a single value and cannot be half-edited.',
        'Selecting the start announces that an end is now expected — the state change is otherwise only visible in the tint.',
        'Completing the range announces both ends together.',
        'Days between the ends are marked so the span is not conveyed by colour alone.',
      ],
      wcag: [
        '2.1.1 Keyboard',
        '4.1.3 Status Messages — the half-finished state must be announced or it is invisible.',
        '1.4.1 Use of Colour — the span carries a data attribute and the ends are aria-selected, not just tinted.',
        '3.3.2 Labels or Instructions — both ends are labelled.',
      ],
      screenReader:
        'Choosing the start announces "Start 2026-08-12 selected. Now choose an end date." Choosing the end announces the whole range. Picking a date before the start announces a new start rather than silently swapping the ends.',
      targetSize: 'Day cells are 2rem square.',
    },
    content: [
      'Label the ends "Start" and "End", or "From" and "To" — never "Date 1" and "Date 2".',
      'Where presets exist, name the window rather than the mechanism: "Last 7 days", not "-7d".',
      'State inclusivity if it matters: "1 to 31 August" should say whether the 31st is included.',
    ],
    dos: [
      'Use two inputs.',
      'Announce the half-finished state.',
      'Restart the range when a date before the start is picked.',
      'Offer presets where most users want one.',
    ],
    donts: [
      'Never use one combined text box.',
      'Never allow an end before the start to become a negative range.',
      'Never convey the span by tint alone.',
      'Never open two calendars side by side on a small screen — one grid, paged.',
    ],
    html: `<fieldset class="sk-fieldset">
  <legend class="sk-fieldset__legend">Reporting period</legend>
  <div class="sk-date-range" data-sk-daterange>
    <div class="sk-field-row">
      <div class="sk-field">
        <label class="sk-field__label" for="range-start">From</label>
        <input class="sk-input sk-field__control" id="range-start" type="text" inputmode="numeric"
               value="2026-08-01" autocomplete="off" spellcheck="false" />
      </div>
      <div class="sk-field">
        <label class="sk-field__label" for="range-end">To</label>
        <input class="sk-input sk-field__control" id="range-end" type="text" inputmode="numeric"
               value="2026-08-31" autocomplete="off" spellcheck="false" />
      </div>
    </div>
    <div class="sk-date-range__calendar" data-sk-calendar></div>
  </div>
</fieldset>`,
    css: `.sk-date-range--sm { --sk-control-size: var(--sk-control-height-sm); }
.sk-date-range { display: flex; flex-direction: column; gap: var(--sk-space-16); }
.sk-date-range__calendar {
  padding: var(--sk-space-12);
  background-color: var(--sk-color-surface-base);
  border: var(--sk-border-width-hairline) solid var(--sk-color-border-subtle);
  border-radius: var(--sk-radius-lg);
  /* Seven equal columns must also fit a narrow form or a split pane. */
  inline-size: calc(7 * 2rem + 2 * var(--sk-space-12) + 2 * var(--sk-border-width-hairline));
  max-inline-size: 100%;
}
.sk-date-range__calendar .sk-calendar__grid { table-layout: fixed; inline-size: 100%; }
.sk-date-range__calendar .sk-calendar__day {
  inline-size: 100%;
  min-inline-size: 1.5rem;
  padding: 0;
}

/* Presets sit beside the grid on a wide container and above it on a narrow
   one, by wrapping rather than by a breakpoint. */
.sk-date-range--presets .sk-date-range__body { display: flex; flex-wrap: wrap; gap: var(--sk-space-16); }
.sk-date-range__presets {
  display: flex;
  flex-direction: column;
  gap: var(--sk-space-4);
  flex: 1 1 10rem;
  min-inline-size: 0;
}

@media (forced-colors: active) {
  .sk-date-range__calendar { border-color: CanvasText; }
}`,
    related: ['date-picker', 'button-group', 'popover'],
  },
];
