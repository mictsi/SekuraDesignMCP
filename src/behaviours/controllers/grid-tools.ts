import { arrowDelta, emit, uid } from '../core/dom.js';

interface CellEdit { id: string; column: string; value: string }
export interface GridOptions {
  /** Reject to keep the draft open. The host owns validation and persistence. */
  onEdit?: (edit: CellEdit) => void | Promise<void>;
  /** Called once per selected id. Rejected operations can be retried individually. */
  onBulk?: (id: string) => void | Promise<void>;
  bulkLabel?: string;
}

interface Column { key: string; label: string; numeric: boolean; editable: boolean }
interface RecordRow { id: string; cells: Map<string, string> }
interface Layout { key: string; width: number; visible: boolean }
const operators = ['contains', 'is', 'is not', 'starts with'] as const;
interface Filter { key: string; op: typeof operators[number]; value: string }
const densities = ['Inherit', 'Comfortable', 'Compact', 'Dense'];
interface View {
  layout: Layout[];
  pin: string;
  sort: string;
  descending: boolean;
  density: string;
  display: string;
  search: string;
  match: string;
  filters: Filter[];
}

function node<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', value = '') {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (value) el.textContent = value;
  return el;
}

function action(text: string, run: () => void, name = text, style = 'secondary') {
  const el = node('button', 'sk-button sk-button--sm sk-button--' + style, text);
  el.type = 'button';
  if (name !== text) el.setAttribute('aria-label', name);
  el.onclick = run;
  return el;
}

function select(values: string[], current: string) {
  const el = node('select', 'sk-select sk-select--sm');
  for (const value of values) el.add(new Option(value, value));
  el.value = current;
  return el;
}

function labelled(name: string, control: HTMLElement) {
  const label = node('label', 'sk-data-grid__label', name);
  if (!control.hasAttribute('aria-label')) control.setAttribute('aria-label', name);
  label.append(control);
  return label;
}

function textAt(row: RecordRow, key: string) { return row.cells.get(key) ?? ''; }

function matches(row: RecordRow, { key, op, value }: Filter) {
  const source = textAt(row, key).toLocaleLowerCase();
  const target = value.toLocaleLowerCase();
  switch (op) {
    case 'contains': return source.includes(target);
    case 'is': return source === target;
    case 'is not': return source !== target;
    case 'starts with': return source.startsWith(target);
  }
}

/** Enhance a rectangular, single-header table of text. Leave invalid sources intact. */
export function createDataGrid(root: HTMLElement, options: GridOptions = {}) {
  const source = root.querySelector<HTMLTableElement>(':scope > table');
  const columns: Column[] = Array.from(source?.tHead?.rows[0]?.cells ?? [], th => ({
    key: th.dataset.key ?? '', label: th.textContent.trim(),
    numeric: th.hasAttribute('data-numeric'), editable: th.hasAttribute('data-editable'),
  }));
  const rows = Array.from(source?.tBodies[0]?.rows ?? [], tr => ({
    id: tr.dataset.id ?? '',
    cells: new Map(Array.from(tr.cells, (cell, i) => [columns[i]?.key ?? '', cell.textContent.trim()])),
  }));
  const keys = columns.map(c => c.key);
  const identity = keys[0];
  if (!source || source.tHead?.rows.length !== 1 || source.tBodies.length !== 1 ||
      !identity || keys.includes('') || new Set(keys).size !== keys.length ||
      rows.some(r => !r.id || r.cells.size !== keys.length || r.cells.has('')) ||
      new Set(rows.map(r => r.id)).size !== rows.length || source.hidden) {
    return { destroy() {} };
  }

  const name = source.caption?.textContent.trim() || 'Records';
  const pageSize = Math.max(1, Math.min(100, Math.trunc(Number(root.dataset.pageSize)) || 10));
  const has = (id: string) => !!root.querySelector(':scope > .sk-' + id);
  const demo = root.hasAttribute('data-grid-demo');
  const bulk = has('bulk-actions-bar') && (!!options.onBulk || demo);
  const inspect = has('record-inspector');
  const defaults = (): View => ({
    layout: keys.map((key, index) => ({ key, width: index ? 8 : 10, visible: true })),
    pin: identity, sort: '', descending: false, density: 'Inherit', display: 'Auto',
    search: '', match: 'All', filters: [],
  });
  const col = (key: string) => columns.find(c => c.key === key)!;
  let view = defaults();
  let activePage = 0;
  let destroyed = false;
  let editing = false;
  let pending = false;
  let inspected = '';
  let selected = new Set<string>();
  const expanded = new Set<string>();
  const reviewed = new Set<string>();
  let failed: string[] = [];
  let demoFailure = demo;
  const ui = node('div', 'sk-data-grid__ui');
  const toolbar = node('div', 'sk-data-grid__controls');
  const panels = node('div', 'sk-data-grid__panels');
  const chips = node('div', 'sk-filter-chips');
  const bulkBar = node('div', 'sk-bulk-actions-bar');
  const status = node('div', 'sk-data-grid__status');
  status.setAttribute('role', 'status');
  const results = node('div', 'sk-data-grid__results');
  const paging = node('div', 'sk-data-grid__controls sk-data-grid__paging');
  const inspector = node('section', 'sk-record-inspector');
  inspector.setAttribute('aria-label', 'Record details');
  inspector.tabIndex = -1;
  inspector.hidden = true;
  if (!has('filter-chips')) chips.className = 'sk-data-grid__controls';
  ui.append(toolbar, panels, chips);
  if (bulk) {
    bulkBar.setAttribute('role', 'group');
    bulkBar.setAttribute('aria-label', 'Bulk actions');
    ui.append(bulkBar);
  }
  ui.append(status, results, paging);
  if (inspect) ui.append(inspector);
  source.hidden = true;
  root.append(ui);

  // The host may have several grids side by side or switch to cards through a saved view.
  const cards = () => view.display === 'Cards' || (view.display === 'Auto' && root.clientWidth < 560);
  let lastCards = cards();
  const visible = () => view.layout.filter(c => c.visible).sort((a, b) => Number(b.key === view.pin) - Number(a.key === view.pin));
  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  function filtered() {
    const term = view.search.trim().toLocaleLowerCase();
    const out = rows.filter(row =>
      (!term || keys.some(k => textAt(row, k).toLocaleLowerCase().includes(term))) &&
      (!view.filters.length || (view.match === 'All' ? view.filters.every(f => matches(row, f)) : view.filters.some(f => matches(row, f))))
    );
    if (view.sort) out.sort((a, b) => {
      const x = textAt(a, view.sort), y = textAt(b, view.sort);
      const cmp = col(view.sort).numeric ? Number(x) - Number(y) : collator.compare(x, y);
      return (view.descending ? -1 : 1) * cmp;
    });
    return out;
  }

  const search = node('input', 'sk-input sk-input--sm');
  search.type = 'search';
  search.oninput = () => { view.search = search.value; refilter(); };
  const display = select(['Auto', 'Table', 'Cards'], view.display);
  display.onchange = () => { view.display = display.value; render(); };
  const density = select(densities, view.density);
  density.onchange = () => { view.density = density.value; render(); };
  const sortBy = select(['Original order', ...keys], '');
  sortBy.options[0]!.value = '';
  columns.forEach((column, i) => { sortBy.options[i + 1]!.text = column.label; });
  sortBy.onchange = () => { view.sort = sortBy.value; view.descending = false; activePage = 0; render(); };
  const sortDirection = action('Ascending', () => { view.descending = !view.descending; render(); });
  toolbar.append(labelled('Search all fields', search), labelled('Layout', display), labelled('Density', density),
    labelled('Sort by', sortBy), sortDirection);

  function panel(id: string, title: string) {
    const details = node('details', 'sk-' + id);
    details.append(node('summary', '', title));
    if (has(id)) panels.append(details);
    return details;
  }
  const filters = panel('filter-builder', 'Filters');
  const chooser = panel('column-chooser', 'Columns');
  const saved = panel('saved-views', 'Saved views');
  const fields = select(keys, identity);
  columns.forEach((column, i) => { fields.options[i]!.text = column.label; });
  const op = select([...operators], 'contains');
  const value = node('input', 'sk-input sk-input--sm');
  const match = select(['All', 'Any'], 'All');
  match.onchange = () => { view.match = match.value; refilter(); };
  const add = action('Add filter', () => {
    if (!value.value.trim()) { status.textContent = 'Enter a filter value.'; value.focus(); return; }
    view.filters.push({ key: fields.value, op: op.value as Filter['op'], value: value.value.trim() });
    value.value = '';
    value.focus();
    refilter();
  });
  value.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); add.click(); } };
  const rule = node('div', 'sk-data-grid__controls');
  rule.append(labelled('Match rules', match), labelled('Field', fields), labelled('Condition', op), labelled('Value', value), add);
  filters.append(rule);

  function clear() {
    view.filters = [];
    search.value = view.search = '';
    refilter();
    search.focus();
  }
  function refilter() {
    activePage = 0;
    selected.clear();
    failed = [];
    inspected = '';
    render();
    selectionChanged();
  }
  function drawChips() {
    chips.replaceChildren();
    if (view.search) chips.append(action('Search “' + view.search + '” ×', () => {
      view.search = search.value = ''; refilter(); search.focus();
    }, 'Remove search “' + view.search + '”'));
    view.filters.forEach((filter, index) => {
      const text = col(filter.key).label + ' ' + filter.op + ' “' + filter.value + '”';
      chips.append(action(text + ' ×', () => {
        view.filters.splice(index, 1);
        refilter();
        (chips.querySelector('button') ?? search).focus();
      }, 'Remove filter ' + text));
    });
    if (chips.childElementCount) chips.append(action('Clear all', clear));
  }

  const list = node('div', 'sk-column-chooser__list');
  chooser.append(list);
  function drawColumns() {
    list.replaceChildren();
    for (const [i, layout] of view.layout.entries()) {
      const { key } = layout;
      const title = col(key).label;
      const row = node('div', 'sk-column-chooser__item');
      const shown = node('input');
      shown.type = 'checkbox';
      shown.checked = layout.visible;
      shown.disabled = key === identity;
      shown.onchange = () => {
        layout.visible = shown.checked;
        if (!layout.visible && view.pin === key) view.pin = '';
        render(); drawColumns(); list.children[i]!.querySelector('input')!.focus();
      };
      const width = node('input', 'sk-input sk-input--sm');
      width.type = 'number';
      width.min = '8'; width.max = '24'; width.value = String(layout.width);
      width.setAttribute('aria-label', title + ' width in rem');
      width.onchange = () => {
        layout.width = Math.min(24, Math.max(8, Math.round(width.valueAsNumber) || layout.width));
        width.value = String(layout.width);
        render();
      };
      const pin = action('Pin', () => {
        view.pin = view.pin === key ? '' : key;
        drawColumns(); render(); list.children[i]!.querySelector('button')!.focus();
      }, 'Pin ' + title);
      pin.setAttribute('aria-pressed', String(view.pin === key));
      pin.disabled = !layout.visible;
      function move(delta: number) {
        view.layout.splice(i, 1);
        view.layout.splice(i + delta, 0, layout);
        drawColumns(); render();
        const buttons = list.children[i + delta]!.querySelectorAll('button');
        const next = buttons[delta > 0 ? 2 : 1]!;
        (next.disabled ? buttons[delta > 0 ? 1 : 2]! : next).focus();
      }
      const up = action('Earlier', () => move(-1), 'Move ' + title + ' earlier');
      const down = action('Later', () => move(1), 'Move ' + title + ' later');
      up.disabled = i === 0;
      down.disabled = i === view.layout.length - 1;
      const label = node('label');
      label.append(shown, ' ' + title);
      row.append(label, labelled('Width (rem)', width), pin, up, down);
      list.append(row);
    }
  }

  // Local to this controller by default. Storage requires a unique application-supplied key.
  const views = new Map<string, View>();
  const storage = root.dataset.gridViewKey;
  function valid(v: View) {
    return v && Array.isArray(v.layout) && v.layout.length === keys.length &&
      keys.every(key => v.layout.some(l => l?.key === key && typeof l.visible === 'boolean' &&
        (key !== identity || l.visible) && Number.isInteger(l.width) && l.width >= 8 && l.width <= 24)) &&
      (!v.pin || v.layout.some(l => l.key === v.pin && l.visible)) && (!v.sort || keys.includes(v.sort)) &&
      typeof v.descending === 'boolean' && densities.includes(v.density) && typeof v.search === 'string' &&
      ['Table', 'Cards', 'Auto'].includes(v.display) && ['All', 'Any'].includes(v.match) &&
      Array.isArray(v.filters) && v.filters.every((f: Filter) => f && keys.includes(f.key) && operators.includes(f.op) && typeof f.value === 'string');
  }
  if (storage) {
    try {
      const entries = JSON.parse(localStorage.getItem(storage) ?? '[]');
      for (const [title, state] of entries) if (typeof title === 'string' && valid(state)) views.set(title, state);
    } catch { /* Invalid, obsolete or inaccessible storage is optional. */ }
  }
  const viewName = node('input', 'sk-input sk-input--sm');
  viewName.maxLength = 60;
  const savedList = node('div', 'sk-saved-views__list');
  const save = action('Save view', () => {
    const title = viewName.value.trim();
    if (!title || views.has(title)) {
      status.textContent = 'Enter a new, unique view name.';
      viewName.focus(); return;
    }
    views.set(title, structuredClone(view));
    viewName.value = '';
    storeViews('Saved “' + title + '”.');
  });
  const saver = node('div', 'sk-data-grid__controls');
  saver.append(labelled('View name', viewName), save);
  saved.append(saver, savedList);
  function storeViews(message: string) {
    if (storage) {
      try { localStorage.setItem(storage, JSON.stringify([...views])); }
      catch { message += ' Storage unavailable. Changes last until reload.'; }
    }
    drawViews();
    status.textContent = message;
  }
  function apply(next: View) {
    view = structuredClone(next);
    search.value = view.search;
    match.value = view.match;
    display.value = view.display;
    density.value = view.density;
    drawColumns();
    refilter();
  }
  function drawViews() {
    savedList.replaceChildren(action('Reset view', () => apply(defaults())));
    for (const [title, state] of views) {
      const entry = node('div', 'sk-data-grid__controls');
      entry.append(action(title, () => apply(state), 'Apply ' + title),
        action('Delete', () => { views.delete(title); storeViews('Removed “' + title + '”.'); viewName.focus(); }, 'Delete ' + title));
      savedList.append(entry);
    }
  }

  function selectionChanged() {
    emit(root, 'sk:grid:selection', { ids: [...selected] });
  }
  function selectRecord(id: string, checked: boolean) {
    if (checked) selected.add(id);
    else selected.delete(id);
    failed = failed.filter(id => selected.has(id));
  }
  function lock(value: boolean, except?: HTMLElement) {
    for (const section of [toolbar, panels, chips, bulkBar, paging, inspector]) section.inert = value;
    for (const el of results.querySelectorAll<HTMLElement>('[data-grid-focus]')) el.inert = value && el !== except;
  }
  async function submit(ids: string[]) {
    if (!ids.length || pending) return;
    pending = true;
    lock(true);
    results.setAttribute('aria-busy', 'true');
    status.textContent = 'Updating ' + ids.length + ' records…';
    // Bound the number of simultaneous host requests, including all-page selections.
    const succeeded = new Set<string>();
    let cursor = 0;
    async function worker() {
      while (cursor < ids.length && !destroyed) {
        const id = ids[cursor++]!;
        try {
          if (options.onBulk) await options.onBulk(id);
          // The lab simulates a single conflict on the first multi-record batch.
          else if (demoFailure && ids.length > 1 && id === ids[1]) continue;
          succeeded.add(id);
        } catch { /* Leave failed IDs selected for explicit retries. */ }
      }
    }
    await Promise.all(Array.from({ length: Math.min(4, ids.length) }, worker));
    if (destroyed) return;
    demoFailure = false;
    for (const id of succeeded) {
      selected.delete(id);
      if (demo && !options.onBulk) reviewed.add(id);
    }
    failed = [...new Set([...failed, ...ids])].filter(id => !succeeded.has(id));
    pending = false;
    lock(false);
    results.removeAttribute('aria-busy');
    render();
    status.textContent = succeeded.size + ' updated. ' + failed.length + ' failed.';
    (bulkBar.querySelector('button') ?? search).focus();
    selectionChanged();
    emit(root, 'sk:grid:bulk', { ids, failed: ids.filter(id => !succeeded.has(id)) });
  }
  function drawBulk(all: RecordRow[]) {
    bulkBar.replaceChildren();
    bulkBar.hidden = !bulk || !selected.size;
    if (bulkBar.hidden) return;
    bulkBar.append(node('strong', '', selected.size + ' selected'));
    if (failed.length) {
      bulkBar.append(action('Retry failed (' + failed.length + ')', () => submit([...failed])));
      for (const id of failed) {
        const name = textAt(rows.find(row => row.id === id)!, identity!);
        bulkBar.append(action('Retry ' + name, () => submit([id])));
      }
    }
    if (selected.size < all.length) bulkBar.append(action('Select all ' + all.length + ' matching', () => {
      selected = new Set(all.map(r => r.id));
      render(); selectionChanged(); bulkBar.querySelector('button')!.focus();
    }));
    const label = options.bulkLabel || (demo ? 'Mark reviewed' : 'Apply');
    bulkBar.append(action(label + ' (' + selected.size + ')', () => submit([...selected]), undefined, 'primary'),
      action('Clear selection', () => { selected.clear(); failed = []; render(); selectionChanged(); search.focus(); }));
  }

  function focusCell(row: string, key: string) {
    const cells = Array.from(results.querySelectorAll<HTMLElement>('[data-grid-focus]')).filter(el => el.dataset.gridRow === row);
    const target = cells.find(el => el.dataset.gridFocus === key);
    (target ?? cells[0] ?? search).focus();
  }
  function info(row: RecordRow) {
    const details = node('dl', 'sk-data-grid__facts');
    for (const { key, label } of columns) {
      details.append(node('dt', '', label), node('dd', '', textAt(row, key)));
    }
    return details;
  }
  function showInspector(row: RecordRow) {
    inspected = row.id;
    inspector.hidden = false;
    inspector.replaceChildren(node('strong', '', textAt(row, identity!)), info(row),
      action('Close details', () => {
        inspector.hidden = true;
        inspected = '';
        focusCell(row.id, 'inspect');
      }));
    inspector.onkeydown = e => {
      if (e.key === 'Escape') { e.preventDefault(); inspector.querySelector('button')!.click(); }
    };
  }
  function edit(row: RecordRow, column: Column, trigger: HTMLButtonElement) {
    const { key, label } = column;
    const editor = node('div', 'sk-data-grid__editor');
    const input = node('input', 'sk-input');
    input.type = column.numeric ? 'number' : 'text';
    if (column.numeric) input.step = 'any';
    input.value = textAt(row, key);
    input.required = true;
    input.setAttribute('aria-label', 'Edit ' + label);
    const error = node('span');
    error.setAttribute('role', 'alert');
    error.id = uid('grid-error');
    input.setAttribute('aria-describedby', error.id);
    function finish() {
      editing = false;
      lock(false);
      render();
      focusCell(row.id, 'field-' + key);
    }
    const saveEdit = action('Save', async () => {
      if (!input.value.trim() || !input.checkValidity()) {
        input.setAttribute('aria-invalid', 'true');
        error.textContent = 'Enter a valid ' + label.toLocaleLowerCase() + '.';
        input.focus(); return;
      }
      const change = { id: row.id, column: key, value: input.value.trim() };
      pending = true;
      editor.setAttribute('aria-busy', 'true');
      saveEdit.disabled = cancel.disabled = input.readOnly = true;
      try {
        await options.onEdit?.(change);
      } catch {
        if (destroyed) return;
        pending = saveEdit.disabled = cancel.disabled = input.readOnly = false;
        editor.removeAttribute('aria-busy');
        error.textContent = 'Save failed. Check this value and retry.';
        input.focus();
        return;
      }
      if (destroyed) return;
      pending = false;
      row.cells.set(key, change.value);
      finish();
      status.textContent = label + ' saved. ' + status.textContent;
      emit(root, 'sk:grid:edit', change);
    });
    const cancel = action('Cancel', finish);
    input.oninput = () => { input.removeAttribute('aria-invalid'); error.textContent = ''; };
    editor.onkeydown = e => {
      if (e.isComposing || pending) return;
      if (e.key === 'Escape') { e.preventDefault(); cancel.click(); }
      if (e.target === input && e.key === 'Enter') { e.preventDefault(); saveEdit.click(); }
    };
    editing = true;
    lock(true, trigger);
    editor.append(input, saveEdit, cancel, error);
    trigger.replaceWith(editor);
    input.focus(); input.select();
  }

  function target<T extends HTMLElement>(el: T, row: string, key: string) {
    el.dataset.gridFocus = key;
    el.dataset.gridRow = row;
    if (!lastCards) el.tabIndex = -1;
    return el;
  }
  function check(name: string, checked: boolean, run: (checked: boolean) => void) {
    const input = node('input');
    input.type = 'checkbox';
    input.setAttribute('aria-label', name);
    input.checked = checked;
    input.onchange = () => run(input.checked);
    return input;
  }
  function drawPage(page: RecordRow[]) {
    results.replaceChildren();
    if (!page.length) {
      results.append(node('strong', '', rows.length ? 'No matching records' : 'No records yet'));
      if (rows.length) results.append(action('Reset filters', clear));
      return;
    }
    const layout = visible();
    results.style.setProperty('--grid-pin-width', (layout.find(c => c.key === view.pin)?.width ?? 0) + 'rem');
    const table = node('table', 'sk-data-grid__table');
    table.setAttribute('role', 'grid');
    table.setAttribute('aria-label', name);
    const header = table.createTHead().insertRow();
    const body = table.createTBody();
    const cards = node('ul', 'sk-data-grid__cards');
    cards.setAttribute('aria-label', name);
    function heading(text: string, width: number) {
      const th = node('th', '', text);
      th.scope = 'col';
      th.style.inlineSize = width + 'rem';
      header.append(th);
      return th;
    }
    if (bulk) {
      const pageCount = page.filter(row => selected.has(row.id)).length;
      const all = check('Select this page', pageCount === page.length, checked => {
        page.forEach(row => selectRecord(row.id, checked));
        render(); selectionChanged(); focusCell('', 'select');
      });
      all.indeterminate = pageCount > 0 && pageCount < page.length;
      target(all, '', 'select');
      if (lastCards) {
        const label = node('label');
        label.append(all, ' Select this page'); results.append(label);
      } else heading('', 3).append(all);
    }
    if (!lastCards) {
      for (const { key, width } of layout) {
        const th = heading('', width);
        const title = col(key).label;
        const sorted = view.sort === key;
        if (sorted) th.setAttribute('aria-sort', view.descending ? 'descending' : 'ascending');
        if (view.pin === key) th.className = 'sk-data-grid__pinned';
        th.toggleAttribute('data-numeric', col(key).numeric);
        const sort = action(title + (sorted ? view.descending ? ' ↓' : ' ↑' : ' ↕'), () => {
          view.descending = sorted && !view.descending;
          view.sort = key; activePage = 0;
          render(); focusCell('', 'field-' + key);
        }, 'Sort by ' + title, 'ghost');
        th.append(target(sort, '', 'field-' + key));
      }
      target(heading('Details', 6), '', 'expand');
      if (inspect) target(heading('Record', 6), '', 'inspect');
      const width = layout.reduce((sum, c) => sum + c.width, (bulk ? 3 : 0) + (inspect ? 12 : 6));
      table.style.inlineSize = width + 'rem';
    }
    for (const row of page) {
      const tr = body.insertRow();
      const card = node('li');
      const name = textAt(row, identity!);
      const isSelected = selected.has(row.id);
      if (bulk) {
        tr.setAttribute('aria-selected', String(isSelected));
        card.toggleAttribute('data-selected', isSelected);
        const checkbox = target(check('Select ' + name, isSelected, checked => {
          selectRecord(row.id, checked); render(); selectionChanged(); focusCell(row.id, 'select');
        }), row.id, 'select');
        if (lastCards) {
          const label = node('label'); label.append(checkbox, ' Select'); card.append(label);
        } else tr.insertCell().append(checkbox);
      }
      const details = node('dl', 'sk-data-grid__facts');
      for (const { key } of layout) {
        const { label, editable } = col(key);
        const cell = lastCards ? node('dd') : key === identity ? node('th') : node('td');
        if (!lastCards && view.pin === key) cell.className = 'sk-data-grid__pinned';
        if (!lastCards) cell.toggleAttribute('data-numeric', col(key).numeric);
        if (key === identity && !lastCards) cell.setAttribute('scope', 'row');
        const text = textAt(row, key);
        if (editable) {
          const trigger = action(text || 'Edit', () => edit(row, col(key), trigger),
            'Edit ' + label + ' for ' + name + ', ' + (text || 'empty'), 'ghost');
          cell.append(target(trigger, row.id, 'field-' + key));
        } else {
          cell.textContent = text;
          if (!lastCards) target(cell, row.id, 'field-' + key);
        }
        if (key === identity && reviewed.has(row.id)) cell.append(node('strong', 'sk-data-grid__flag', 'Reviewed'));
        if (key === identity && failed.includes(row.id)) cell.append(node('strong', 'sk-data-grid__flag', 'Update failed'));
        if (lastCards) details.append(node('dt', '', label), cell);
        else tr.append(cell);
      }
      if (lastCards) card.append(details);
      const open = expanded.has(row.id);
      const toggle = action(open ? 'Hide' : 'Expand', () => {
        if (open) expanded.delete(row.id);
        else expanded.add(row.id);
        render(); focusCell(row.id, 'expand');
      }, (open ? 'Hide' : 'Expand') + ' details for ' + name);
      toggle.setAttribute('aria-expanded', String(open));
      (lastCards ? card : tr.insertCell()).append(target(toggle, row.id, 'expand'));
      if (inspect) {
        const button = action('Inspect', () => { showInspector(row); inspector.focus(); }, 'Inspect ' + name);
        (lastCards ? card : tr.insertCell()).append(target(button, row.id, 'inspect'));
      }
      if (open) {
        const detail = lastCards ? node('div') : body.insertRow().insertCell();
        if (!lastCards) detail.setAttribute('colspan', String(header.cells.length));
        detail.id = uid('grid-detail');
        toggle.setAttribute('aria-controls', detail.id);
        detail.append(node('strong', '', 'All fields · ' + row.id), info(row));
        if (lastCards) card.append(detail);
        else target(detail, row.id, 'details');
      }
      if (lastCards) cards.append(card);
    }
    if (lastCards) results.append(cards);
    else {
      results.append(table);
      table.querySelector<HTMLElement>('[data-grid-focus]')!.tabIndex = 0;
      table.addEventListener('focusin', e => {
        const el = e.target as HTMLElement;
        if (!el.hasAttribute('data-grid-focus')) return;
        table.querySelector<HTMLElement>('[tabindex="0"]')?.setAttribute('tabindex', '-1');
        el.tabIndex = 0;
      });
      table.onkeydown = event => {
        const el = event.target as HTMLElement;
        if (editing || pending || !el.hasAttribute('data-grid-focus') || event.altKey || event.metaKey) return;
        if (event.key === 'F2' && el instanceof HTMLButtonElement && el.dataset.gridRow && el.dataset.gridFocus?.startsWith('field-')) {
          event.preventDefault(); el.click(); return;
        }
        const groups = Array.from(table.rows, row => Array.from(row.querySelectorAll<HTMLElement>('[data-grid-focus]')));
        const index = groups.findIndex(group => group.includes(el));
        let next = index + arrowDelta(event, table, 'vertical');
        let cell = groups[index]!.indexOf(el) + arrowDelta(event, table, 'horizontal');
        if (event.key === 'Home' || event.key === 'End') {
          if (event.ctrlKey) next = event.key === 'Home' ? 0 : groups.length - 1;
          cell = event.key === 'Home' ? 0 : groups[next]!.length - 1;
        } else if (!event.key.startsWith('Arrow')) return;
        event.preventDefault();
        const group = groups[next];
        group?.[Math.min(group.length - 1, Math.max(0, cell))]?.focus();
      };
    }
  }

  function render() {
    if (destroyed) return;
    const all = filtered();
    if (selected.size) {
      const ids = new Set(all.map(row => row.id));
      const count = selected.size;
      for (const id of selected) if (!ids.has(id)) selectRecord(id, false);
      if (selected.size !== count) selectionChanged();
    }
    const pages = Math.ceil(all.length / pageSize);
    activePage = Math.max(0, Math.min(activePage, pages - 1));
    const start = activePage * pageSize;
    const page = all.slice(start, start + pageSize);
    lastCards = cards();
    if (view.density === 'Inherit') ui.removeAttribute('data-sk-density');
    else ui.dataset.skDensity = view.density.toLowerCase();
    sortBy.value = view.sort;
    sortDirection.disabled = !view.sort;
    sortDirection.textContent = view.descending ? 'Descending' : 'Ascending';
    drawChips();
    drawBulk(all);
    drawPage(page);
    const current = page.find(row => row.id === inspected);
    if (current) showInspector(current);
    else { inspector.hidden = true; inspected = ''; }
    status.textContent = all.length ? (start + 1) + '–' + (start + page.length) + ' of ' + all.length + ' records' : '0 records';
    if (all.length && view.sort) status.textContent += ' · ' + col(view.sort).label + (view.descending ? ' descending' : ' ascending');
    paging.replaceChildren();
    if (pages > 1) {
      const go = (n: number) => {
        activePage += n; render();
        paging.querySelector<HTMLButtonElement>(n > 0 ? 'button:last-child:enabled' : 'button:first-child:enabled')?.focus();
        if (!paging.contains(document.activeElement)) paging.querySelector<HTMLButtonElement>('button:enabled')!.focus();
      };
      const prev = action('Previous', () => go(-1));
      const next = action('Next', () => go(1));
      prev.disabled = activePage === 0;
      next.disabled = activePage + 1 === pages;
      paging.append(prev, node('span', '', 'Page ' + (activePage + 1) + ' of ' + pages), next);
    }
    emit(root, 'sk:grid:view', { count: all.length });
  }

  drawColumns(); drawViews(); render();
  const resize = new ResizeObserver(() => {
    if (lastCards === cards() || editing || pending) return;
    const current = document.activeElement;
    const focused = current instanceof HTMLElement && results.contains(current) ? current.dataset : undefined;
    const closeFocused = current && inspector.contains(current) && current !== inspector;
    render();
    if (focused?.gridFocus) focusCell(focused.gridRow ?? '', focused.gridFocus);
    else if (closeFocused) inspector.querySelector('button')?.focus();
  });
  resize.observe(root);
  return { destroy() {
    if (destroyed) return;
    destroyed = true;
    resize.disconnect();
    ui.remove();
    source.hidden = false;
  } };
}

export function installGridTools(root: ParentNode) {
  if (!(root instanceof HTMLElement)) return () => {};
  return createDataGrid(root).destroy;
}
