/* Deterministic local application state for the worked examples. No remote writes. */
(function () {
  'use strict';
  var $ = function (s, root) { return (root || document).querySelector(s); };
  var $$ = function (s, root) { return Array.from((root || document).querySelectorAll(s)); };
  function tell(message, undo) { window.sekuraToast({ message: message, intent: 'success', action: undo ? { label: 'Undo', onClick: undo } : null }); }
  function account() {
    var open = $('[data-sk-reset-open]');
    if (open) {
      open.dataset.skDialogOpen = 'password-reset';
      const reset = $('[data-sk-reset-form]'), status = $('[data-sk-reset-status]');
      reset.oninput = () => { status.textContent = ''; };
      $('#password-reset').addEventListener('close', () => { reset.reset(); status.textContent = ''; });
      reset.onsubmit = function (event) { event.preventDefault(); status.textContent = 'If an account exists, reset instructions would be sent. This demo sends no email.'; };
    }
    var photo = $('[data-sk-photo-open]');
    if (photo) {
      const input = $('#profile-photo'), avatar = $('#profile .sk-avatar'), message = $('[data-sk-photo-status]');
      let pending;
      photo.onclick = function () { input.click(); };
      input.onchange = function () {
        const file = input.files[0];
        if (!file) return;
        input.value = '';
        pending?.remove();
        pending = null;
        if (!file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) {
          message.textContent = 'Choose an image up to 5 MB.';
          return;
        }
        // Keep the last working preview until the browser has read this image.
        const img = new Image();
        img.alt = '';
        img.hidden = true;
        pending = img;
        avatar.appendChild(img);
        message.textContent = 'Loading photo preview…';
        img.onload = img.onerror = function () {
          URL.revokeObjectURL(img.src);
          if (img !== pending) return;
          pending = null;
          if (!img.naturalWidth) {
            img.remove();
            message.textContent = 'Could not load this image. Choose a different photo.';
            return;
          }
          img.hidden = false;
          avatar.replaceChildren(img);
          message.textContent = 'Photo preview updated for this page.';
        };
        img.src = URL.createObjectURL(file);
      };
    }
  }
  function settingsNavigation() {
    var nav = $('[data-sk-settings-nav]');
    if (!nav) return;
    var links = $$('a[href^="#"]', nav);
    var sections = links.map(function (link) { return document.getElementById(link.hash.slice(1)); }).filter(Boolean);
    function mark(id) { links.forEach(function (link) { if (link.hash === '#' + id) link.setAttribute('aria-current', 'location'); else link.removeAttribute('aria-current'); }); }
    function fromHash() { var id = location.hash.slice(1); if (sections.some(function (section) { return section.id === id; })) mark(id); }
    nav.addEventListener('click', function (event) { var link = event.target.closest('a[href^="#"]'); if (link) mark(link.hash.slice(1)); });
    window.addEventListener('hashchange', fromHash);
    fromHash();
    // A previous section can still intersect above the destination because
    // anchors reserve room for the sticky header. Track section starts instead.
    var root = $('.sk-app-shell__main');
    var frame = 0;
    function update() {
      frame = 0;
      var top = root.getBoundingClientRect().top;
      var last = sections[0];
      var target = sections.find(function (section) { return '#' + section.id === location.hash; });
      var offset = target ? parseFloat(getComputedStyle(target).scrollMarginBlockStart) : 0;
      sections.forEach(function (section) {
        if (section.getBoundingClientRect().top <= top + offset + 2) last = section;
      });
      if (root.scrollHeight - root.clientHeight - root.scrollTop < 2) {
        last = target && target.getBoundingClientRect().top >= top - 2 ? target : sections[sections.length - 1];
      }
      if (last) mark(last.id);
    }
    function queue() { if (!frame) frame = requestAnimationFrame(update); }
    root.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    window.addEventListener('pageshow', queue);
  }
  function workbench() {
    var preview = $('[data-sk-bench-preview]');
    if (!preview) return;
    var filterForm = $('[data-sk-alignment-filters]'), compareForm = $('[data-sk-alignment-compare]');
    var runs = $$('[data-bench-runs] tr').map(function (row) {
      return { row: row, id: row.cells[0].textContent, project: row.cells[1].textContent, target: row.cells[2].textContent, date: row.cells[3].textContent, passed: Number(row.cells[4].textContent) };
    });
    if (filterForm) {
      filterForm.addEventListener('submit', function (event) {
        event.preventDefault();
        var data = new FormData(filterForm);
        var project = data.get('project').trim(), query = data.get('query').trim().toLowerCase(), from = data.get('from');
        var matches = runs.filter(function (run) {
          var show = (!project || run.project === project) && run.date >= from && (run.id + ' ' + run.target).toLowerCase().includes(query);
          run.row.hidden = !show;
          return show;
        });
        $('[data-sk-alignment-filter-state]').textContent = matches.length
          ? matches.length + ' of ' + runs.length + ' runs for ' + (project || 'all projects') + '.'
          : 'No matching runs. Change the filters or choose Reset.';
      });
      filterForm.addEventListener('reset', function () {
        runs.forEach(function (run) { run.row.hidden = false; });
        $('[data-sk-alignment-filter-state]').textContent = 'No filters applied.';
      });
    }
    if (compareForm) {
      compareForm.addEventListener('submit', function (event) {
        event.preventDefault();
        var data = new FormData(compareForm);
        var first = runs.find(function (run) { return run.id === data.get('baseline').trim(); });
        var last = runs.find(function (run) { return run.id === data.get('candidate').trim(); });
        var result = $('[data-sk-alignment-compare-state]');
        if (!first || !last) result.textContent = 'Use run IDs from the local history.';
        else if (first.project !== last.project) result.textContent = 'Choose two runs from the same project.';
        else if (first.date >= last.date) result.textContent = 'Choose a candidate later than the baseline.';
        else {
          var change = last.passed - first.passed;
          result.textContent = first.id + ' → ' + last.id + ' · ' + first.passed + ' → ' + last.passed + ' passed (' + (change > 0 ? '+' : '') + change + ').';
        }
      });
      compareForm.addEventListener('reset', function () { $('[data-sk-alignment-compare-state]').textContent = 'No comparison selected.'; });
    }
    // These providers are explicit local simulations. Controllers own the UI lifecycle.
    var owned = [];
    function delayed(signal, produce) {
      return new Promise(function (resolve, reject) {
        if (signal.aborted) { reject(new DOMException('Cancelled', 'AbortError')); return; }
        var abort = function () { clearTimeout(timer); reject(new DOMException('Cancelled', 'AbortError')); };
        var timer = setTimeout(function () { signal.removeEventListener('abort', abort); try { resolve(produce()); } catch (error) { reject(error); } }, 450);
        signal.addEventListener('abort', abort, { once: true });
      });
    }
    if ($('#bench-tags')) {
      owned.push(Sekura.createCombobox($('#bench-tags'), $('#bench-tags-list'), { multiple: true, allowCustom: true, onChange: function (values) { $('#bench-tags-state').textContent = values.length ? 'Selected: ' + values.join(', ') : 'No tags selected.'; } }));
      owned.push(Sekura.createCombobox($('#bench-async'), $('#bench-async-list'), { displayLabel: true, loadOptions: function (query, signal) {
        return delayed(signal, function () { if (query === 'error') throw new Error('Example failure'); return [{ value: 'ana', label: 'Ana Silva' }, { value: 'andre', label: 'Andre Kim' }, { value: 'sam', label: 'Sam Taylor' }].filter(function (item) { return item.label.toLowerCase().includes(query.toLowerCase()); }); });
      }, onChange: function (values) { $('#bench-async-state').textContent = values.length ? 'Contributor ID: ' + values[0] : 'No contributor selected.'; } }));
      var tree = $('#bench-tree');
      owned.push(Sekura.createTree(tree, { loadChildren: function (item, signal) {
        return delayed(signal, function () {
          if ($('#bench-tree-fail').checked) { $('#bench-tree-fail').checked = false; throw new Error('Example failure'); }
          return ['Read documents', 'Edit documents', 'Manage settings'].map(function (label, index) {
            var node = document.createElement('li'); node.className = 'sk-tree__item'; node.setAttribute('role', 'treeitem'); node.dataset.value = 'scope-' + index;
            var row = document.createElement('span'); row.className = 'sk-tree__row'; var text = document.createElement('span'); text.className = 'sk-tree__label'; text.textContent = label; row.appendChild(text); node.appendChild(row); return node;
          });
        });
      } }));
      tree.addEventListener('sk:tree:select', function () { var names = $$('[role=treeitem][aria-checked=true]', tree).filter(function (node) { return !node.querySelector('[role=group]'); }).map(function (node) { return node.querySelector('.sk-tree__label').textContent; }); $('#bench-tree-state').textContent = names.length ? 'Selected: ' + names.join(', ') : 'No permissions selected.'; });
      var palette = Sekura.createCommandPalette($('#bench-palette'), { shortcut: false, sources: [function (query, signal) {
        return delayed(signal, function () { if (query === 'error') throw new Error('Example failure'); var scoped = query.startsWith('>'); var term = (scoped ? query.slice(1) : query).trim().toLowerCase(); return [{ id: 'open', label: 'Open handbook', group: 'Navigation' }, { id: 'create', label: 'Create document', group: 'Actions' }, { id: 'archive', label: 'Archive document', group: 'Actions', disabled: true }].filter(function (item) { return (!scoped || item.group === 'Actions') && item.label.toLowerCase().includes(term); }); });
      }], onSelect: function (item, id) { $('#bench-palette-state').textContent = 'Selected command: ' + id + '. This example does not execute a server action.'; } });
      owned.push(palette); $('#bench-palette-open').onclick = palette.show;
      window.addEventListener('pagehide', function (event) { if (!event.persisted) owned.forEach(function (controller) { controller.destroy(); }); }, { once: true });
    }
    $('[data-sk-bench-theme]').onchange = function (event) { preview.dataset.skTheme = event.target.value; };
    $('[data-sk-bench-density]').onchange = function (event) { preview.dataset.skDensity = event.target.value; };
    $('[data-sk-bench-long]').onchange = function (event) { $$('[data-sk-bench-button]').forEach(function (button) { button.textContent = event.target.checked ? 'Save all changes to this project and notify the assigned team' : 'Save changes'; }); };
    $$('[data-sk-bench-button]', preview).forEach(function (button) {
      button.onclick = function () {
        var row = button.closest('[data-sk-size-row]');
        var help = $('[data-sk-state-help]', row.parentElement);
        if ($('[data-sk-bench-state]').value === 'invalid') {
          $('input', row).focus();
          return;
        }
        help.textContent = 'Saved in this preview. ' + $('input', row).value + ' · ' + $('select', row).value + ' · Target ' + $('[data-sk-number]', row).value + '.';
      };
    });
    $('[data-sk-bench-state]').onchange = function (event) {
      var state = event.target.value;
      $$('input, select, button', preview).forEach(function (control) {
        control.disabled = state === 'disabled' || state === 'busy' || (state === 'readonly' && (control.tagName === 'SELECT' || control.tagName === 'BUTTON')); control.readOnly = state === 'readonly';
        control.removeAttribute('aria-busy'); control.removeAttribute('aria-invalid');
        if (state === 'busy' && control.hasAttribute('data-sk-bench-button')) control.setAttribute('aria-busy', 'true');
        if (state === 'invalid' && control.tagName !== 'BUTTON') control.setAttribute('aria-invalid', 'true');
      });
      $$('[data-sk-state-help]', preview).forEach(function (help) {
        help.className = state === 'invalid' ? 'sk-field__error' : 'sk-field__hint';
        help.textContent = state === 'disabled' ? 'Unavailable. Your role cannot edit this project.' : state === 'invalid' ? 'This example shows invalid values. Choose Rest to clear the errors.' : state === 'busy' ? 'Saving. Activation is temporarily blocked.' : state === 'readonly' ? 'Read only. Review these saved values.' : 'Use Tab to inspect focus. Controls share the same target height.';
      });
    };
    var save = $('[data-sk-action-save]'), cancel = $('[data-sk-action-cancel]'), retry = $('[data-sk-action-retry]'), status = $('[data-sk-action-status]');
    var version = 0, operation = null;
    function run() {
      if (operation) return;
      var controller = new AbortController(); operation = controller;
      save.setAttribute('aria-busy', 'true'); cancel.disabled = false; retry.hidden = true; status.textContent = 'Saving version ' + (version + 1) + '…';
      var timer = setTimeout(function () {
        if (controller.signal.aborted) return;
        operation = null; save.removeAttribute('aria-busy'); cancel.disabled = true;
        if ($('[data-sk-fail-next]').checked) {
          $('[data-sk-fail-next]').checked = false; retry.hidden = false;
          status.textContent = 'Save failed. Version ' + version + ' is unchanged. Retry when ready.';
        } else {
          var previous = version; version++; status.textContent = 'Saved version ' + version + '.';
          tell('Changes saved.', function () { version = previous; status.textContent = 'Restored version ' + version + '.'; });
        }
      }, 900);
      controller.signal.addEventListener('abort', function () { clearTimeout(timer); operation = null; save.removeAttribute('aria-busy'); cancel.disabled = true; status.textContent = 'Saving cancelled. Version ' + version + ' is unchanged.'; save.focus(); });
    }
    save.onclick = run; retry.onclick = run; cancel.onclick = function () { if (operation) operation.abort(); };
    var upload = $('[data-sk-custom-upload]');
    if (upload) owned.push(Sekura.createUpload(upload, { upload: function (file, signal, progress) {
      return new Promise(function (resolve, reject) {
        var percent = 0;
        var timer = setInterval(function () {
          percent += 20; progress(percent);
          if (percent >= 100) { clearInterval(timer); $('[data-sk-upload-fail]').checked ? reject(new Error('Demo failure')) : resolve(); }
        }, 180);
        signal.addEventListener('abort', function () { clearInterval(timer); reject(new DOMException('Cancelled', 'AbortError')); }, { once: true });
      });
    } }));
  }

  function setup() {
    const form = $('#step-invites');
    if (!form) return;
    const team = $('#step-workspace'), review = $('#step-review');
    const sections = [team, form, review], steps = $$('.sk-stepper__step');
    const progress = $('[role=status]', form.parentElement);
    const name = $('#setup-name'), emails = $('#invite-emails');
    const role = $('#invite-role'), notify = $('[name=notifyInvitees]');
    const result = $('[data-sk-setup-result]'), finish = $('[data-setup-finish]');
    const plan = new URLSearchParams(location.search).get('plan');
    const plans = new Map([['free', 'Free'], ['team', 'Team'], ['organisation', 'Organisation']]);
    if (plans.has(plan)) {
      const hint = $('[data-setup-plan]');
      hint.textContent = plans.get(plan) + ' plan demo. No subscription or payment is created.';
      hint.hidden = false;
    }
    // Review needs the choices from the two earlier steps. A reload or
    // copied fragment alone must never let default values replace a saved team.
    if (location.hash === '#step-review') history.replaceState(null, '', '#step-workspace');
    let skipped = false;
    name.oninput = () => name.setCustomValidity(name.value.trim() ? '' : 'Enter a team name.');
    team.onsubmit = event => {
      event.preventDefault();
      location.hash = 'step-invites';
    };
    function choices() {
      const addresses = emails.value.split(/[\n,]/).map(s => s.trim()).filter(Boolean);
      return {
        name: name.value.trim(),
        ...(plans.has(plan) && { plan }),
        invitations: skipped ? '' : [...new Set(addresses)].join(', '),
        role: role.value,
        notifyInvitees: !skipped && addresses.length > 0 && notify.checked
      };
    }
    function checkAddresses() {
      const input = document.createElement('input');
      input.type = 'email';
      input.multiple = true;
      input.value = emails.value.replace(/\n/g, ',');
      const addresses = input.value.split(',').map(s => s.trim()).filter(Boolean);
      input.value = addresses.join(',');
      emails.setCustomValidity(input.validity.valid ? '' : 'Enter valid email addresses separated by commas or line breaks.');
    }
    emails.addEventListener('input', checkAddresses, true);
    function render() {
      const index = Math.max(0, sections.findIndex(section => '#' + section.id === location.hash));
      sections.forEach((section, i) => section.hidden = i !== index);
      steps.forEach((step, i) => {
        step.toggleAttribute('data-complete', i < index);
        if (i === index) step.setAttribute('aria-current', 'step');
        else step.removeAttribute('aria-current');
        const old = $('.sk-stepper__link', step);
        const link = document.createElement(i < index ? 'a' : 'span');
        link.className = old.className;
        if (i < index) link.href = '#' + sections[i].id;
        link.append(...old.childNodes);
        old.replaceWith(link);
        $('.sk-stepper__indicator', step).textContent = i < index ? '✓' : String(i + 1);
        $('.sk-visually-hidden', step).textContent = i < index ? ', completed' : i === index ? ', current step' : ', not started';
      });
      const data = choices();
      progress.textContent = 'Step ' + (index + 1) + ' of 3 — ' + ['Team', 'Invite people', 'Review'][index];
      $('[data-setup-team]').textContent = data.name;
      $('[data-sk-setup-summary]').textContent = data.name + '. ' + (data.plan ? plans.get(data.plan) + ' plan. ' : '') + (data.invitations
        ? 'Invite ' + data.invitations + ' as ' + data.role + '. ' + (data.notifyInvitees ? 'Send an email to each person.' : 'Do not send emails.')
        : 'No invitations.');
      $('[data-setup-confirmation]').hidden = false;
      result.textContent = '';
      finish.hidden = true;
      (index === 1 ? emails : $('h2', sections[index])).focus();
    }
    form.addEventListener('sk:demo:submit', () => { skipped = false; location.hash = 'step-review'; });
    $('[data-sk-setup-skip]').onclick = () => { skipped = true; location.hash = 'step-review'; };
    $('[data-sk-setup-confirm]').onclick = () => {
      if (!name.value.trim()) { location.hash = 'step-workspace'; return; }
      checkAddresses();
      if (!skipped && !emails.validity.valid) { location.hash = 'step-invites'; return; }
      try {
        localStorage.setItem('sk-demo-workspace', JSON.stringify(choices()));
        result.textContent = 'Team saved on this device. No invitations were sent.';
        $('[data-setup-confirmation]').hidden = true;
        finish.hidden = false;
        finish.focus();
      } catch {
        result.textContent = 'Could not save on this device. Your choices are preserved. Try again.';
      }
    };
    window.addEventListener('hashchange', render);
    render();
  }

  function signIn() {
    const login = $('#signin-form');
    if (!login) return;
    const error = $('#signin-error'), modal = $('#signin-challenge'), otp = $('#otp');
    let code;
    function issueCode() {
      code = code === '123456' ? '654321' : '123456';
      $('#challenge-hint').textContent = 'Use demo code ' + code + '. No message was sent.';
      otp.value = '';
      otp.setCustomValidity('');
      otp.focus();
    }
    function challenge() {
      error.hidden = true;
      modal.showModal();
      issueCode();
    }
    login.onsubmit = event => {
      event.preventDefault();
      if ($('#email').value === 'demo@example.com' && $('#password').value === 'sample-login') challenge();
      else {
        error.hidden = false;
        error.focus();
      }
    };
    $('[data-sk-sso]').onclick = challenge;
    $('[data-sk-resend]').onclick = issueCode;
    otp.oninput = () => otp.setCustomValidity('');
    $('form', modal).onsubmit = event => {
      event.preventDefault();
      if (otp.value === code) location.href = 'example-dashboard.html';
      else {
        otp.setCustomValidity('Enter the current six-digit demo code.');
        otp.reportValidity();
      }
    };
  }

  function recoveryExamples() {
    const key = $('#err-key');
    if (!key) return;
    key.oninput = () => {
      const valid = /^[A-Z][A-Z0-9]{1,5}$/.test(key.value);
      $('#err-key-error').hidden = valid;
      key.setAttribute('aria-invalid', String(!valid));
      key.setAttribute('aria-describedby', valid ? 'err-key-hint' : 'err-key-hint err-key-error');
    };
    const retry = $('[data-state-retry]');
    retry.onclick = () => {
      const panel = retry.closest('.sk-empty-state');
      retry.setAttribute('aria-busy', 'true');
      $('.sk-button__label', retry).textContent = 'Loading…';
      setTimeout(() => {
        $('.sk-empty-state__heading', panel).textContent = 'Recent activity';
        $('.sk-empty-state__body', panel).textContent = 'Ana updated a task. Andre requested a review.';
        panel.classList.remove('sk-empty-state--error');
        $('.sk-empty-state__icon', panel).setAttribute('hidden', '');
        retry.removeAttribute('aria-busy');
        $('.sk-button__label', retry).textContent = 'Refresh activity';
        Sekura.announce('Two local activity updates loaded.');
      }, 400);
    };
    const failed = $('#failed-tasks'), show = $('[data-state-failed]');
    show.onclick = () => {
      failed.hidden = !failed.hidden;
      show.setAttribute('aria-expanded', String(!failed.hidden));
      show.textContent = failed.hidden ? 'Show the 2 that failed' : 'Hide failed tasks';
    };
    $('[data-state-retry-failed]').onclick = () => {
      const panel = $('[data-state-partial]');
      panel.classList.replace('sk-alert--warning', 'sk-alert--success');
      $('.sk-alert__icon use', panel).setAttribute('href', '#sk-icon-check-circle');
      failed.hidden = true;
      $('.sk-alert__actions', panel).hidden = true;
      $('.sk-alert__body', panel).textContent = 'Only the two failed tasks were retried in this demo.';
      $('.sk-alert__title', panel).textContent = '12 of 12 tasks moved';
      $('.sk-alert__title', panel).focus();
    };
    const request = $('[data-state-request]');
    request.onclick = () => {
      const text = $('.sk-empty-state__body', request.closest('.sk-empty-state'));
      text.textContent = 'Andre Kim would receive your request to join Billing overhaul. This demonstration sends no message.';
      text.tabIndex = -1;
      text.focus();
      request.hidden = true;
    };
  }

  function init() { account(); signIn(); settingsNavigation(); workbench(); setup(); recoveryExamples(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
