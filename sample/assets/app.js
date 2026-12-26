/**
 * Sekura sample — interaction layer.
 *
 * Implements the keyboard and ARIA contracts the component specifications
 * require. The specs describe these in prose; this is what they look like in
 * code. Notable ones:
 *
 *   - Menus move real focus; comboboxes do not (aria-activedescendant instead).
 *   - Segmented controls are ONE tab stop with a roving tabindex.
 *   - Every overlay returns focus to whatever opened it.
 *   - The toast region exists in the DOM at load; content is inserted into it.
 *   - Auto-dismiss pauses on hover and focus (WCAG 2.2.1).
 *
 * No framework, deliberately: it should be obvious that the design system does
 * not depend on one.
 */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  };

  /* ================================================================== *
   * Live region
   *
   * Created once, at load, empty. Creating the region and its message in the
   * same tick announces nothing — the most common live-region bug.
   * ================================================================== */

  function announce(message) { Sekura.announce(message); }

  /* ================================================================== *
   * Theme and density
   *
   * The theme is applied pre-paint by the inline script in <head>. This only
   * wires the controls and keeps them in sync.
   * ================================================================== */

  function syncThemeControls() {
    var current = window.sekuraTheme ? window.sekuraTheme.get() : 'system';
    $$('[data-sk-theme-option]').forEach(function (btn) {
      var on = btn.dataset.skThemeOption === current;
      btn.setAttribute('aria-checked', String(on));
      btn.tabIndex = on ? 0 : -1;
    });
  }

  function initTheme() {
    function choose(value, label) {
      var saved = window.sekuraTheme.set(value);
      syncThemeControls();
      var message = 'Theme set to ' + label + '. Currently showing ' + window.sekuraTheme.resolved() + '.';
      if (saved === false) message += ' Applied for this page; preferences could not be saved on this device.';
      var persistence = $('[data-sk-theme-persistence]');
      if (persistence) persistence.textContent = saved === false ? 'Applied for this page. Device storage is unavailable.' : 'Saved on this device.';
      announce(message);
    }
    document.addEventListener('sk:segmented:change', function (event) {
      var btn = $('[data-sk-theme-option][aria-checked="true"]', event.target);
      if (!btn) return;
      choose(btn.dataset.skThemeOption, btn.textContent.trim());
    });

    // The header button cycles; the settings page offers all three explicitly.
    $$('[data-sk-theme-cycle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var order = ['system', 'light', 'dark'];
        var next = order[(order.indexOf(window.sekuraTheme.get()) + 1) % order.length];
        choose(next, next);
      });
    });

    window.addEventListener('sk:theme-preference', syncThemeControls);
    syncThemeControls();
  }

  function initDensity() {
    var values = ['comfortable', 'compact', 'dense'];
    function read(key) {
      var stored;
      try { stored = localStorage.getItem(key); } catch (e) { stored = null; }
      return values.indexOf(stored) >= 0 ? stored : 'comfortable';
    }
    function select(group, value) {
      $$('[data-sk-density-option]', group).forEach(function (btn) {
        var on = btn.dataset.skDensityOption === value;
        btn.setAttribute('aria-checked', String(on));
        btn.tabIndex = on ? 0 : -1;
      });
    }
    document.documentElement.setAttribute('data-sk-density', read('sk-density'));
    $$('[data-sk-density-option]').forEach(function (btn) {
      var group = btn.closest('[role="radiogroup"]');
      if (!group || btn !== $('[data-sk-density-option]', group)) return;
      var targetId = group.dataset.skDensityTarget;
      var target = targetId ? document.getElementById(targetId) : document.documentElement;
      if (!target) return;
      var key = targetId ? 'sk-density:' + targetId : 'sk-density';
      var value = read(key);
      target.setAttribute('data-sk-density', value);
      select(group, value);
    });
    document.addEventListener('sk:segmented:change', function (event) {
      var group = event.target.closest('[role="radiogroup"]');
      if (!group) return;
      var btn = $('[data-sk-density-option][aria-checked="true"]', group);
      if (!btn) return;
      var value = btn.dataset.skDensityOption;
      var targetId = group.dataset.skDensityTarget;
      var target = targetId ? document.getElementById(targetId) : document.documentElement;
      if (!target) return;
      target.setAttribute('data-sk-density', value);
      try { localStorage.setItem(targetId ? 'sk-density:' + targetId : 'sk-density', value); }
      catch (e) { announce('Density applied for this page; storage is unavailable.'); return; }
      var label = targetId ? (group.getAttribute('aria-label') || 'Rows') : 'Interface density';
      announce(label + ' set to ' + value + '.');
    });
  }

  /* ================================================================== *
   * Segmented controls
   *
   * role="radiogroup" with a roving tabindex: the whole group is one tab stop,
   * and arrows move between segments. Direction is mirrored under RTL, which
   * CSS does automatically but a key handler does not.
   * ================================================================== */

  function initShared() {
    $$('[role="tablist"]').forEach(function (el) { el.setAttribute('data-sk-tabs', ''); });
    $$('.sk-button-group--segmented[role="radiogroup"], .sk-segmented').forEach(function (el) { el.setAttribute('data-sk-segmented', ''); });
    $$('[aria-haspopup="menu"][aria-controls]:not([data-sk-submenu])').forEach(function (el) { el.dataset.skMenuTrigger = el.getAttribute('aria-controls'); });
    $$('[data-sk-popover-target]').forEach(function (el) { el.dataset.skPopoverTrigger = el.dataset.skPopoverTarget; });
    $$('dialog.sk-dialog').forEach(function (el) { el.setAttribute('data-sk-dialog', ''); });
    $$('.sk-drawer:not([data-sk-custom-drawer])').forEach(function (el) { el.setAttribute('data-sk-drawer', ''); if (!el.hasAttribute('data-sk-modal')) el.dataset.skModal = '(max-width: 63.999rem)'; });
    $$('[data-sk-table]:not(#project-table)').forEach(function (el) { el.dataset.skSelection = 'items'; });
    Sekura.autoEnhance(document.body);
  }

  function initDialogs() {
    $$('dialog.sk-dialog').forEach(function (dialog) {
      dialog.addEventListener('close', function () {
        if (dialog.returnValue === 'confirm') {
          dialog.returnValue = '';
          dialog.dispatchEvent(new CustomEvent('sk:demo:confirm', { bubbles: true }));
          if (!dialog.hasAttribute('data-sk-local-delete')) toast({ intent: 'info', message: dialog.dataset.skConfirmMessage || 'Demonstration complete. No remote changes were made.' });
        }
      });
    });
  }

  function initDrawers() {
    var trigger = $('.sk-top-bar__nav-trigger');
    var nav = $('#primary-nav');
    if (!trigger || !nav) return;
    // Only the primary shell becomes a modal drawer; local side navigation
    // remains in flow on narrow screens.
    nav.classList.add('sk-side-nav--drawer');
    var query = matchMedia('(max-width: 63.999rem)');
    var desktopOpen = true;
    try {
      desktopOpen = localStorage.getItem('sk-nav-collapsed') !== 'true';
    } catch (e) {}
    var controller = Sekura.createDrawer(nav, {
      modal: '(max-width: 63.999rem)',
      onOpenChange: function (open) { trigger.setAttribute('aria-expanded', String(open)); }
    });
    function sync() {
      if (query.matches || !desktopOpen) controller.close();
      else { controller.show(); nav.setAttribute('role', 'navigation'); }
    }
    query.addEventListener('change', sync);
    trigger.addEventListener('click', function () {
      if (!query.matches) {
        desktopOpen = !controller.open;
        try { localStorage.setItem('sk-nav-collapsed', String(!desktopOpen)); } catch (e) {}
      }
      controller.open ? controller.close() : controller.show();
    });
    var close = $('[data-docs-nav-close]', nav);
    if (close) close.addEventListener('click', function () { controller.close(); });
    sync();
  }

  /* Collapse is application state. Expand hierarchical rails before exposing
     their children; an icon-only parent is never the sole route to them. */
  function initNavigationRecipes() {
    $$('[data-sk-nav-expand]').forEach(function (button) {
      var nav = button.closest('.sk-side-nav');
      if (!nav) return;
      button.addEventListener('click', function () {
        nav.classList.remove('sk-side-nav--collapsed');
        button.setAttribute('aria-expanded', 'true');
        var current = $('[aria-current]', nav);
        var parent = current && current.parentElement;
        while (parent && parent !== nav) {
          if (parent.classList.contains('sk-side-nav__children') && parent.hidden) {
            var toggle = $$('[data-sk-disclosure]', nav).find(function (item) { return item.getAttribute('aria-controls') === parent.id; });
            if (toggle) toggle.click();
          }
          parent = parent.parentElement;
        }
        var destination = current || $('.sk-side-nav__children a', nav) || $('a', nav);
        if (destination) destination.focus();
      });
    });
    $$('[data-sk-nav-collapse]').forEach(function (button) {
      var nav = document.getElementById(button.dataset.skNavCollapse);
      if (!nav) return;
      button.addEventListener('click', function () {
        nav.classList.add('sk-side-nav--collapsed');
        var expand = $('[data-sk-nav-expand]', nav);
        if (expand) { expand.setAttribute('aria-expanded', 'false'); expand.focus(); }
      });
    });
    $$('[data-sk-breadcrumb-overflow]').forEach(function (details) {
      details.addEventListener('keydown', function (event) {
        if (event.key !== 'Escape' || !details.open) return;
        event.preventDefault(); event.stopPropagation(); details.open = false;
        $('summary', details).focus();
      });
      details.addEventListener('click', function (event) {
        if (event.target.closest('a')) details.open = false;
      });
    });
  }

  /* ================================================================== *
   * Toasts
   *
   * Polite, never assertive. Auto-dismiss pauses on hover and on focus-within,
   * and a manual close is always available (WCAG 2.2.1).
   * ================================================================== */

  var sampleToaster;
  function toast(opts) {
    var region = $('body > .sk-toast-region');
    if (!region) return;
    if (!sampleToaster) sampleToaster = Sekura.createToaster(region);
    return sampleToaster.show(opts.message, {
      intent: opts.intent || 'success',
      duration: opts.duration,
      // Keep the sample's onClick API while the shared controller owns actions.
      action: opts.action ? {
        label: opts.action.label,
        onAction: opts.action.onAction || opts.action.onClick
      } : undefined,
      render: function (message, options) {
        var el = document.createElement('div');
        el.className = 'sk-toast sk-toast--' + options.intent;
        var text = document.createElement('p');
        text.className = 'sk-toast__message'; text.textContent = message; el.appendChild(text);
        if (options.action) {
          var action = document.createElement('button');
          action.type = 'button'; action.className = 'sk-button sk-button--ghost sk-button--sm sk-toast__action';
          action.textContent = options.action.label; action.setAttribute('data-sk-toast-action', ''); el.appendChild(action);
        }
        var close = document.createElement('button');
        close.type = 'button'; close.className = 'sk-icon-button sk-icon-button--sm sk-toast__dismiss';
        close.setAttribute('data-sk-toast-dismiss', ''); close.setAttribute('aria-label', 'Dismiss notification');
        close.innerHTML = '<svg aria-hidden="true" focusable="false" width="16" height="16"><use href="#sk-icon-close"></use></svg>';
        el.appendChild(close); return el;
      }
    });
  }
  window.addEventListener('pagehide', function (event) {
    if (!event.persisted && sampleToaster) sampleToaster.destroy();
  });
  window.sekuraToast = toast;

  /* ================================================================== *
   * Tabs (roving tabindex, automatic activation)
   * ================================================================== */

  /* ================================================================== *
   * Tables: tri-state selection, sorting, bulk bar
   * ================================================================== */

  function initTables() {
    $$('[data-sk-table]:not(#project-table)').forEach(function (table) {
      // Sorting.
      $$('[data-sk-sort]', table).forEach(function (button) {
        button.addEventListener('click', function () {
          var th = button.closest('th');
          var currentSort = th.getAttribute('aria-sort');
          var next = currentSort === 'ascending' ? 'descending' : 'ascending';

          $$('th[aria-sort]', table).forEach(function (other) {
            other.setAttribute('aria-sort', 'none');
            var icon = $('use', other);
            if (icon) icon.setAttribute('href', '#sk-icon-sort-unsorted');
          });

          th.setAttribute('aria-sort', next);
          var useEl = $('use', th);
          if (useEl) useEl.setAttribute('href', '#sk-icon-sort-' + (next === 'ascending' ? 'asc' : 'desc'));

          var tbody = $('tbody', table);
          var rows = $$('tr', tbody);
          var colIndex = Array.prototype.indexOf.call(th.parentNode.children, th);

          rows.sort(function (a, b) {
            var av = (a.children[colIndex].textContent || '').trim();
            var bv = (b.children[colIndex].textContent || '').trim();
            var an = parseFloat(av.replace(/[^0-9.-]/g, ''));
            var bn = parseFloat(bv.replace(/[^0-9.-]/g, ''));
            var cmp = (!isNaN(an) && !isNaN(bn)) ? an - bn : av.localeCompare(bv);
            return next === 'ascending' ? cmp : -cmp;
          });
          rows.forEach(function (r) { tbody.appendChild(r); });
          table.dispatchEvent(new Event('sk:table:sort'));

          // The visual reorder is completely silent without this.
          announce('Sorted by ' + button.textContent.trim() + ', ' + next + '.');
        });
      });

    });
  }

  /* ================================================================== *
   * The search component preview filters local rows immediately. Only
   * the spoken count is delayed. Projects owns its own multi-field filters.
   * ================================================================== */

  function initSearch() {
    var input = $('[data-sk-filter-input="#search-results"]');
    if (!input) return;
    var results = $('#search-results');
    var rows = $$('li', results);
    var clear = $('.sk-search__clear', input.form);
    var live = $('[data-sk-search-announcement]');
    var timer;

    function apply() {
      var query = input.value.trim().toLowerCase();
      var count = 0;
      rows.forEach(function (row) {
        row.hidden = !row.textContent.toLowerCase().includes(query);
        if (!row.hidden) count++;
      });
      var summary = count ? count + (count === 1 ? ' project' : ' projects') : 'No matching projects';
      $('[data-sk-filter-status]', results).textContent = summary;
      $('[data-sk-filter-empty]', results).hidden = count > 0;
      clear.hidden = !input.value;
      clearTimeout(timer);
      timer = setTimeout(function () { live.textContent = summary; }, 250);
    }

    function resetSearch() {
      input.value = '';
      input.focus();
      apply();
    }
    input.form.addEventListener('submit', function (event) { event.preventDefault(); apply(); });
    input.addEventListener('input', apply);
    input.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !event.isComposing && input.value) {
        event.preventDefault();
        resetSearch();
      }
    });
    clear.addEventListener('click', resetSearch);
    if (input.value) apply();
  }

  /* ================================================================== *
   * Form validation
   *
   * Format on blur, everything on submit. Focus moves to the error summary,
   * which links to each bad field. Input is never cleared.
   * ================================================================== */

  function initForms() {
    $$('[data-sk-validate]').forEach(function (form) {
      var summary = $('[data-sk-error-summary]', form) || $('[data-sk-error-summary]');
      var summaryList = summary ? $('ul', summary) : null;

      function validateField(field) {
        var wrapper = field.closest('.sk-field');
        if (!wrapper) return null;

        var value = field.value.trim();
        var message = null;

        if (field.required && !value) {
          message = field.dataset.skRequiredMessage || 'Enter ' + labelFor(field).toLowerCase() + '.';
        } else if (value && field.dataset.skPattern) {
          if (!new RegExp(field.dataset.skPattern).test(value)) {
            message = field.dataset.skPatternMessage || 'That value is not in the expected format.';
          }
        } else if (value && field.type === 'number') {
          var n = Number(value);
          var min = field.min !== '' ? Number(field.min) : -Infinity;
          var max = field.max !== '' ? Number(field.max) : Infinity;
          if (isNaN(n) || n < min || n > max) {
            message = 'Enter a value between ' + field.min + ' and ' + field.max + '.';
          }
        }

        // Enhanced inputs report invalid drafts through constraint validation.
        // Keep their live errors in place and include them in the summary.
        if (!message && !field.validity.valid) message = field.validationMessage;
        if (field.validity.customError && wrapper.querySelector('[id^="sk-input-error"]:not([hidden])')) {
          return message;
        }
        applyFieldState(field, wrapper, message);
        return message;
      }

      function labelFor(field) {
        var label = form.querySelector('label[for="' + field.id + '"]');
        return label ? label.childNodes[0].textContent.trim() : 'a value';
      }

      function applyFieldState(field, wrapper, message) {
        var errorId = field.id + '-error';
        var existing = document.getElementById(errorId);

        if (message) {
          wrapper.setAttribute('data-invalid', '');
          field.setAttribute('aria-invalid', 'true');

          if (!existing) {
            existing = document.createElement('p');
            existing.className = 'sk-field__error';
            existing.id = errorId;
            existing.innerHTML =
              '<svg aria-hidden="true" focusable="false" width="16" height="16">' +
              '<use href="#sk-icon-warning"></use></svg><span></span>';
            (wrapper.querySelector('.sk-field__support') || wrapper).appendChild(existing);
          }
          $('span', existing).textContent = message;

          var described = (field.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
          if (described.indexOf(errorId) === -1) {
            described.push(errorId);
            field.setAttribute('aria-describedby', described.join(' '));
          }
        } else {
          wrapper.removeAttribute('data-invalid');
          // A stale aria-invalid is worse than none.
          field.removeAttribute('aria-invalid');
          if (existing) existing.remove();
          var d = (field.getAttribute('aria-describedby') || '')
            .split(/\s+/).filter(function (id) { return id && id !== errorId; });
          if (d.length) field.setAttribute('aria-describedby', d.join(' '));
          else field.removeAttribute('aria-describedby');
        }
      }

      $$('input, select, textarea', form).forEach(function (field) {
        // Format on blur. Never on keystroke.
        field.addEventListener('blur', function () {
          if (field.dataset.skTouched) validateField(field);
        });
        function revalidate() {
          field.dataset.skTouched = 'true';
          // Do clear an existing error as soon as it is resolved.
          if (field.getAttribute('aria-invalid') === 'true') validateField(field);
        }
        field.addEventListener('input', revalidate);
        field.addEventListener('sk:combobox:change', revalidate);
      });

      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var errors = [];

        $$('input, select, textarea', form).forEach(function (field) {
          field.dataset.skTouched = 'true';
          var message = validateField(field);
          if (message) errors.push({ id: field.id, message: message, label: labelFor(field) });
        });

        if (errors.length && summary) {
          summaryList.innerHTML = '';
          errors.forEach(function (err) {
            var li = document.createElement('li');
            var a = document.createElement('a');
            a.className = 'sk-link';
            a.href = '#' + err.id;
            a.textContent = err.message;
            a.addEventListener('click', function (ev) {
              ev.preventDefault();
              var field = document.getElementById(err.id);
              if (field) field.focus();
            });
            li.appendChild(a);
            summaryList.appendChild(li);
          });

          $('h2', summary).textContent =
            'There ' + (errors.length === 1 ? 'is 1 problem' : 'are ' + errors.length + ' problems') +
            ' with this form';

          summary.hidden = false;
          summary.focus();
          return;
        }

        if (errors.length) { document.getElementById(errors[0].id).focus(); return; }
        if (summary) summary.hidden = true;
        form.dispatchEvent(new CustomEvent('sk:demo:submit', { bubbles: true }));
      });
    });
  }

  /* ================================================================== *
   * Switches with a pending state
   *
   * A switch that lies about its state is worse than a slow one, so the demo
   * shows pending until the (simulated) server confirms.
   * ================================================================== */

  function initSwitches() {
    function restorePreferences() {
      ['reduce-motion', 'mono-ids'].forEach(function (key) {
        try {
          var enabled = localStorage.getItem('sk-setting-' + key);
          if (enabled === null) enabled = String(key === 'mono-ids');
          document.documentElement.toggleAttribute('data-sk-' + key, enabled === 'true');
          var input = document.getElementById(key);
          if (input) input.checked = enabled === 'true';
        } catch (_) { /* Keep the page defaults if browser storage is disabled. */ }
      });
    }
    restorePreferences();
    window.addEventListener('pageshow', restorePreferences);
    window.addEventListener('storage', restorePreferences);
    $$('.sk-switch__input[data-sk-async]').forEach(function (input) {
      var key = 'sk-setting-' + input.id;
      var stored;
      try { stored = localStorage.getItem(key); } catch (e) { stored = null; }
      if (stored !== null) input.checked = stored === 'true';
      function apply() {
        if (input.id === 'reduce-motion') document.documentElement.toggleAttribute('data-sk-reduce-motion', input.checked);
        if (input.id === 'mono-ids') document.documentElement.toggleAttribute('data-sk-mono-ids', input.checked);
      }
      apply();
      Sekura.createAsyncSwitch(input, {
        label: ($('label[for="' + input.id + '"]') || input).textContent.trim(),
        onToggle: function (next) {
          return new Promise(function (resolve) { setTimeout(function () {
            try { localStorage.setItem(key, String(next)); input.checked = next; apply(); resolve(true); }
            catch (e) { resolve(false); }
          }, 500); });
        }
      });
    });
  }

  /* ================================================================== *
   * Copy to clipboard
   * ================================================================== */

  function initCopy() {
    $$('[data-sk-copy]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var source = document.querySelector(btn.dataset.skCopy);
        var value = source ? (source.textContent || source.value || '').trim() : '';
        var done = function () {
          // The accessible NAME must not change; the confirmation is announced
          // separately.
          var labelEl = $('[data-sk-copy-label]', btn);
          if (labelEl) {
            var original = labelEl.textContent;
            labelEl.textContent = 'Copied';
            setTimeout(function () { labelEl.textContent = original; }, 2000);
          }
          announce('Copied to clipboard.');
        };
        if (navigator.clipboard) navigator.clipboard.writeText(value).then(done, failed);
        else failed();
        function failed() { announce('Could not copy. Select the text and copy it manually.'); }
      });
    });
  }

  /* ================================================================== *
   * Command palette
   *
   * Mod+K, suppressed while a text input has focus. aria-activedescendant, so
   * DOM focus never leaves the input.
   * ================================================================== */

  function initCommandPalette() {
    var palette = $('#command-palette');
    if (!palette) return;
    var controller = Sekura.createCommandPalette(palette, {
      onSelect: function (item) { if (item.dataset.href) window.location.href = item.dataset.href; }
    });
    $$('[data-sk-palette-open]').filter(function (button) { return !button.dataset.skPaletteOpen; }).forEach(function (button) {
      button.addEventListener('click', controller.show);
    });
  }

  /* ================================================================== *
   * Sticky headers
   * ================================================================== */

  function initScrollState() {
    var bar = $('.sk-top-bar--sticky');
    var scroller = $('.sk-app-shell__main') || window;
    if (!bar) return;

    function update() {
      var y = scroller === window ? window.scrollY : scroller.scrollTop;
      if (y > 4) bar.setAttribute('data-scrolled', '');
      else bar.removeAttribute('data-scrolled');
    }
    scroller.addEventListener('scroll', update, { passive: true });
    update();
  }

  /* ================================================================== *
   * Demo-only handlers
   * ================================================================== */

  function initDemoActions() {
    $$('[data-sk-demo-toast]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        toast({
          intent: btn.dataset.skDemoIntent || 'success',
          message: 'Demo only: ' + btn.dataset.skDemoToast,
          action: null
        });
      });
    });

    // Busy-state demonstration: the label stays put, the spinner replaces the
    // icon, and progress is announced separately.
    $$('[data-sk-demo-busy]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (btn.getAttribute('aria-busy') === 'true') return;
        var icon = $('.sk-button__icon', btn);
        btn.setAttribute('aria-busy', 'true');
        var spinner = document.createElement('span');
        spinner.className = 'sk-button__spinner';
        spinner.setAttribute('aria-hidden', 'true');
        if (icon) icon.replaceWith(spinner); else btn.prepend(spinner);
        announce('Saving changes.');

        setTimeout(function () {
          btn.removeAttribute('aria-busy');
          if (icon) spinner.replaceWith(icon); else spinner.remove();
          toast({ intent: 'info', message: 'Save demonstration complete. No remote changes were made.' });
        }, 1600);
      });
    });

    $$('[data-sk-toggle-target]').forEach(function (btn) {
      var target = document.querySelector(btn.dataset.skToggleTarget);
      if (!target) return;
      function setOpen(open) {
        if (open) target.removeAttribute('hidden');
        else target.setAttribute('hidden', target.classList.contains('docs-demo__code') ? 'until-found' : '');
        btn.setAttribute('aria-expanded', String(open));
        var label = btn.querySelector('.sk-button__label');
        if (label && target.classList.contains('docs-demo__code')) label.textContent = open ? 'Hide markup' : 'Show markup';
      }
      btn.addEventListener('click', function () {
        setOpen(target.hasAttribute('hidden'));
      });
      target.addEventListener('beforematch', function () { setOpen(true); });
      if (target.classList.contains('docs-demo__code')) {
        function revealFragment() {
          var id;
          try { id = decodeURIComponent(location.hash.slice(1)); } catch (error) { return; }
          var destination = document.getElementById(id);
          if (destination && target.contains(destination)) {
            setOpen(true);
            requestAnimationFrame(function () { destination.scrollIntoView({ block: 'start' }); });
          }
        }
        window.addEventListener('hashchange', revealFragment);
        revealFragment();
      }
    });
  }

  /* ================================================================== *
   * Boot
   * ================================================================== */

  function init() {
    initTheme();
    initDensity();
    initShared();
    initDialogs();
    initDrawers();
    initNavigationRecipes();
    initTables();
    initSearch();
    initForms();
    initSwitches();
    initCopy();
    initCommandPalette();
    initScrollState();
    initDemoActions();


  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
