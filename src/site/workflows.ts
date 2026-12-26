import { getComponent } from '../data/components/index.js';
import { Page, escapeHtml } from './shell.js';

export function workflowLabPage(): Page {
  const page = new Page({ file: 'workflows.html', title: 'Product workflows', eyebrow: 'Examples',
    lead: 'Exercise editing, recovery and review with sample data. No external service receives your input. The simulated export and notification read state stay in this tab when storage is available. Reload to reset the other examples.' });
  const sequence = [
    'open-documents', 'save-bar', 'revision-history', 'comment-thread', 'ai-review', 'audit-log',
    'notification-center', 'background-jobs', 'user-picker', 'time-picker', 'date-time-picker',
    'password-field', 'one-time-code', 'sensitive-value', 'copyable-value', 'contextual-help',
    'file-preview', 'rich-text-editor', 'reorder-list', 'command-history', 'shortcuts', 'split-pane',
    'chart', 'overflow-actions', 'print-report',
  ];
  for (const id of sequence) {
    const spec = getComponent(id)!;
    const example = ['background-jobs', 'notification-center'].includes(id)
      ? spec.html.replace('data-sk-product-tool=', 'data-demo-export="sekura.workflows.export.v1" data-sk-product-tool=')
      : spec.html;
    page.section(spec.name, `<p class="docs-para">${escapeHtml(spec.summary)}</p>
      ${example}
      <a class="sk-link" href="component-${id}.html">Implementation and keyboard guidance for ${escapeHtml(spec.name.toLowerCase())}</a>`,
      id === 'background-jobs' ? 'jobs' : 'workflow-' + id);
  }
  return page;
}
