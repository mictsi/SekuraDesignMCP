// Local application behavior for the live examples. The copied recipes and
// global documentation controls are outside this root.
(() => {
  const root = document.querySelector('[data-docs-component-preview]');
  const id = root?.dataset.docsComponentPreview;
  if (!id) return;
  const find = selector => root.querySelector(selector);
  const projects = ['Accessibility audit', 'Billing overhaul', 'Design system rollout',
    'Help centre refresh', 'Mobile onboarding', 'Website redesign'];

  function element(tag, classes, text) {
    const node = document.createElement(tag);
    node.className = classes;
    if (text) node.textContent = text;
    return node;
  }
  function projectList(items) {
    const list = element('ul', 'sk-stack sk-stack--divided sk-stack--gap-8');
    list.setAttribute('aria-label', 'Example projects');
    for (const project of items) list.append(element('li', '', project));
    return list;
  }
  function button(label, action) {
    const control = element('button', 'sk-button sk-button--secondary sk-button--sm', label);
    control.type = 'button';
    control.onclick = action;
    return control;
  }

  // Host outcomes for the docs only. Copied component markup stays independent
  // of these records, links and the sample editor.
  function actionPreview() {
    const message = document.createElement('p');
    message.setAttribute('role', 'status');
    message.className = 'docs-action-result';
    const restore = document.createElement('button');
    restore.type = 'button';
    restore.hidden = true;
    restore.className = 'sk-button sk-button--secondary';
    if (id === 'button') {
      find('[data-action=save]').parentElement.after(message, restore);
    } else {
      root.append(message, restore);
    }

    function download(name, records) {
      // Only fixed sample values go into CSV. User-entered templates are JSON.
      const csv = name.endsWith('.csv');
      const data = csv ? ['id,name', ...records.map(r => r.id + ',' + r.name)].join('\r\n') : JSON.stringify(records, null, 2);
      const url = URL.createObjectURL(new Blob([data], { type: csv ? 'text/csv' : 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      message.textContent = 'Started download of ' + name + '.';
    }

    if (id === 'split-button') {
      const group = find('.sk-split-button');
      const label = document.createElement('label');
      label.className = 'sk-field';
      label.textContent = 'Project name';
      const name = document.createElement('input');
      name.className = 'sk-input';
      name.required = true;
      name.maxLength = 80;
      name.defaultValue = 'Website redesign';
      label.append(name);
      root.prepend(label);
      function save(action) {
        name.setCustomValidity(name.value.trim() ? '' : 'Enter a project name.');
        if (!name.reportValidity()) return;
        if (action === 'save-template') {
          download('template.json', { name: name.value.trim() });
          return;
        }
        name.defaultValue = name.value = name.value.trim();
        message.textContent = 'Saved “' + name.value + '” in this preview.';
        if (action === 'save-close') {
          group.hidden = label.hidden = true;
          restore.textContent = 'Reopen editor';
          restore.hidden = false;
          restore.focus();
        }
      }
      name.addEventListener('input', () => name.setCustomValidity(''));
      find('[data-action="save-close"]').addEventListener('click', () => save('save-close'));
      root.addEventListener('sk:menu:select', event => save(event.detail.value));
      restore.addEventListener('click', () => {
        group.hidden = label.hidden = false;
        restore.hidden = true;
        name.value = name.defaultValue;
        name.focus();
      });
      return;
    }

    const multiple = id === 'button';
    const records = multiple ? Array.from({ length: 12 }, (_, i) => ({ id: i + 1, name: 'Record ' + (i + 1) }))
      : [{ id: 1, name: 'Website redesign' }];
    const controls = multiple ? find('[data-action=save]').parentElement : find('#row-actions-trigger, .sk-button-group');
    const first = find('button');
    const target = multiple ? '12 records' : records[0].name;
    if (!multiple) message.textContent = target;
    let removed = [];
    let saveTimer;
    restore.textContent = 'Undo deletion';
    restore.addEventListener('click', () => {
      records.unshift(...removed);
      removed = [];
      controls.hidden = false;
      restore.hidden = true;
      message.textContent = target + ' restored.';
      first.focus();
    });
    function act(action) {
      switch (action) {
        case 'edit-project':
          location.href = 'example-form.html?project=website';
          break;
        case 'duplicate-project':
          records.push({ id: records.length + 1, name: target + ' (copy ' + records.length + ')' });
          message.textContent = 'Created ' + records.at(-1).name + '. Export includes all ' + records.length + ' projects.';
          break;
        case 'export-csv':
        case 'export-json':
          download((multiple ? 'records' : 'projects') + (action === 'export-json' ? '.json' : '.csv'), records);
          break;
        case 'delete':
        case 'delete-project':
          clearTimeout(saveTimer);
          first.removeAttribute('aria-busy');
          first.querySelector('.sk-button__spinner')?.remove();
          removed = records.splice(0, multiple ? records.length : 1);
          controls.hidden = true;
          message.textContent = target + ' deleted from this preview.';
          restore.hidden = false;
          restore.focus();
          break;
        case 'save': {
          if (first.hasAttribute('aria-busy')) return;
          first.setAttribute('aria-busy', 'true');
          const spinner = document.createElement('span');
          spinner.className = 'sk-button__spinner';
          spinner.setAttribute('aria-hidden', 'true');
          first.prepend(spinner);
          message.textContent = 'Saving changes.';
          saveTimer = setTimeout(() => {
            spinner.remove();
            first.removeAttribute('aria-busy');
            message.textContent = 'Saved ' + records.length + ' records in this preview.';
          }, 350);
          break;
        }
      }
    }
    root.addEventListener('click', event => {
      const button = event.target.closest('[data-action]');
      if (button) act(button.dataset.action);
    });
    root.addEventListener('sk:menu:select', event => act(event.detail.value));
    root.addEventListener('sk:segmented:change', event => {
      message.textContent = target + ' · ' + event.detail.value + ' view';
    });
  }

  function pagination() {
    const nav = find('nav');
    const links = [...nav.querySelectorAll('.sk-pagination__page')];
    const results = projectList([]);
    nav.before(results);
    function url(page) {
      const target = new URL(location.href);
      target.searchParams.set('page', page);
      return target;
    }
    function render() {
      const page = Number(new URL(location.href).searchParams.get('page'));
      const current = Number.isInteger(page) && page >= 1 && page <= links.length ? page : 2;
      const start = (current - 1) * 2;
      results.replaceChildren(...projects.slice(start, start + 2).map(name => element('li', '', name)));
      find('.sk-pagination__status').textContent = 'Showing ' + (start + 1) + '–' + (start + 2) + ' of ' + projects.length + ' projects';
      links.forEach((link, index) => {
        link.href = url(index + 1);
        const active = index + 1 === current;
        if (active) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
        link.querySelector('span').textContent = active ? 'Current page, page ' : 'Go to page ';
      });
      for (const control of nav.querySelectorAll('[rel]')) {
        const target = current + (control.rel === 'prev' ? -1 : 1);
        if (target < 1 || target > links.length) {
          control.tabIndex = 0;
          control.setAttribute('role', 'link');
          control.setAttribute('aria-disabled', 'true');
          control.removeAttribute('href');
        } else {
          control.href = url(target);
          control.removeAttribute('aria-disabled');
          control.removeAttribute('role');
          control.removeAttribute('tabindex');
        }
      }
    }
    nav.onclick = event => {
      const link = event.target.closest('a[href]');
      if (!link || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      if (link.getAttribute('aria-current')) return;
      history.pushState(history.state, '', link.href);
      render();
    };
    window.addEventListener('popstate', render);
    render();
  }

  function formField() {
    for (const input of [find('#hostname'), find('#reminder')]) {
      const error = find('#' + input.id + '-error');
      function validate() {
        const valid = input.validity.valid;
        error.hidden = valid;
        input.closest('.sk-field').toggleAttribute('data-invalid', !valid);
        if (valid) input.removeAttribute('aria-invalid');
        else input.setAttribute('aria-invalid', 'true');
        input.setAttribute('aria-describedby', input.id + '-hint' + (valid ? '' : ' ' + error.id));
      }
      input.onblur = validate;
      input.oninput = () => { if (!error.hidden) validate(); };
    }
  }

  function stack() {
    const form = find('#stack-project'), result = find('#stack-result');
    const fields = [find('#stack-name'), find('#stack-owner')];
    for (const field of fields) {
      field.oninput = () => {
        field.setCustomValidity(field.value.trim() ? '' : 'Enter a value.');
        result.textContent = 'Unsaved changes.';
      };
    }
    form.onsubmit = event => {
      event.preventDefault();
      for (const field of fields) field.defaultValue = field.value = field.value.trim();
      result.textContent = 'Saved ' + fields[0].value + ' for ' + fields[1].value + ' in this example.';
    };
    form.onreset = () => {
      for (const field of fields) field.setCustomValidity('');
      result.textContent = 'Restored the last saved values.';
    };
  }

  function alertPreview() {
    root.classList.add('sk-stack', 'sk-stack--gap-16');
    const notice = find('.sk-alert--warning'), check = notice.querySelector('button');
    const message = notice.querySelector('.sk-alert__body');
    message.setAttribute('role', 'status');
    check.onclick = () => {
      const complete = notice.classList.toggle('sk-alert--success');
      notice.classList.toggle('sk-alert--warning', !complete);
      notice.querySelector('use').setAttribute('href', complete ? '#sk-icon-check-circle' : '#sk-icon-warning');
      notice.querySelector('h2').textContent = complete ? 'Invitations accepted' : 'Invitations not yet accepted';
      message.textContent = complete ? 'Both people joined the team. You can now assign them work.' : 'Two invitations are pending.';
      check.textContent = complete ? 'Reset example' : 'Check again';
    };
    find('.sk-alert__dismiss').onclick = () => {
      find('.sk-alert--danger').hidden = true;
      check.focus();
    };
  }

  function toast() {
    const region = find('.sk-toast-region'), sample = find('.sk-toast');
    sample.remove();
    const toaster = Sekura.createToaster(region);
    const status = element('p', 'sk-field__hint');
    status.setAttribute('role', 'status');
    const replay = button('Show notification again', show);
    const controls = element('div', 'sk-cluster sk-cluster--gap-8');
    controls.append(status, replay);
    root.classList.add('sk-stack', 'sk-stack--gap-16');
    root.prepend(controls);
    let dismiss;
    function show() {
      dismiss?.();
      status.textContent = '5 of 6 example projects remain.';
      replay.textContent = 'Show notification again';
      dismiss = toaster.show(sample.querySelector('p').textContent, {
        duration: 0,
        render: () => sample.cloneNode(true),
        action: { label: 'Undo', onAction() {
          status.textContent = 'Website redesign restored. All six projects are available.';
          replay.textContent = 'Delete example project';
        } }
      });
    }
    region.addEventListener('focus', () => replay.focus());
    window.addEventListener('pagehide', event => { if (!event.persisted) toaster.destroy(); });
    show();
  }

  function emptyState() {
    const panel = find('.sk-empty-state'), status = find('[role=status]');
    const clear = panel.querySelector('button');
    const results = element('div', 'sk-stack sk-stack--gap-16');
    const reset = button('Restore filters', () => toggle(false));
    results.append(projectList(projects), reset);
    results.hidden = true;
    root.append(results);
    function toggle(show) {
      results.hidden = !show;
      panel.hidden = show;
      status.textContent = show ? 'Filters cleared. Six projects.' : 'No results for roadmap in the Product team.';
      (show ? reset : clear).focus();
    }
    clear.onclick = () => toggle(true);
  }

  function loading() {
    const panel = find('.sk-loading'), slow = find('[data-slow-notice]'), status = find('[role=status]');
    const cancel = slow.querySelector('button');
    const result = element('div', 'sk-stack sk-stack--gap-12');
    const restart = button('Load again', () => start(true));
    result.hidden = true;
    root.append(result);
    let delayed, done;
    function finish(cancelled) {
      clearTimeout(delayed);
      clearTimeout(done);
      const focus = panel.contains(document.activeElement);
      panel.setAttribute('aria-busy', 'false');
      panel.hidden = true;
      status.textContent = cancelled ? 'Loading cancelled.' : 'Six projects loaded.';
      result.replaceChildren(cancelled ? element('p', 'sk-field__hint', status.textContent) : projectList(projects), restart);
      result.hidden = false;
      if (focus) restart.focus();
    }
    function start(moveFocus) {
      result.hidden = true;
      panel.hidden = false;
      slow.hidden = true;
      panel.setAttribute('aria-busy', 'true');
      status.textContent = 'Loading projects';
      if (moveFocus) { panel.tabIndex = -1; panel.focus(); }
      delayed = setTimeout(() => { slow.hidden = false; status.textContent = slow.querySelector('p').textContent; }, 5000);
      done = setTimeout(() => finish(false), 9000);
    }
    cancel.onclick = () => finish(true);
    start(false);
  }

  function errorBoundary() {
    const panel = find('.sk-error-boundary'), retry = panel.querySelector('button');
    const result = element('div', 'sk-stack sk-stack--gap-12');
    const reset = button('Reset example', () => {
      result.hidden = true;
      panel.hidden = false;
      retry.focus();
    });
    result.append(element('h3', 'sk-card__title', 'Recent activity'),
      element('p', '', 'Ana completed the design review. Andre added a task.'), reset);
    result.hidden = true;
    root.append(result);
    retry.onclick = () => {
      panel.hidden = true;
      result.hidden = false;
      result.firstChild.tabIndex = -1;
      result.firstChild.focus();
    };
  }

  switch (id) {
    case 'button':
    case 'button-group':
    case 'menu':
    case 'split-button': actionPreview(); break;
    case 'pagination': pagination(); break;
    case 'command-palette':
      find('[data-sk-command-palette]').addEventListener('sk:command-palette:select', event => {
        if (event.detail.id === 'projects') location.href = 'example-list.html';
        if (event.detail.id === 'settings') location.href = 'example-settings.html';
      });
      break;
    case 'form-field': formField(); break;
    case 'stack': stack(); break;
    case 'alert': alertPreview(); break;
    case 'toast': toast(); break;
    case 'empty-state': emptyState(); break;
    case 'loading-screen': loading(); break;
    case 'error-boundary': errorBoundary(); break;
  }
})();
