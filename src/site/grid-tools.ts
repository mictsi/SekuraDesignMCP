import { gridMarkup } from '../data/components/grid-tools.js';
import { Page } from './shell.js';

export function gridLabPage(): Page {
  const page = new Page({
    file: 'grid-lab.html', title: 'Data grid lab', eyebrow: 'Examples',
    lead: 'Review 24 services, narrow the list and update records across pages. Changes to records last until reload. Named views stay in this browser when local storage is available.',
  });
  page.section('Service reviews', gridMarkup());
  page.section('Try the review workflow', `<div class="sk-prose">
    <ol>
      <li>Open <strong>Filters</strong>. Choose State, choose “is” and enter “Ready”. Add a second rule for Region. Switch between All and Any, then remove a rule using its chip.</li>
      <li>Open <strong>Columns</strong>. Pin Owner, resize it and move Region earlier. Choose Dense, sort Issues and save a named view. Reset the view and apply it again.</li>
      <li>Select the current page or all matching records. Choose <strong>Mark reviewed</strong>. The first batch of two or more records simulates one failed update. Retry that record and check that successful records stay reviewed.</li>
      <li>Choose <strong>Cards</strong> to review the same data in a narrow layout. Expand a service to read hidden fields, or inspect a record and press Escape to return.</li>
    </ol>
  </div>`);
  page.section('Keyboard and editing', `<div class="sk-prose">
    <p>Tab into the grid and use arrow keys to move. Home and End reach row edges. Add Ctrl to reach the first or last cell on the page. Press Space on a checkbox. Press Enter or F2 on an underlined owner to edit it. Enter saves and Escape cancels. Clear the name and try saving to see inline validation.</p>
    <p>Auto layout switches to a card list below 560 CSS pixels of available width. Use Tab to move through actions on cards.</p>
  </div>`);
  page.section('Connect real data', `<div class="sk-prose">
    <p>Start with the <a href="component-data-grid.html">data grid reference</a>. Use stable public row IDs and plain text cells. Supply only records and fields the user can read. The grid filters all supplied fields, including hidden ones.</p>
    <p>For persisted edits, remove the automatic marker <code>data-sk-data-grid</code> and the simulation flag <code>data-grid-demo</code>. Call <code>createDataGrid(root, { onEdit, onBulk, bulkLabel })</code> once. Resolve the edit promise after saving, and reject it to retain the draft. The bulk callback receives one ID per request. Reject failed updates to offer a targeted retry.</p>
    <p>Use a unique, versioned storage key only for non-sensitive view settings. Omit <code>data-grid-view-key</code> to keep views in memory. Call <code>destroy()</code> before replacing server-rendered rows.</p>
  </div>`);
  return page;
}
