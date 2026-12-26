/* The four project pages share one tab-scoped example. Record IDs survive renames.
 * Render before app.js enhances the controls and binds menu and dialog triggers. */
(function () {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const clone = id => $(id).content.firstElementChild.cloneNode(true);
  const params = new URLSearchParams(location.search);
  const storageKey = 'sk-demo-projects';
  const count = (n, noun = 'project') => n + ' ' + noun + (n === 1 ? '' : 's');
  const tones = { 'On track': 'success', Behind: 'danger', 'At risk': 'warning',
    'In review': 'pending', Done: 'success', Blocked: 'danger', 'In progress': 'pending' };
  const atRisk = p => ['At risk', 'Behind'].includes(p.status);
  const progress = p => p.tasks.length ? Math.round(100 * completed(p) / p.tasks.length) : 0;
  const completed = p => p.tasks.filter(t => t.status === 'Done').length;
  const today = () => {
    const now = new Date();
    return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  };
  function addWeekdays(startDate, days) {
    const date = new Date(startDate + 'T00:00:00Z');
    while (days > 0) {
      date.setUTCDate(date.getUTCDate() + 1);
      if (date.getUTCDay() % 6) days--;
    }
    return date.toISOString().slice(0, 10);
  }
  const due = p => addWeekdays(p.startDate, p.targetDays);
  const formatDate = iso => iso ? new Date(iso).toLocaleDateString('en-GB',
    { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' }) : 'No due date';
  const uid = () => Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
  function paintStatus(node, status) {
    node.className = 'sk-status sk-status--' + (tones[status] || 'neutral');
    $('.sk-status__label', node).textContent = status;
  }
  function link(page, query) {
    return 'example-' + page + '.html' + (query.size ? '?' + query.toString() : '');
  }
  function projectLink(page, project, query = new URLSearchParams()) {
    const copy = new URLSearchParams(query);
    copy.set('project', project.id);
    return link(page, copy);
  }
  function notify(message, undo) {
    window.sekuraToast({ message, intent: 'success', action: undo ? { label: 'Undo', onClick: undo } : null });
  }
  function report(message) {
    let box = $('#project-error');
    if (!box) {
      box = document.createElement('p');
      box.id = 'project-error';
      box.className = 'sk-alert sk-alert--danger';
      box.setAttribute('role', 'alert');
      box.tabIndex = -1;
    }
    ($('dialog[open] .sk-dialog__body') || $('.sk-drawer[data-open] .sk-drawer__body') || $('.sk-page-header').parentNode).prepend(box);
    box.textContent = message;
    box.focus();
  }
  function download(name, records) {
    const json = name.endsWith('.json');
    const cell = value => '"' + String(value).replace(/^[\s]*[=+@-]/, "'$&").replaceAll('"', '""') + '"';
    const body = json ? JSON.stringify(records, null, 2) :
      [Object.keys(records[0] || {}), ...records.map(Object.values)].map(row => row.map(cell).join(',')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([body], { type: json ? 'application/json' : 'text/csv' }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  const task = (name, priority = 'Medium', assignee = 'Unassigned', date = '', status = 'To do') =>
    ({ name, priority, assignee, due: date, status });
  const project = (id, name, key, team, owner, status, targetDays, summary, tasks) => ({
    id, name, key, team, owner, status, startDate: '2026-08-03', targetDays, summary, tasks,
    labels: [], notify: ['assigned'], visibility: 'workspace', activity: []
  });
  const priya = 'Priya Raman', ana = 'Ana Silva', andre = 'Andre Kim', lena = 'Lena Ohlsson';
  function initialProjects() {
    return [
      project('accessibility', 'Accessibility audit', 'A11Y', 'Platform', priya, 'On track', 42,
        'Check the main workflows with keyboard and assistive technology.', [
          task('Map critical paths', 'High', priya, '2026-08-07', 'Done'),
          task('Test screen reader announcements', 'High', priya, '2026-09-10', 'In progress'),
          task('Verify zoom and contrast')]),
      project('billing', 'Billing overhaul', 'BILL', 'Product', andre, 'In review', 19,
        'Simplify invoices and payments.', [
          task('Reconcile invoice totals', 'High', andre, '2026-08-10', 'Done'),
          task('Review invoice layouts', 'Medium', ana, '2026-08-21', 'In review')]),
      project('design', 'Design system rollout', 'DS', 'Product', priya, 'On track', 20,
        'Bring the shared components to product teams.', [
          task('Publish styles', 'High', priya, '2026-08-10', 'Done'),
          task('Update examples', 'Medium', priya, '2026-08-12', 'Done'),
          task('Schedule design reviews', 'Medium', ana, '2026-08-20', 'In progress')]),
      project('help', 'Help centre refresh', 'HELP', 'Research', lena, 'Not started', 74,
        'Organise help articles by customer need.', [task('Plan customer interviews')]),
      project('mobile', 'Mobile onboarding', 'MOB', 'Product', ana, 'Behind', 9,
        'Shorten the first session on small screens.', [
          task('Sketch sign-in flow', 'High', ana, '2026-08-07', 'Done'), task('Test with new members'),
          task('Resolve setup errors', 'Urgent', 'Unassigned', '2026-08-14', 'Blocked')]),
      project('emails', 'Onboarding emails', 'MAIL', 'Marketing', lena, 'On track', 24,
        'Introduce new members to their team.', [task('Draft welcome email', 'Low', lena, '2026-08-10', 'Done'),
          task('Review delivery schedule', 'Medium', lena, '2026-09-02', 'In review')]),
      project('search', 'Search relevance', 'FIND', 'Platform', andre, 'On track', 14,
        'Improve results for common searches.', [task('Review queries', 'High', andre, '2026-08-10', 'Done'),
          task('Tune results', 'Medium', andre, '2026-08-20', 'In progress')]),
      project('website', 'Website redesign', 'WEB', 'Product', ana, 'At risk', 14,
        'Marketing site, docs and the pricing page.', [
          task('Audit the current colour usage', 'Low', ana, '2026-08-08', 'Done'),
          task('Rewrite the empty states', 'Medium', andre, '2026-08-11', 'Done'),
          task('Pricing table variants', 'High', andre, '2026-08-13', 'In review'),
          task('Navigation on small screens', 'High', ana, '2026-08-15', 'In progress'),
          task('Migrate the docs templates', 'Urgent', 'Unassigned', '2026-08-18'),
          task('Final accessibility pass', 'Urgent', 'Unassigned', '2026-08-20', 'Blocked')])
    ];
  }
  function nextKey(name, rows) {
    const base = (name.toUpperCase().replace(/[^A-Z]/g, '') + 'PR').slice(0, 4);
    let key = base, n = 1;
    while (rows.some(p => p.key === key)) key = base.slice(0, 6 - String(n).length) + n++;
    return key;
  }
  function readProjects() {
    const rows = initialProjects();
    try {
      const saved = JSON.parse(sessionStorage.getItem(storageKey) || 'null');
      if (saved?.version === 2) return saved.projects;
      // Previous examples saved only new names and overrides for seeded records.
      for (const old of saved || []) {
        let row = rows.find(p => p.name === (old.originalName || old.name));
        if (!row) {
          row = project('legacy-' + rows.length, old.name, nextKey(old.name, rows), old.team, ana, 'Not started', 45, '', []);
          rows.push(row);
        }
        row.legacyName = old.name;
        row.name = old.name;
        if (old.team) row.team = old.team;
        if (validDate(old.startDate)) row.startDate = old.startDate;
      }
    } catch { /* Storage can be blocked. Saving must still report the failure. */ }
    return rows;
  }
  let projects = readProjects();
  function save(next) {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify({ version: 2, projects: next }));
      projects = next;
      document.dispatchEvent(new CustomEvent('sk:projects:change', {
        detail: { projects: next.map(({ id, name }) => ({ id, name })) }
      }));
      $('#project-error')?.remove();
      return true;
    } catch {
      report('Could not save in this tab. Your changes are still here. Allow browser storage and try again.');
      return false;
    }
  }
  function validDate(value) {
    if (!/^\d{4}-\d\d-\d\d$/.test(value) || value.startsWith('0000-')) return false;
    const date = new Date(value);
    return !isNaN(date.getTime()) && date.toISOString().startsWith(value);
  }
  function current() {
    const key = params.get('project');
    if (key === null) return projects.find(p => p.id === 'website') || projects[0];
    const record = projects.find(p => p.id === key);
    // Reserve ID-shaped links even after deletion. Only accept names that
    // were actually used by the earlier, name-based version of the demo.
    const seeds = initialProjects();
    if (record || seeds.some(p => p.id === key) || /^(legacy-\d+|[\da-z]{8,}-[\da-z]+)$/.test(key)) return record;
    const seed = seeds.find(p => p.name === key);
    if (seed) return projects.find(p => p.id === seed.id);
    const aliases = projects.filter(p => p.legacyName === key);
    return aliases.length === 1 ? aliases[0] : undefined;
  }
  function backToList() {
    const query = new URLSearchParams(params);
    query.delete('project');
    return link('list', query);
  }
  function missing() {
    const heading = document.createElement('h1'), back = document.createElement('a');
    heading.textContent = 'Project unavailable';
    back.className = 'sk-link';
    back.href = backToList();
    back.textContent = 'Return to projects';
    $('#main .sk-app-shell__content').replaceChildren(heading, back);
  }

  function form() {
    const editor = $('form[data-sk-validate]');
    const existing = params.has('project') ? current() : null;
    if (params.has('project') && !existing) return missing();
    const name = $('#project-name'), key = $('#project-key'), team = $('#team');
    const start = $('#start-date'), days = $('#target-days'), labels = $('#labels');
    let dirty = false, tags = labels.dataset.skTags.split(',');
    $$('#main a[href="example-list.html"]').forEach(a => a.href = backToList());
    if (existing) {
      document.title = 'Edit ' + existing.name;
      $('.sk-page-header__title').textContent = 'Edit project';
      $('.sk-breadcrumbs [aria-current]').textContent = 'Edit ' + existing.name;
      $('.sk-page-header__description').textContent = 'Update ' + existing.name + ' in this tab.';
      $('[type=submit]', editor).textContent = 'Save changes';
      name.value = existing.name;
      key.value = existing.key;
      team.value = existing.team.toLowerCase();
      start.value = existing.startDate;
      days.value = existing.targetDays;
      tags = existing.labels;
      labels.dataset.skTags = tags.join(',');
      $('#summary').value = existing.summary;
      $$('[name=visibility]', editor).forEach(el => el.checked = el.value === existing.visibility);
      $$('[name=notify]', editor).forEach(el => el.checked = existing.notify.includes(el.value));
      $('.sk-form-page__actions a', editor).href = projectLink('detail', existing, params);
    }
    const touch = () => { dirty = true; };
    editor.addEventListener('input', touch);
    editor.addEventListener('change', touch);
    labels.addEventListener('sk:taginput:change', event => { tags = event.detail.tags; touch(); });
    const ownerInput = $('#project-choice-owner'), ownerList = $('#project-owner-list');
    const people = new Map($$('[role=option]', ownerList).map(option =>
      [option.dataset.value, $('.sk-combobox__option-label', option).textContent.trim()]));
    // Seeded and older projects have only an owner name. Once edited, restore by ID.
    const initialOwner = existing?.ownerId ?? [...people].find(([, label]) => label === (existing?.owner ?? ana))?.[0];
    ownerInput.defaultValue = people.get(initialOwner) || '';
    const owner = Sekura.createCombobox(ownerInput, ownerList, {
      values: initialOwner ? [initialOwner] : [], displayLabel: true
    });
    const reviewers = Sekura.createCombobox($('#project-choice-reviewers'), $('#project-reviewer-list'), {
      values: existing?.reviewerIds ?? [], displayLabel: true, multiple: true
    });
    function checkOwner() {
      ownerInput.setCustomValidity(people.get(owner.values[0]) === ownerInput.value
        ? '' : 'Choose an owner from the suggestions.');
    }
    ownerInput.addEventListener('sk:combobox:change', checkOwner);
    editor.addEventListener('sk:combobox:change', touch);
    window.addEventListener('pagehide', event => {
      if (!event.persisted) { owner.destroy(); reviewers.destroy(); }
    });
    window.addEventListener('beforeunload', event => {
      if (dirty) { event.preventDefault(); event.returnValue = ''; }
    });
    function checkKey() {
      key.setCustomValidity(projects.some(p => p !== existing && p.key === key.value.trim())
        ? 'This project key is already in use. Choose another key.' : '');
    }
    key.addEventListener('input', checkKey);
    editor.addEventListener('submit', () => {
      checkKey();
      checkOwner();
      // Keyboard submission may skip the controller's blur event.
      if (start.value && !validDate(start.value)) start.dispatchEvent(new Event('blur'));
      if (!/^\d+$/.test(days.value.trim())) days.dispatchEvent(new Event('blur'));
    }, true);
    editor.addEventListener('sk:demo:submit', () => {
      if ((start.value && !validDate(start.value)) || !/^\d+$/.test(days.value.trim()) ||
          Number(days.value) < 1 || Number(days.value) > 260) {
        report('Use a valid YYYY-MM-DD date and a target length of 1 to 260 working days.');
        return;
      }
      const data = new FormData(editor);
      const record = existing || project(uid(), '', '', '', ana, 'Not started', 45, '', []);
      const [ownerId] = owner.values, reviewerIds = reviewers.values;
      const update = { ...record, name: name.value.trim(), key: key.value.trim() || nextKey(name.value, projects),
        ownerId, owner: people.get(ownerId), reviewerIds, reviewers: reviewerIds.map(id => people.get(id)),
        team: team.selectedOptions[0].textContent.trim(), startDate: start.value || today(),
        targetDays: Number(days.value), summary: data.get('summary'), visibility: data.get('visibility'),
        notify: data.getAll('notify'), labels: [...new Set([...tags, labels.value.trim()].filter(Boolean))],
        activity: [existing ? 'Project details updated' : 'Project created', ...record.activity] };
      if (!save(existing ? projects.map(p => p === existing ? update : p) : [...projects, update])) return;
      dirty = false;
      location.href = existing ? projectLink('detail', update, params) : backToList();
    });
  }

  // Keep the native table and the same controls at every width. Narrow rows
  // repeat their column labels visually while AT uses the column headers.
  function labelCells(row, table, first, last) {
    for (let index = first; index <= last; index++) {
      const label = document.createElement('span');
      label.className = 'project-cell-label';
      label.setAttribute('aria-hidden', 'true');
      label.textContent = $('thead tr', table).cells[index].textContent.trim();
      row.cells[index].prepend(label);
    }
  }

  function list() {
    const table = $('#project-table'), body = $('tbody', table), search = $('#project-q');
    const clearSearch = $('#project-q + .sk-search__clear');
    const from = $('#due-from'), to = $('#due-to'), risk = $('#project-risk'), error = $('#date-range-error');
    const panel = $('#project-filters'), trigger = $('[data-sk-popover-target="project-filters"]');
    const teamOptions = $$('fieldset input', panel);
    const selectedTeams = () => teamOptions.filter(input => input.checked).map(input => input.value);
    const selected = new Set(), rows = new Map(), pageSize = 4;
    let visible, matches, page, order, desc, anchor, deleting, editingFilter, announcementTimer;
    const announcement = $('[data-project-announcement]');
    const all = $('[data-sk-select-all]', table), allResults = $('[data-project-all]');
    const partial = $('[data-project-partial]');
    const mobile = $('[data-project-expand]');
    function expand(open) {
      mobile.setAttribute('aria-expanded', String(open));
      $('#main').toggleAttribute('data-project-expanded', open);
    }
    mobile.onclick = () => expand(mobile.getAttribute('aria-expanded') !== 'true');
    // The controls own the current criteria. Only navigation or a saved view
    // needs to write all their values, so re-rendering cannot interrupt typing.
    function restore(query, push = false) {
      editingFilter = null;
      search.value = query.get('q') || '';
      from.value = query.get('from') || '';
      to.value = query.get('to') || '';
      risk.checked = query.get('filter') === 'at-risk';
      teamOptions.forEach(input => input.checked = query.getAll('team').includes(input.value));
      order = query.get('sort') === 'progress' ? 'progress' : 'name';
      desc = query.get('dir') === 'desc';
      page = Math.max(1, Math.floor(Number(query.get('page'))) || 1);
      if (from.value || to.value) expand(true);
      selected.clear();
      partial.hidden = true;
      render(push);
    }
    function query() {
      const state = new URLSearchParams();
      if (search.value) state.set('q', search.value);
      if (from.value) state.set('from', from.value);
      if (to.value) state.set('to', to.value);
      if (risk.checked) state.set('filter', 'at-risk');
      selectedTeams().forEach(team => state.append('team', team));
      if (order !== 'name') state.set('sort', order);
      if (desc) state.set('dir', 'desc');
      if (page > 1) state.set('page', page);
      return state;
    }
    // Keep result updates synchronous. Coalesce only address-bar replacements
    // while typing, since browsers can rate-limit calls to the History API.
    let addressTimer;
    function updateAddress(state, push, typing) {
      clearTimeout(addressTimer);
      if (state.toString() === location.search.slice(1)) return;
      const url = link('list', state);
      if (push) history.pushState(null, '', url);
      else if (typing) addressTimer = setTimeout(() => history.replaceState(null, '', url), 150);
      else history.replaceState(null, '', url);
    }
    function filtered(field = null) {
      // One history entry per editing session. Discrete choices each get
      // their own entry, while successive keystrokes replace the same entry.
      const push = !field || editingFilter !== field;
      editingFilter = field;
      page = 1;
      selected.clear();
      partial.hidden = true;
      render(push, !!field);
    }
    function showChips() {
      const chips = $('[data-sk-filter-chips]');
      chips.replaceChildren();
      function chip(text, label, clear) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'sk-button sk-button--secondary sk-button--sm';
        button.textContent = text + ' ×';
        button.setAttribute('aria-label', 'Remove ' + label);
        button.onclick = () => {
          const index = Array.from(chips.children).indexOf(button);
          clear();
          filtered();
          (chips.children[index] || chips.lastElementChild || trigger).focus();
        };
        chips.appendChild(button);
      }
      if (search.value.trim()) chip(search.value, 'search filter ' + search.value, () => search.value = '');
      if (from.value) chip('From ' + from.value, 'filter From ' + from.value, () => from.value = '');
      if (to.value) chip('To ' + to.value, 'filter To ' + to.value, () => to.value = '');
      if (risk.checked) chip('At risk or behind', 'filter At risk or behind', () => risk.checked = false);
      teamOptions.filter(input => input.checked).forEach(input =>
        chip(input.value, 'team filter ' + input.value, () => input.checked = false));
      $('[data-sk-filter-count]').textContent = chips.childElementCount;
      chips.hidden = !chips.childElementCount;
    }
    function choose(p, checked) {
      if (checked) selected.add(p.id);
      else selected.delete(p.id);
    }
    function selection() {
      const n = selected.size, here = visible.filter(p => selected.has(p.id)).length;
      rows.forEach(({ box, node }, id) => {
        box.checked = selected.has(id);
        node.setAttribute('aria-selected', String(box.checked));
      });
      all.disabled = !visible.length;
      all.checked = here > 0 && here === visible.length;
      all.indeterminate = here > 0 && here < visible.length;
      $('#project-bulk-bar').hidden = !n;
      $('[data-sk-selection-count]').textContent = count(n) + ' selected';
      $('[data-sk-selection-label]').textContent = 'Delete ' + count(n);
      $('[data-project-scope]').textContent = n === matches.length ? 'All matching projects' :
        (n > here ? here + ' on this page, ' + (n - here) + ' on other pages' : 'On this page');
      allResults.hidden = !all.checked || n === matches.length;
      allResults.textContent = 'Select all ' + matches.length + ' matching projects';
      $('#bd-title').textContent = 'Delete ' + count(n) + '?';
      $('#bulk-delete-dialog [value=confirm]').textContent = 'Delete ' + count(n);
      $('#bulk-delete-dialog p').textContent = 'Remove ' + count(n) + ' and associated tasks in this tab' +
        (n > here ? ', including ' + (n - here) + ' on other pages' : '') + '. Choose Undo in the confirmation to restore them.';
    }
    function selectRange(p, checked, range) {
      const first = visible.indexOf(anchor), last = visible.indexOf(p);
      if (range && first >= 0) visible.slice(Math.min(first, last), Math.max(first, last) + 1).forEach(item => choose(item, checked));
      else { choose(p, checked); anchor = p; }
      selection();
    }
    function makeRow(p, i) {
      const node = clone('#project-row'), box = $('[data-sk-select-row]', node);
      const menu = clone('#project-menu'), trigger = $('[data-project-trigger]', node);
      menu.id = 'row-menu-' + (i + 1);
      trigger.setAttribute('aria-controls', menu.id);
      $('[data-project-trigger] .sk-visually-hidden', node).textContent = 'Actions for ' + p.name;
      $('.sk-checkbox .sk-visually-hidden', node).textContent = 'Select ' + p.name;
      $('.sk-avatar', node).textContent = p.owner.split(' ').map(word => word[0]).join('');
      $('[data-project-owner]', node).textContent = p.owner;
      if (p.reviewers?.length) {
        const note = document.createElement('p');
        note.className = 'sk-field__hint';
        note.textContent = 'Reviewers · ' + p.reviewers.join(', ');
        $('th', node).append(note);
      }
      paintStatus($('.sk-status', node), p.status);
      $('.sk-table__cell--numeric', node).textContent = progress(p) + '%';
      const time = $('time', node);
      time.dateTime = due(p);
      time.textContent = formatDate(time.dateTime);
      labelCells(node, table, 2, 5);
      box.onclick = event => selectRange(p, box.checked, event.shiftKey);
      box.onkeydown = event => {
        if (event.key === ' ' && event.shiftKey) {
          event.preventDefault();
          selectRange(p, !box.checked, true);
        }
      };
      menu.addEventListener('sk:menu:select', event => {
        const item = event.target;
        if (item.hasAttribute('data-sk-dialog-open')) {
          deleting = p;
          $('#dp-title').textContent = 'Delete ' + p.name + '?';
          $('#delete-project-dialog label code').textContent = p.name;
          $('#dp-confirm').dataset.skConfirmPhrase = p.name;
          $('#dp-confirm').value = '';
          $('#dp-confirm').dispatchEvent(new Event('input'));
        } else if (item.dataset.projectAction === 'csv') download('project.csv', [record(p)]);
        else if (item.dataset.projectAction === 'duplicate') {
          const copy = { ...p, id: uid(), key: nextKey(p.name, projects), portfolio: false,
            name: p.name.slice(0, 51) + ' (copy)', activity: ['Copied from ' + p.name] };
          if (save([...projects, copy])) location.href = projectLink('detail', copy, query());
        }
      });
      table.after(menu);
      rows.set(p.id, { node, box, menu });
    }
    function render(push = false, typing = false) {
      clearSearch.hidden = !search.value;
      showChips();
      from.max = to.value;
      to.min = from.value;
      const partialDate = from.validity.badInput || to.validity.badInput;
      const invalid = partialDate || !!(from.value && to.value && from.value > to.value);
      if (invalid) {
        selected.clear();
        partial.hidden = true;
        error.textContent = partialDate
          ? 'Complete the date or clear it before filtering.'
          : 'Due to must be on or after Due from. Change one of the dates.';
      }
      error.hidden = !invalid;
      for (const input of [from, to]) {
        if (partialDate ? input.validity.badInput : invalid) {
          input.setAttribute('aria-invalid', 'true');
          input.setAttribute('aria-describedby', error.id);
        } else {
          input.removeAttribute('aria-invalid');
          input.removeAttribute('aria-describedby');
        }
      }
      const q = search.value.trim().toLowerCase();
      const teams = selectedTeams();
      const sorted = [...projects].sort((a, b) => {
        const delta = order === 'progress' ? progress(a) - progress(b) : 0;
        return (delta || a.name.localeCompare(b.name)) * (desc ? -1 : 1);
      });
      matches = invalid ? [] : sorted.filter(p =>
        [p.name, p.key, p.owner, ...(p.reviewers || [])].some(text => text.toLowerCase().includes(q)) &&
        (!teams.length || teams.includes(p.team)) && (!risk.checked || atRisk(p)) &&
        (!from.value || due(p) >= from.value) && (!to.value || due(p) <= to.value));
      const pages = Math.ceil(matches.length / pageSize) || 1;
      page = Math.min(pages, Math.max(1, page));
      const offset = (page - 1) * pageSize;
      visible = matches.slice(offset, offset + pageSize);
      anchor = null;
      const state = query();
      sorted.forEach((p, index) => {
        const { node, menu } = rows.get(p.id);
        node.hidden = !visible.includes(p);
        const title = $('th a', node);
        const label = p.name + (p.portfolio ? ' · Q3 portfolio' : '');
        if (title.textContent !== label) title.textContent = label;
        title.href = projectLink('detail', p, state);
        $('a', menu).href = projectLink('form', p, state);
        if (body.children[index] !== node) body.insertBefore(node, body.children[index] || null);
      });
      $$('[data-sk-sort]', table).forEach((button, i) => {
        const active = order === (i ? 'progress' : 'name');
        button.closest('th').setAttribute('aria-sort', active ? (desc ? 'descending' : 'ascending') : 'none');
        $('use', button).setAttribute('href', '#sk-icon-sort-' + (active ? desc ? 'desc' : 'asc' : 'unsorted'));
      });
      const summary = invalid ? 'Fix the date range to view projects' : matches.length ? 'Showing ' + (offset + 1) + '–' + (offset + visible.length) + ' of ' + count(matches.length)
        : projects.length ? 'No matching projects' : 'No projects';
      const status = $('[data-sk-filter-status]');
      if (status.textContent !== summary) status.textContent = summary;
      // The visible count tracks each keystroke. Speak only the settled result.
      clearTimeout(announcementTimer);
      if (announcement.textContent !== summary) {
        announcementTimer = setTimeout(() => { announcement.textContent = summary; }, 250);
      }
      $('[data-project-matches]', panel).textContent = invalid ? 'Check dates' : count(matches.length);
      $('.sk-table__caption-detail', table).textContent = invalid ? summary : summary + ' sorted by ' + order + (desc ? ' descending' : ' ascending');
      $('[data-sk-page-label]').textContent = 'Page ' + page + ' of ' + pages;
      $('[data-sk-page-prev]').disabled = page === 1;
      $('[data-sk-page-next]').disabled = page === pages;
      $('[data-sk-filter-empty]').hidden = !!matches.length;
      $('[data-sk-filter-empty] .sk-empty-state__heading').textContent = invalid ? 'Check the due dates' : projects.length ? 'No projects match your filters' : 'No projects yet';
      $('[data-sk-filter-empty] .sk-empty-state__body').textContent = invalid ? 'Correct the dates or clear your filters to continue.' : projects.length ? 'Try another search or clear the active filters.' : 'Choose New project to create your first project.';
      $('[data-sk-filter-empty] .sk-empty-state__actions').hidden = !projects.length;
      $('.sk-page-header__description').textContent = count(projects.length) + ' across ' + count(new Set(projects.map(p => p.team)).size, 'team') + '.';
      $('[data-sk-export]').disabled = invalid || !matches.length;
      $('[data-project-views] button').disabled = invalid;
      selection();
      updateAddress(state, push, typing);
    }
    const record = p => ({ name: p.name, key: p.key, team: p.team, owner: p.owner, reviewers: p.reviewers || [],
      status: p.status, progress: progress(p), due: due(p) });
    $('[data-sk-export]').onclick = () => download('projects.json', matches.map(record));
    panel.addEventListener('change', event => {
      if (event.target.matches('input[type=checkbox]')) filtered();
    });
    // Keep Tab order tied to the trigger even though the panel is outside
    // the field row. Focus must not disappear behind the open panel.
    panel.addEventListener('keydown', event => {
      if (event.key !== 'Tab') return;
      const backwards = event.shiftKey && event.target === teamOptions[0];
      const forwards = !event.shiftKey && event.target.matches('[data-sk-popover-close]');
      if (!backwards && !forwards) return;
      event.preventDefault();
      $('[data-sk-popover-close]', panel).click();
      (backwards ? trigger : $('[data-sk-project-filters] [data-sk-filter-clear]')).focus();
    });
    $$('[data-sk-filter-clear]').forEach(button => button.onclick = () => {
      search.value = from.value = to.value = '';
      risk.checked = false;
      teamOptions.forEach(input => input.checked = false);
      filtered();
      if (button.closest('[data-sk-filter-empty]')) search.focus();
    });
    for (const input of [search, from, to]) {
      input.oninput = event => { if (!event.isComposing) filtered(input); };
      input.onblur = () => {
        if (editingFilter === input) updateAddress(query(), false, false);
        editingFilter = null;
      };
    }
    search.oncompositionend = () => filtered(search);
    clearSearch.onclick = () => {
      search.value = '';
      filtered();
      search.focus();
    };
    search.onkeydown = event => {
      if (event.key === 'Escape' && !event.isComposing && search.value) {
        event.preventDefault();
        clearSearch.click();
      }
    };
    $('[data-sk-page-prev]').onclick = () => { page--; render(true); };
    $('[data-sk-page-next]').onclick = () => { page++; render(true); };
    $$('[data-sk-sort]', table).forEach((button, index) => {
      button.onclick = () => {
        const next = index ? 'progress' : 'name';
        desc = order === next && !desc;
        order = next;
        page = 1;
        render(true);
        Sekura.announce($('.sk-table__caption-detail', table).textContent);
      };
    });
    all.onchange = () => { visible.forEach(p => choose(p, all.checked)); selection(); };
    allResults.onclick = () => { matches.forEach(p => choose(p, true)); selection(); all.focus(); };
    $('[data-sk-clear-selection]').onclick = () => { selected.clear(); selection(); all.focus(); };
    function remove(targets) {
      if (!targets.length || !save(projects.filter(p => !targets.includes(p)))) return;
      targets.forEach(p => { rows.get(p.id).node.remove(); selected.delete(p.id); });
      partial.hidden = true;
      render();
      search.focus();
      notify(count(targets.length) + ' deleted in this tab.', () => {
        if (save([...projects, ...targets])) {
          render();
          Sekura.announce(count(targets.length) + ' restored.');
        }
      });
    }
    $('#bulk-delete-dialog').addEventListener('sk:demo:confirm', () => remove(projects.filter(p => selected.has(p.id))));
    $('#delete-project-dialog').addEventListener('sk:demo:confirm', () => {
      if (deleting && projects.includes(deleting)) remove([deleting]);
      deleting = null;
    });
    function assign(targets, retry = false) {
      // Simulate one transient conflict on a bulk request. Retry only the failed IDs.
      const failed = targets.filter(p => !retry && targets.length > 1 && p.id === 'billing' && !p.portfolio);
      const added = targets.filter(p => !failed.includes(p) && !p.portfolio);
      added.forEach(p => p.portfolio = true);
      if (!save(projects)) {
        added.forEach(p => p.portfolio = false);
        return;
      }
      selected.clear();
      failed.forEach(p => choose(p, true));
      render();
      partial.hidden = !failed.length;
      if (failed.length) {
        $('p', partial).textContent = count(added.length) + ' added to Q3. ' + failed[0].name + ' was temporarily locked in this demo.';
        $('button', partial).onclick = () => assign(failed, true);
        $('button', partial).focus();
      } else {
        all.focus();
        notify(added.length ? count(added.length) + ' added to the Q3 portfolio.' : 'Already in the Q3 portfolio.');
      }
    }
    $('[data-sk-portfolio]').onclick = () => assign(projects.filter(p => selected.has(p.id)));

    const viewsKey = 'sk-demo-project-views';
    let views = [];
    try { views = JSON.parse(localStorage.getItem(viewsKey) || '[]'); } catch { /* Start empty. */ }
    function bookmarks() {
      const items = $('[data-project-bookmarks]');
      items.replaceChildren();
      for (const view of views) {
        const item = document.createElement('div'), open = document.createElement('a'), remove = document.createElement('button');
        item.className = 'sk-cluster sk-cluster--gap-8';
        open.className = 'sk-link';
        open.textContent = view.name;
        open.href = link('list', new URLSearchParams(view.query));
        open.onclick = event => {
          if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
          event.preventDefault();
          restore(new URLSearchParams(view.query), true);
        };
        remove.className = 'sk-button sk-button--ghost sk-button--sm';
        remove.textContent = 'Remove';
        remove.setAttribute('aria-label', 'Remove view ' + view.name);
        remove.onclick = () => {
          if (writeViews(views.filter(entry => entry !== view))) $('#view-name').focus();
        };
        item.append(open, remove);
        items.append(item);
      }
    }
    function writeViews(next) {
      try { localStorage.setItem(viewsKey, JSON.stringify(next)); }
      catch { report('Could not update saved views. Allow browser storage and try again.'); return false; }
      views = next;
      bookmarks();
      return true;
    }
    const viewName = $('#view-name');
    viewName.oninput = () => viewName.setCustomValidity('');
    $('[data-project-views] form').onsubmit = event => {
      event.preventDefault();
      const name = viewName.value.trim();
      if (!name || views.some(view => view.name === name)) {
        viewName.setCustomValidity('Enter a unique view name.');
        viewName.reportValidity();
        return;
      }
      if (writeViews([...views, { name, query: query().toString() }])) {
        viewName.value = '';
        notify('View saved on this device.');
      }
    };
    bookmarks();
    projects.forEach(makeRow);
    restore(params);
    window.addEventListener('popstate', () => restore(new URLSearchParams(location.search)));
    const scroller = $('#main');
    window.addEventListener('pagehide', () => {
      try { sessionStorage.setItem('sk-project-scroll', JSON.stringify([location.href, scroller.scrollTop, scrollY, table.scrollLeft])); } catch {}
    });
    try {
      const [address, top, y, x] = JSON.parse(sessionStorage.getItem('sk-project-scroll') || '[]');
      if (address === location.href) requestAnimationFrame(() => { scroller.scrollTop = top; scrollTo(0, y); table.scrollLeft = x; });
    } catch {}
  }

  function describe(list, fields) {
    list.replaceChildren();
    for (const [label, value] of Object.entries(fields)) {
      const group = document.createElement('div'), term = document.createElement('dt'), detail = document.createElement('dd');
      group.className = 'sk-dl__group';
      term.className = 'sk-dl__term';
      term.textContent = label;
      detail.className = 'sk-dl__detail';
      if (label === 'Project key') detail.setAttribute('data-project-key', '');
      detail.textContent = value;
      group.append(term, detail);
      list.append(group);
    }
  }
  function showItems(list, values) {
    list.replaceChildren(...values.map(text => {
      const item = document.createElement('li');
      item.textContent = text;
      return item;
    }));
  }
  function detail() {
    let p = current();
    if (!p) return missing();
    const table = $('#panel-tasks [data-sk-table]'), body = $('tbody', table), drawer = $('#task-drawer');
    const modal = $('#task-editor'), name = $('#task-editor-name'), status = $('#task-status');
    const assignee = $('#task-assignee'), date = $('#task-due'), priority = $('#task-priority');
    let inspected = null, editing = null;
    const taskButtons = new Map();
    ['Unassigned', ana, andre, priya, 'Sam Lee', lena].forEach(person => assignee.add(new Option(person)));
    document.title = p.name + ' · Projects';
    $('#main').dataset.projectId = p.id;
    $('h1').textContent = p.name;
    // Choose the linked panel before app.js creates the tab controller.
    const tablist = $('#tab-tasks').closest('[role=tablist]');
    const tabs = $$('[role=tab]', tablist);
    const linkedTab = () => tabs.find(tab => tab.getAttribute('aria-controls') === (location.hash.slice(1) || 'panel-tasks'));
    const initial = linkedTab();
    if (initial) tabs.forEach(tab => tab.setAttribute('aria-selected', String(tab === initial)));
    window.addEventListener('hashchange', () => linkedTab()?.click());
    tablist.addEventListener('sk:tabs:select', () => {
      const panel = $('[aria-selected=true]', tablist).getAttribute('aria-controls');
      if (location.hash !== '#' + panel) history.replaceState(history.state, '', '#' + panel);
    });
    $('.sk-breadcrumbs [aria-current]').textContent = p.name;
    $('.sk-breadcrumbs a').href = backToList();
    $('[data-project-edit]').href = projectLink('form', p, params);
    $('.sk-page-header__title-row .sk-badge').textContent = p.team;
    paintStatus($('.sk-page-header__title-row .sk-status'), p.status);
    function inspect(t) {
      inspected = t;
      $('#task-drawer-title').textContent = t.name;
      describe($('dl', drawer), { Status: t.status, Priority: t.priority, Assignee: t.assignee, Due: formatDate(t.due) });
    }
    function render() {
      const n = p.tasks.length, unassigned = p.tasks.filter(t => t.assignee === 'Unassigned').length;
      $('.sk-page-header__description').textContent = count(n, 'task') + ', ' + completed(p) + ' complete. Owned by ' + p.owner + ', due ' + formatDate(due(p)) + '.';
      $('.sk-status__detail').textContent = count(unassigned, 'task') + ' unassigned';
      $('#tab-tasks .sk-tabs__count').textContent = n;
      $('#tasks-caption .sk-table__caption-detail').textContent = 'Showing ' + n + ' of ' + n;
      $('[data-task-empty]').hidden = n > 0;
      table.hidden = n === 0;
      const sort = $('th[aria-sort]', table).getAttribute('aria-sort');
      const tasks = [...p.tasks];
      if (sort !== 'none') tasks.sort((a, b) => a.name.localeCompare(b.name) * (sort === 'ascending' ? 1 : -1));
      taskButtons.clear();
      body.replaceChildren(...tasks.map(t => {
        const row = clone('#task-row');
        $('th', row).textContent = t.name;
        const badge = $('.sk-badge', row);
        badge.textContent = t.priority;
        badge.className = 'sk-badge sk-badge--' + ({ Urgent: 'danger', High: 'warning' }[t.priority] || 'neutral');
        $('[data-task-assignee]', row).textContent = t.assignee;
        $('[data-task-due]', row).textContent = formatDate(t.due);
        paintStatus($('.sk-status', row), t.status);
        labelCells(row, table, 1, 4);
        $('button span', row).textContent = ' ' + t.name;
        taskButtons.set(t, $('button', row));
        $('button', row).onclick = () => inspect(t);
        return row;
      }));
      const reviewers = p.reviewers || [];
      describe($('#panel-details dl'), {
        'Project key': p.key, Owner: p.owner, Reviewers: reviewers.join(', ') || 'None',
        Team: p.team, Portfolio: p.portfolio ? 'Q3' : 'None',
        Start: formatDate(p.startDate), Due: formatDate(due(p)), 'Target length': count(p.targetDays, 'working day'),
        Progress: completed(p) + ' of ' + count(n, 'task') + ' complete (' + progress(p) + '%)',
        Visibility: p.visibility === 'workspace' ? 'Everyone on the team' : 'Private',
        Notifications: p.notify.join(', ') || 'None', Labels: p.labels.join(', ') || 'None',
        Summary: p.summary || 'No summary'
      });
      const assignees = new Set(p.tasks.map(t => t.assignee).filter(name => name !== 'Unassigned'));
      const people = new Set([p.owner, ...reviewers, ...assignees]);
      showItems($('#panel-people ul'), [...people].map(name => {
        const roles = [name === p.owner && 'Owner', reviewers.includes(name) && 'Reviewer', assignees.has(name) && 'Assignee'];
        return name + ' · ' + roles.filter(Boolean).join(', ');
      }));
      showItems($('#panel-activity ol'), p.activity.length ? p.activity : ['No local changes to this project yet.']);
    }
    function change(tasks, event) {
      const next = { ...p, tasks, activity: [event, ...p.activity] };
      if (!save(projects.map(item => item === p ? next : item))) return false;
      p = next;
      render();
      return true;
    }
    function edit(existing) {
      editing = existing;
      const draft = editing || task('');
      $('#task-editor-title').textContent = editing ? 'Edit task' : 'Add task';
      name.value = draft.name;
      name.setCustomValidity('');
      priority.value = draft.priority;
      assignee.value = draft.assignee;
      status.value = draft.status;
      date.value = draft.due;
    }
    // The task drawer makes its siblings inert. Close it before opening
    // the editor, then return to the same task after saving or cancelling.
    drawer.addEventListener('sk:drawer:close', () => taskButtons.get(inspected)?.focus());
    for (const button of [ $('[data-sk-task-add]'), $('[data-sk-task-edit]') ]) {
      button.dataset.skDialogOpen = modal.id;
      button.onclick = () => {
        if (!drawer.hidden) $('[data-sk-drawer-close]', drawer).click();
        edit(button.hasAttribute('data-sk-task-edit') ? inspected : null);
      };
    }
    modal.addEventListener('sk:dialog:close', () => {
      if (!editing) return;
      const trigger = taskButtons.get(inspected);
      trigger?.focus();
      trigger?.click();
    });
    name.oninput = () => name.setCustomValidity(name.value.trim() ? '' : 'Enter a task name.');
    $('form', modal).onsubmit = event => {
      event.preventDefault();
      const next = task(name.value.trim(), priority.value, assignee.value, date.value, status.value);
      const tasks = editing ? p.tasks.map(t => t === editing ? next : t) : [...p.tasks, next];
      if (!change(tasks, (editing ? 'Edited ' : 'Added ') + next.name)) return;
      if (editing) inspect(next);
      else $('#tab-tasks').click();
      modal.close();
      Sekura.announce('Task saved.');
    };
    $('[data-sk-task-delete]').onclick = () => {
      const removed = inspected, at = p.tasks.indexOf(removed);
      if (at < 0 || !change(p.tasks.filter(t => t !== removed), 'Deleted ' + removed.name)) return;
      $('[data-sk-drawer-close]', drawer).click();
      inspected = null;
      $('[data-sk-task-add]').focus();
      notify(removed.name + ' deleted.', () => {
        const tasks = [...p.tasks];
        tasks.splice(at, 0, removed);
        if (change(tasks, 'Restored ' + removed.name)) Sekura.announce('Task restored.');
      });
    };
    async function copyLink() {
      const url = new URL(projectLink('detail', p), location.href);
      try { await navigator.clipboard.writeText(url.href); notify('Project link copied. Local changes stay in this tab.'); }
      catch { report('Copy this link manually. ' + url.href); }
    }
    $('[data-sk-copy-link]').onclick = copyLink;
    $('#share-menu').addEventListener('sk:menu:select', event => {
      const action = event.detail.value;
      if (action === 'copy-link') void copyLink();
      if (action === 'export-csv' || action === 'export-json') download('tasks.' + action.slice(7), p.tasks);
    });
    try {
      const recent = JSON.parse(sessionStorage.getItem('sk-recent-projects') || '[]');
      sessionStorage.setItem('sk-recent-projects', JSON.stringify([p.id, ...recent.filter(id => id !== p.id)].slice(0, 3)));
    } catch {}
    render();
  }

  function dashboard() {
    const risks = projects.filter(atRisk), alert = $('.sk-alert--warning');
    alert.hidden = !risks.length;
    $('.sk-alert__dismiss', alert).onclick = () => {
      alert.hidden = true;
      $('.docs-metrics').focus();
    };
    $('.sk-alert__title', alert).textContent = count(risks.length) + ' need' + (risks.length === 1 ? 's' : '') + ' attention';
    $('.sk-alert__body', alert).textContent = new Intl.ListFormat('en').format(risks.map(p => p.name)) +
      (risks.length === 1 ? ' is' : ' are') + ' at risk or behind schedule.';
    $('.sk-button__label', alert).textContent = risks.length === 2 ? 'Review both projects' : 'Review ' + count(risks.length);
    $('#m-projects + .sk-stat__value').textContent = projects.length;
    $('#m-review + .sk-stat__value').textContent = projects.flatMap(p => p.tasks).filter(t => t.status === 'In review').length;
    $('#m-risk + .sk-stat__value').textContent = risks.length;
    // Historical completions include archived tasks. Each bucket drives the
    // summary, chart, accessible description and table for the selected range.
    const history = {
      '24h': ['24 hours', ['00', '04', '08', '12', '16', '20'], [0, 1, 2, 4, 3, 2]],
      '7d': ['7 days', ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], [42, 51, 46, 34, 59, 18, 12]],
      '30d': ['30 days', ['1–5', '6–10', '11–15', '16–20', '21–25', '26–30'], [131, 146, 174, 166, 159, 169]]
    };
    function chart(value) {
      const [range, labels, values] = history[value];
      const sum = values.reduce((total, n) => total + n, 0);
      $('#m-completed').textContent = 'Completed in ' + range;
      $('#m-completed + .sk-stat__value').textContent = sum;
      $('#chart-caption').textContent = count(sum, 'task') + ' completed over ' + range + ', including archived tasks. ' +
        (value === '24h' ? 'Bars show four-hour intervals.' : value === '30d' ? 'Bars show five-day intervals.' : 'Bars show one day each.');
      $('#volume-table caption').textContent = 'Tasks completed in ' + range;
      const table = $('#volume-table tbody'), bars = $('.demo-chart');
      table.replaceChildren();
      bars.replaceChildren();
      values.forEach((amount, index) => {
        const bar = document.createElement('span'), fill = document.createElement('span'), label = document.createElement('span');
        bar.className = 'demo-chart__bar';
        fill.className = 'demo-chart__fill';
        fill.style.blockSize = 80 * amount / Math.max(...values) + '%';
        label.className = 'demo-chart__label';
        label.textContent = labels[index];
        bar.title = labels[index] + ' · ' + count(amount, 'task');
        bar.append(fill, label);
        bars.appendChild(bar);
        const row = table.insertRow(), heading = document.createElement('th');
        heading.scope = 'row';
        heading.textContent = value === '24h' ? labels[index] + ':00' : value === '30d' ? 'Days ' + labels[index] : labels[index];
        row.appendChild(heading);
        const cell = row.insertCell();
        cell.className = 'sk-table__cell--numeric';
        cell.textContent = amount;
      });
    }
    chart('7d');
    $('[aria-label="Time range"]').addEventListener('sk:segmented:change', event => chart(event.detail.value));
    const toggle = $('[data-sk-toggle-target="#volume-table"]');
    toggle.onclick = () => toggle.textContent = $('#volume-table').hidden ? 'Hide data table' : 'Show data table';

    const cards = $('[data-project-cards]');
    const entries = [...projects].reverse().sort((a, b) => Number(atRisk(b)) - Number(atRisk(a)));
    if (!entries.length) cards.textContent = 'No projects yet. Choose New project to begin.';
    entries.slice(0, 3).forEach(p => {
      const card = clone('#dashboard-card');
      const a = $('a', card);
      a.textContent = p.name;
      a.href = projectLink('detail', p);
      $('.sk-field__hint', card).textContent = p.summary || p.team;
      const track = $('[role=progressbar]', card);
      track.setAttribute('aria-label', p.name + ' completion');
      track.setAttribute('aria-valuenow', progress(p));
      $('.sk-progress__fill', card).style.inlineSize = progress(p) + '%';
      $('[data-project-due]', card).textContent = progress(p) + '% complete · Due ' + formatDate(due(p));
      cards.appendChild(card);
    });
    let recent = [];
    try { recent = JSON.parse(sessionStorage.getItem('sk-recent-projects') || '[]'); } catch {}
    const visited = recent.map(id => entries.find(p => p.id === id)).filter(Boolean);
    $('[data-project-recent]').hidden = !visited.length;
    for (const p of visited) {
      const item = document.createElement('li'), a = document.createElement('a');
      item.className = 'sk-activity-list__item';
      a.className = 'sk-link sk-activity-list__title';
      a.href = projectLink('detail', p);
      a.textContent = p.name;
      item.append(a, ' · ' + p.team);
      $('[data-project-recent] ul').append(item);
    }
    const health = $('[data-project-health]');
    for (const p of entries) {
      const line = document.createElement('div'), a = document.createElement('a'), badge = document.createElement('span');
      line.className = 'sk-cluster sk-cluster--gap-8';
      a.className = 'sk-link sk-link--quiet';
      a.href = projectLink('detail', p);
      a.textContent = p.name;
      badge.className = 'sk-status sk-status--' + (tones[p.status] || 'neutral');
      const dot = document.createElement('span');
      dot.className = 'sk-status__dot';
      dot.setAttribute('aria-hidden', 'true');
      badge.append(dot, p.status);
      line.append(a, badge);
      health.appendChild(line);
    }
    if (!entries.length) health.textContent = 'No projects to review.';
    const changes = entries.flatMap(p => p.activity.length ? [p.name + ' · ' + p.activity[0]] : []);
    showItems($('#activity ol'), changes.length ? changes.slice(0, 4) : ['Updates will appear here when you edit a project or task.']);
  }

  if ($('#project-table')) list();
  if ($('#project-name')) form();
  if ($('#task-drawer')) detail();
  if ($('#volume-table')) dashboard();
  window.addEventListener('pageshow', event => {
    if (event.persisted && !$('#project-name') && JSON.stringify(readProjects()) !== JSON.stringify(projects)) location.reload();
  });
})();
