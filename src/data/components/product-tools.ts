import type { ComponentCategory, ComponentSpec } from './types.js';

const action = (id: string, label: string, primary = false, extra = '') =>
  `<button class="sk-button sk-button--${primary ? 'primary' : 'secondary'}" type="button" data-action="${id}"${extra}>${label}</button>`;
const status = '<p role="status" data-feedback></p>';
const actions = (...buttons: string[]) => `<div class="sk-cluster sk-cluster--gap-8">${buttons.join('')}</div>`;
const field = (id: string, label: string, input: string) =>
  `<div class="sk-field"><label class="sk-field__label" for="${id}">${label}</label>${input}</div>`;
const input = (id: string, label: string, attrs: string) =>
  field(id, label, `<input class="sk-input" id="${id}" name="${id}" ${attrs}>`);
const option = (id: string, label: string, choices: string[]) => field(id, label,
  `<select class="sk-select" id="${id}">${choices.map(c => `<option>${c}</option>`).join('')}</select>`);
const editor = (id: string, label: string, text = '') => field(id, label,
  `<textarea class="sk-textarea" id="${id}" rows="3" maxlength="2000">${text}</textarea>`);

interface Tool {
  id: string;
  name: string;
  category: ComponentCategory;
  purpose: string;
  rule: string;
  avoid: string;
  html: string;
  related: string[];
  keys?: string;
  css?: string;
  native?: boolean;
  simulation?: boolean;
}

function define(t: Tool): ComponentSpec {
  const selector = '.sk-' + t.id;
  const marker = t.native ? '' : ` data-sk-product-tool="${t.id}"`;
  const css = `${selector} {
  display: grid;
  gap: var(--sk-space-12);
  grid-template-columns: minmax(0, 1fr);
  min-inline-size: 0;
  overflow-wrap: anywhere;
  color: var(--sk-color-text-primary);
  background: var(--sk-color-surface-base);
}
${selector} :where(p, figure, pre) { margin: 0; }
${selector} :where(input, select, textarea, progress, meter, img) { min-inline-size: 0; max-inline-size: 100%; }
${selector} :where([data-feedback]:empty) { position: absolute; }
${selector} :where([data-feedback]:not(:empty)) { font-size: var(--sk-font-size-body-sm); }
${selector} :where([data-panel]) { padding: var(--sk-space-12); border: var(--sk-border-width-hairline) solid var(--sk-color-border-default); border-radius: var(--sk-radius-md); }
${selector} :where([data-panel], li) { min-inline-size: 0; }
${selector} ol { margin: 0; padding-inline-start: var(--sk-space-32); }
${selector} ol[data-panel] { padding-inline-start: var(--sk-space-40); }
${selector} li + li { margin-block-start: var(--sk-space-8); }
${selector} summary { cursor: pointer; min-block-size: var(--sk-control-height-sm); }
${selector} button[aria-pressed="true"] { border-color: var(--sk-color-border-brand); background-color: var(--sk-color-surface-selected); text-decoration: underline; }
${selector} :where([data-proposal], [data-recovery], [data-confirm]):not([hidden]) {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--sk-space-12);
}
${t.css ?? ''}
@media (forced-colors: active) {
  ${selector} { background-color: Canvas; color: CanvasText; }
  ${selector} [data-panel] { border-color: CanvasText; }
}`;
  return {
    id: t.id, name: t.name, category: t.category, status: 'stable', summary: t.purpose,
    whenToUse: [t.purpose], whenNotToUse: [t.avoid],
    anatomy: [
      { part: selector, required: true, description: t.purpose },
      ...(t.native ? [] : [{ part: '[data-feedback]', required: true, description: 'Polite, persistent outcome within the current instance.' }]),
    ],
    variants: [], sizes: [],
    states: t.native ? [{ name: 'Default', trigger: selector, description: t.rule }] : [
      { name: 'Ready', trigger: '[data-feedback]:empty', description: t.rule },
      { name: 'Outcome', trigger: '[data-feedback]:not(:empty)', description: 'Keep the outcome visible until the next interaction.' },
    ],
    props: t.native ? [] : [{ name: 'data-sk-product-tool', type: JSON.stringify(t.id), required: true, description: 'Enhance once. Keep the child action names and generate unique IDs for repeated instances.' }],
    tokensUsed: [...new Set([...css.matchAll(/var\(--sk-([\w-]+)/g)].map(m => m[1]!))],
    darkMode: 'Pair primary text with the local base surface. Use explicit borders on nested sections and keep the system focus ring visible against the charcoal canvas.',
    accessibility: {
      role: 'Named group with native controls and document semantics.', keyboard: [
        { keys: 'Tab / Shift+Tab', action: 'Move through the visible controls in reading order.' },
        { keys: 'Enter / Space', action: t.keys ?? 'Activate the focused button or disclosure.' },
      ],
      aria: [t.native ? 'Maintain visible names and native associations.' : 'Keep role="status" mounted before changing its text.'],
      screenReader: t.rule, wcag: ['1.3.1 Info and Relationships', '1.4.3 Contrast', '2.1.1 Keyboard', '2.4.7 Focus Visible', '4.1.2 Name, Role, Value'],
      targetSize: 'Use the density-aware controls and retain touch target expansion on coarse pointers.',
    },
    content: [t.rule], dos: [t.rule], donts: [t.avoid], related: t.related,
    html: `<div class="sk-${t.id}" role="group" aria-label="${t.name}"${marker}${t.simulation ? ' data-sk-demo' : ''}>
  ${t.simulation ? '<p class="sk-field__hint">Local simulation. Changes stay in this example.</p>' : ''}
  ${t.html}
  ${t.native ? '' : status}
</div>`, css,
  };
}

const tools: Tool[] = [
  {
    id: 'password-field', name: 'Password field', category: 'form', native: true,
    purpose: 'Enter an existing password and check it with a reveal toggle.',
    rule: 'Use the current-password autocomplete token on sign-in and new-password for a replacement.',
    avoid: 'Never save credentials to browser storage or block paste.',
    html: field('login-secret', 'Password', `<div class="sk-input-group"><input class="sk-input" type="password" id="login-secret" name="password" required autocomplete="current-password"><button class="sk-input-group__action" data-sk-password-toggle type="button" aria-controls="login-secret" aria-pressed="false">Show password</button></div>`),
    related: ['text-field', 'one-time-code'],
  },
  {
    id: 'one-time-code', name: 'One-time code', category: 'form', native: true,
    purpose: 'Enter or paste a verification code, including leading zeroes.',
    rule: 'Keep one input, name the delivery channel and explain expiry and resend.',
    avoid: 'Avoid six separate focus stops and automatic submission.',
    html: input('otp', 'Verification code (6 digits)', 'type="text" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required autocomplete="one-time-code"'),
    related: ['password-field', 'text-field'],
  },
  {
    id: 'time-picker', name: 'Time picker', category: 'form', native: true,
    purpose: 'Choose a recurring wall-clock time in a known time zone.', rule: 'Name the time zone in the label. Store the local time separately from the zone.',
    avoid: 'For a unique instant, collect a date and time zone together.',
    html: input('start-time', 'Daily start (Europe/Stockholm)', 'type="time" required value="09:00"'), related: ['date-time-picker'],
  },
  {
    id: 'date-time-picker', name: 'Date and time picker', category: 'form',
    purpose: 'Schedule a precise instant across time zones.', rule: 'Reject skipped times. Ask which occurrence to use when the clock repeats.',
    avoid: 'Avoid inferring a server time zone from the browser offset.',
    html: input('scheduled', 'Local date and time', 'type="datetime-local" value="2026-10-25T02:30" required') +
      option('scheduled-zone', 'Time zone', ['Europe/Stockholm', 'America/New_York', 'Asia/Kolkata', 'UTC']) +
      '<div class="sk-field" data-occurrence hidden><label class="sk-field__label" for="occurrence">Which occurrence?</label><select class="sk-select" id="occurrence" disabled></select></div><input type="hidden" name="instant">',
    related: ['date-picker', 'time-picker'],
  },
  {
    id: 'user-picker', name: 'User picker', category: 'form', native: true,
    purpose: 'Assign a person by name while submitting a stable identity.',
    rule: 'Disambiguate shared names with team information. Persist the ID from sk:combobox:select and clear it on edits.',
    avoid: 'Never infer identity or access from a display label.',
    html: field('assignee', 'Assignee', `<div class="sk-combobox">
      <input class="sk-input" id="assignee" type="text" role="combobox" data-sk-display-label aria-expanded="false" aria-controls="assignees" aria-autocomplete="list" autocomplete="off">
      <ul class="sk-combobox__list" id="assignees" role="listbox" aria-label="People" hidden>
      ${['Design', 'Engineering'].map((team, i) => `<li class="sk-combobox__option" role="option" data-value="person-${i}" data-label="Sam Lee (${team})" aria-selected="false"><span class="sk-combobox__option-label">Sam Lee</span><span class="sk-combobox__option-meta">${team}</span></li>`).join('')}
      </ul><input type="hidden" name="assigneeId" data-sk-user-id></div>`), related: ['combobox', 'avatar'], keys: 'Use arrows to browse people, Enter to commit and Escape to close.',
  },
  {
    id: 'copyable-value', name: 'Copyable value', category: 'action',
    purpose: 'Transfer a reference without retyping it.', rule: 'Keep the source selectable when clipboard permission is unavailable.',
    avoid: 'Use a sensitive value for private data.',
    html: actions('<code data-copy-source>project-398-4412</code>', action('copy', 'Copy ID')), related: ['code-block', 'sensitive-value'],
  },
  {
    id: 'sensitive-value', name: 'Sensitive value', category: 'data-display',
    purpose: 'Check a private value temporarily.', rule: 'Authorize disclosure first. Mask again on blur or timeout and offer an explicit copy action.',
    avoid: 'Masking provides visual privacy only. Never embed actual credentials in HTML, events, analytics or browser storage.',
    html: input('private-reference', 'Example private reference', 'type="password" autocomplete="off" readonly value="demo-83921"') +
      actions(action('reveal', 'Show reference', false, ' aria-pressed="false" aria-controls="private-reference"'), action('copy', 'Copy reference', false, ' disabled')),
    related: ['copyable-value', 'password-field'],
  },
  {
    id: 'contextual-help', name: 'Contextual help', category: 'feedback', native: true,
    purpose: 'Explain a decision in the place where it is made.', rule: 'Keep essential instructions visible above the control.',
    avoid: 'Avoid hover-only help and instructions hidden in placeholders.',
    html: '<details data-panel><summary>Who can see this project?</summary><p>Only invited people can see a private project. You can change access in Settings.</p></details>',
    related: ['disclosure', 'tooltip'],
  },
  {
    id: 'overflow-actions', name: 'Responsive actions', category: 'action',
    purpose: 'Keep the main action visible while secondary commands move behind a disclosure.',
    rule: 'Keep the same command order and preserve keyboard focus when the area resizes.',
    avoid: 'Keep destructive commands separate from the primary action.',
    html: actions('<a class="sk-button sk-button--primary" href="workflows.html#report">View report</a>', '<details><summary>More actions</summary>' + actions(action('print', 'Print'), action('copy', 'Copy report link')) + '</details>') + '<span data-copy-source hidden>workflows.html#report</span>',
    related: ['button', 'menu'],
  },
  {
    id: 'notification-center', name: 'Notification center', category: 'feedback',
    purpose: 'Revisit an outcome after its toast disappears.', rule: 'Show unread state in text and keep read notifications available.',
    avoid: 'Avoid recurring live announcements when opening the list.',
    html: `<ol data-panel><li data-unread><strong>Unread</strong> <span data-export-status>Project exports are enabled.</span> <a class="sk-link" href="workflows.html#jobs">View jobs</a></li><li data-unread><strong>Unread</strong> Sam requested a review.</li></ol>${actions(action('read', 'Mark all read'), action('unread', 'Show unread only', false, ' aria-pressed="false"'))}`,
    related: ['toast', 'background-jobs'],
  },
  {
    id: 'background-jobs', name: 'Background jobs', category: 'feedback', simulation: true,
    purpose: 'Track an export, cancel it, retry failure and retrieve the result.',
    rule: 'Show the job identity and latest outcome after navigation. Keep downloads available for their advertised lifetime.',
    avoid: 'Never claim completion on request acceptance.',
    html: '<strong>Project export</strong><progress max="100" value="0" aria-label="Project export"></progress><label><input type="checkbox" data-fail> Simulate an interrupted export</label>' +
      actions(action('run', 'Start export', true), action('stop', 'Cancel export', false, ' disabled'), '<a class="sk-link" data-download download="projects.csv" hidden>Download CSV</a>'),
    related: ['notification-center', 'progress'],
  },
  {
    id: 'save-bar', name: 'Persistent save bar', category: 'feedback', simulation: true,
    purpose: 'Save or discard a draft and recover from a broken connection or expired session.',
    rule: 'Distinguish a local draft from a confirmed write. Preserve edits during reauthentication and require explicit conflict resolution.',
    avoid: 'Never overwrite a newer revision or replay an uncertain write automatically.',
    html: option('connection', 'Simulated service state', ['Connected', 'Offline', 'Session expired', 'Newer revision', 'Service unavailable']) +
      editor('draft', 'Project description', 'Review the launch plan.') +
      `<div data-panel hidden data-recovery><p></p>${actions(action('resume', 'Reconnect'), action('latest', 'Load latest', false, ' hidden'))}</div>` +
      `<div data-save-bar data-panel>${actions(action('save', 'Save changes', true, ' disabled'), action('discard', 'Discard', false, ' disabled'))}</div>`,
    css: '.sk-save-bar [data-save-bar] { position: sticky; inset-block-end: 0; background-color: var(--sk-color-surface-raised); }',
    related: ['save-state', 'inline-message'],
  },
  {
    id: 'file-preview', name: 'File preview', category: 'data-display',
    purpose: 'Check a chosen image or text attachment before submitting it.',
    rule: 'Show file size and name. Offer the original download for unsupported types.',
    avoid: 'Never inject file contents as markup or embed active documents.',
    html: input('preview-file', 'Choose a local file', 'type="file"') + '<div data-preview></div><a class="sk-link" data-download hidden>Download original</a>',
    css: '.sk-file-preview pre { white-space: pre-wrap; max-block-size: 16rem; overflow: auto; }',
    related: ['file-upload'],
  },
  {
    id: 'open-documents', name: 'Open documents', category: 'navigation',
    purpose: 'Switch between open drafts and close documents independently of page navigation.',
    rule: 'Name each close action, warn about unsaved edits and return focus to a surviving document.',
    avoid: 'Do not mix recent history with currently open records.',
    html: actions(action('new', 'New document'), action('close', 'Close document')) +
      '<div data-documents class="sk-cluster sk-cluster--gap-8"></div>' + editor('document-body', 'Notes') +
      `<div data-panel hidden data-confirm><p>Discard unsaved notes and close this document?</p>${actions(action('keep', 'Keep editing'), action('remove', 'Discard and close'))}</div>`,
    css: '.sk-open-documents [data-confirm] { border-inline-start: var(--sk-space-4) solid var(--sk-color-status-warning-border); }',
    related: ['document-canvas', 'side-nav'],
  },
  {
    id: 'chart', name: 'Chart with data table', category: 'data-display', native: true,
    purpose: 'Compare counts across named categories with exact values available.',
    rule: 'Provide units, a plain-language takeaway and the same values in a table.',
    avoid: 'Do not require hover, hue discrimination or visual estimation.',
    html: '<figure><figcaption>Completed tasks per team. Design completed twice as many as Research.</figcaption><div aria-hidden="true" data-bars><span>Design</span><meter max="24" value="24"></meter><span>24</span><span>Research</span><meter max="24" value="12"></meter><span>12</span></div></figure><details><summary>View data table</summary><div class="sk-table" role="region" aria-label="Task counts" tabindex="0"><table><caption>Completed tasks</caption><thead><tr><th scope="col">Team</th><th scope="col">Tasks</th></tr></thead><tbody><tr><th scope="row">Design</th><td>24</td></tr><tr><th scope="row">Research</th><td>12</td></tr></tbody></table></div></details>',
    css: `.sk-chart [data-bars] {
  display: grid;
  grid-template-columns: fit-content(40%) minmax(0, 1fr) max-content;
  align-items: center;
  gap: var(--sk-space-8);
  max-inline-size: 32rem;
  margin-block-start: var(--sk-space-12);
  font-variant-numeric: tabular-nums;
}
.sk-chart meter { inline-size: 100%; }`, related: ['table', 'meter', 'stat-tile'],
  },
  {
    id: 'audit-log', name: 'Audit log', category: 'data-display',
    purpose: 'Investigate who changed a record and when.', rule: 'Show time zone, actor, action, entity, outcome and a traceable reference.',
    avoid: 'Keep access tokens and private attributes out of audit details.',
    html: option('audit-filter', 'Outcome', ['All', 'Succeeded', 'Denied']) + `<ol data-panel>
      <li data-outcome="Denied"><time datetime="2026-07-14T16:20:00Z">14 July 2026, 16:20 UTC</time> Sam attempted to publish Atlas. Denied. <details><summary>Event 143</summary>Editor permission required.</details></li>
      <li data-outcome="Succeeded"><time datetime="2026-07-14T16:10:00Z">14 July 2026, 16:10 UTC</time> Kim edited Atlas. Succeeded. <details><summary>Event 142</summary>Review date changed from 15 to 16 July.</details></li></ol>`,
    related: ['activity-list', 'timeline'],
  },
  {
    id: 'comment-thread', name: 'Comment thread', category: 'data-display',
    purpose: 'Reply to a discussion and resolve or reopen the thread.',
    rule: 'Keep authorship, time and the resolved state visible alongside the conversation.',
    avoid: 'Avoid removing discussion history on resolution.',
    html: '<ol data-panel><li><strong>Kim</strong> <time datetime="2026-07-14">14 July 2026</time><p>Can we confirm the review date?</p></li></ol>' +
      editor('reply', 'Reply') + actions(action('post', 'Post reply', true), action('resolve', 'Resolve thread')),
    related: ['textarea', 'activity-list'],
  },
  {
    id: 'revision-history', name: 'Revision history', category: 'data-display',
    purpose: 'Compare two versions before restoring a prior revision.',
    rule: 'Restore by creating another revision and preserve the intervening versions.',
    avoid: 'Avoid silent destructive replacement.',
    html: '<p>Current version</p><p data-current data-panel>Review on 16 July.</p>' +
      option('version', 'Compare with', ['14 July · Kim', '13 July · Sam']) +
      '<p data-previous data-panel></p>' + actions(action('restore', 'Restore as new revision')),
    related: ['audit-log', 'document-canvas'],
  },
  {
    id: 'shortcuts', name: 'Keyboard shortcuts', category: 'navigation',
    purpose: 'Discover shortcuts alongside their equivalent visible controls.',
    rule: 'Scope shortcuts to the current region and suspend them during text editing.',
    avoid: 'Avoid intercepting browser or assistive technology shortcuts.',
    html: '<details data-panel><summary>Available shortcuts</summary><p><kbd class="sk-kbd">Alt</kbd> + <kbd class="sk-kbd">J</kbd> moves to the next item while this list has focus.</p></details>' + actions(action('next', 'Next item', false, ' aria-keyshortcuts="Alt+J"'), action('shortcuts', 'Enable shortcut', false, ' aria-pressed="true"')) + '<ol><li tabindex="-1">Design</li><li tabindex="-1">Research</li></ol>',
    related: ['kbd', 'command-palette'],
  },
  {
    id: 'command-history', name: 'Recent commands', category: 'navigation',
    purpose: 'Return to recently used actions without searching again.',
    rule: 'Keep the most recent action first. Allow history to be cleared.',
    avoid: 'Never replay a destructive command without fresh confirmation.',
    html: actions(action('sort-name', 'Sort by name'), action('sort-count', 'Sort by count')) +
      '<ol data-records><li data-count="12">Research · 12</li><li data-count="24">Design · 24</li></ol><strong>Recent commands</strong><ol data-recent></ol>' + action('clear', 'Clear history'),
    related: ['command-palette', 'menu'],
  },
  {
    id: 'reorder-list', name: 'Reorderable list', category: 'action',
    purpose: 'Prioritize work with drag and drop, touch or keyboard controls.',
    rule: 'Offer explicit move actions, keep focus on the moved item and announce the new position.',
    avoid: 'Avoid drag-only ordering.',
    html: `<ol>${['Review', 'Publish', 'Announce'].map(label => `<li draggable="true" data-panel><span>${label}</span>${actions(action('up', 'Move up', false, ` aria-label="Move up · ${label}"`), action('down', 'Move down', false, ` aria-label="Move down · ${label}"`))}</li>`).join('')}</ol>`,
    related: ['button', 'table'],
  },
  {
    id: 'split-pane', name: 'Split pane', category: 'layout',
    purpose: 'Read an item beside its details and adjust their relative space.',
    rule: 'Stack related content in source order when either region becomes too small.',
    avoid: 'Do not apply this control to application navigation.',
    html: field('content-share', 'Content share', '<input type="range" id="content-share" min="35" max="65" value="55">') + '<div data-panes><div data-panel><strong>Atlas</strong><p>Review the launch plan with the design team.</p></div><aside aria-label="Atlas details" data-panel>Due 16 July<br>Owner Kim</aside></div>',
    css: `.sk-split-pane { container-type: inline-size; }
.sk-split-pane [data-panes] { display: grid; gap: var(--sk-space-12); }
@container (min-width: 36rem) {
  .sk-split-pane [data-panes] { grid-template-columns: var(--sk-content-share, 55%) minmax(0, 1fr); }
}
@container (max-width: 35.999rem) { .sk-split-pane .sk-field { display: none; } }`,
    related: ['record-inspector', 'sidebar-layout'],
  },
  {
    id: 'rich-text-editor', name: 'Rich text editor', category: 'form',
    purpose: 'Format short notes with an accessible text source and preview.',
    rule: 'Preserve the selection and provide keyboard controls. Support a plain text path and render only allowed formatting.',
    avoid: 'Avoid injecting pasted HTML or treating a preview as sanitized content for another renderer.',
    html: actions(action('bold', 'Bold'), action('italic', 'Italic')) + editor('note-source', 'Note (Markdown)', 'Review **Atlas** today.') + '<strong>Preview</strong><div data-panel data-preview></div>',
    css: '.sk-rich-text-editor [data-preview] { white-space: pre-wrap; }',
    related: ['textarea', 'toolbar'],
  },
  {
    id: 'print-report', name: 'Printable report', category: 'data-display',
    purpose: 'Share a readable report with context, units and a print action.',
    rule: 'Include reporting period, filters and generation time. Expand essential details and omit chrome when printing.',
    avoid: 'Avoid clipped scroll regions and color-only distinctions.',
    html: '<article id="report" data-panel><h3>Atlas delivery report</h3><p>All teams · July 2026</p><p>36 tasks completed. 4 awaiting review.</p><p>Generated 1 August 2026, 08:00 UTC</p></article>' + actions(action('print', 'Print report')),
    css: `@media print {
  .sk-print-report .sk-cluster { display: none; }
  .sk-print-report { color: CanvasText; background: Canvas; break-inside: avoid; }
}`,
    related: ['chart', 'description-list'],
  },
  {
    id: 'ai-review', name: 'AI draft review', category: 'feedback', simulation: true,
    purpose: 'Review a generated change, inspect its sources, edit it and approve or reject it.',
    rule: 'Label generated content, separate proposal from execution and keep a visible activity trail with undo.',
    avoid: 'Never authorize a write based on generated text or silently accept incomplete output.',
    html: '<strong>Published summary</strong><p data-current data-panel>Atlas review is scheduled.</p><details id="source-note"><summary>Source 1 · Meeting notes</summary>Kim confirmed the Atlas review for 16 July.</details><label><input type="checkbox" data-fail> Simulate an interrupted response</label>' +
      actions(action('generate', 'Draft with AI'), action('stop', 'Stop', false, ' disabled')) +
      `<div data-proposal hidden><p>AI draft · Check against <a class="sk-link" href="#source-note">source 1</a></p>${editor('proposal', 'Proposed summary')}${actions(action('approve', 'Approve and apply', true), action('reject', 'Reject'))}</div>
      ${action('undo', 'Undo approval', false, ' hidden')}<strong>Agent activity</strong><ol data-activity></ol>`,
    css: `.sk-ai-review [data-proposal] { border-inline-start: var(--sk-space-4) solid var(--sk-color-ai-border); padding: var(--sk-space-12); }
.sk-ai-review [data-proposal] > p { background: var(--sk-color-ai-surface); color: var(--sk-color-ai-text); padding: var(--sk-space-8); }`,
    related: ['revision-history', 'audit-log', 'progress'],
  },
];

export const productComponents = tools.map(define);
export const enhancedProductIds = tools.filter(t => !t.native).map(t => t.id);
export const productActions = Object.fromEntries(tools.map(t => [t.id,
  [...new Set([...t.html.matchAll(/data-action="([^"]+)"/g)].map(m => m[1]!))],
]));
