/** All lookups are scoped to one instance, including when a framework rewrites IDs. */
interface ToolContext {
  root: HTMLElement;
  signal: AbortSignal;
  find: <T extends HTMLElement = HTMLElement>(selector: string) => T;
  button: (id: string) => HTMLButtonElement;
  status: (text: string) => void;
  on: (id: string, handler: () => void) => void;
}
type Setup = (context: ToolContext) => void;

function item(text: string) {
  const node = document.createElement('li');
  node.textContent = text;
  return node;
}

/** Resolve local wall time independently of the user's OS time zone. Collect
 * the offsets either side of the date, then round-trip the candidate instants.
 * A spring gap yields no match and a fall overlap yields two. */
export function possibleInstants(local: string, zone: string): string[] {
  const wall = Date.parse(local + 'Z');
  if (!Number.isFinite(wall)) return [];
  const format = new Intl.DateTimeFormat('sv-SE', {
    timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  });
  const inZone = (ms: number) => {
    const v = Object.fromEntries(format.formatToParts(ms).map(p => [p.type, p.value]));
    return Date.parse(`${v.year}-${v.month}-${v.day}T${v.hour}:${v.minute}:${v.second}Z`);
  };
  const offsets = new Set([-1, 0, 1].map(day => {
    const time = wall + day * 86400000;
    return inZone(time) - time;
  }));
  return [...offsets].map(offset => wall - offset).filter(time => inZone(time) === wall)
    .map(time => new Date(time).toISOString()).sort();
}

const schedule: Setup = ({ root, find, signal, status }) => {
  const date = find<HTMLInputElement>('input[type="datetime-local"]');
  const zone = find<HTMLSelectElement>('select');
  const duplicate = find('[data-occurrence]');
  const choice = find<HTMLSelectElement>('[data-occurrence] select');
  const instant = find<HTMLInputElement>('input[type="hidden"]');
  function resolve() {
    const candidates = possibleInstants(date.value, zone.value);
    const repeated = candidates.length > 1;
    choice.replaceChildren(new Option('Choose an instant', ''), ...candidates.map(v => new Option(v, v)));
    duplicate.hidden = choice.disabled = !repeated;
    choice.required = repeated;
    instant.value = candidates.length === 1 ? candidates[0]! : '';
    const error = date.value && !candidates.length ? 'This local time does not exist. Choose another time.' : '';
    date.setCustomValidity(error);
    date.setAttribute('aria-invalid', String(Boolean(error)));
    status(error || (repeated ? 'The clock repeats this hour. Choose an occurrence in UTC.' : instant.value));
  }
  date.addEventListener('input', resolve, { signal });
  zone.addEventListener('change', resolve, { signal });
  choice.addEventListener('change', () => { instant.value = choice.value; status(choice.value || 'Choose an occurrence.'); }, { signal });
  root.closest('form')?.addEventListener('reset', () => queueMicrotask(() => { if (!signal.aborted) resolve(); }), { signal });
  resolve();
};

const copy: Setup = ({ root, button, on, status, signal }) => {
  const input = root.querySelector<HTMLInputElement>('input[type="password"]');
  if (input) {
    let timer: number;
    const mask = () => {
      clearTimeout(timer);
      if (input.type !== 'password') status('Reference hidden.');
      input.type = 'password';
      button('copy').disabled = true;
      button('reveal').setAttribute('aria-pressed', 'false');
    };
    on('reveal', () => {
      if (input.type === 'text') return mask();
      input.type = 'text';
      button('copy').disabled = false;
      button('reveal').setAttribute('aria-pressed', 'true');
      timer = window.setTimeout(mask, 15000);
      status('Visible for 15 seconds.');
    });
    root.addEventListener('focusout', event => { if (!root.contains(event.relatedTarget as Node | null)) mask(); }, { signal });
    window.addEventListener('blur', mask, { signal });
    signal.addEventListener('abort', mask);
  }
  on('copy', async () => {
    const value = input?.value ?? root.querySelector('[data-copy-source]')?.textContent;
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      status('Copied.');
    } catch {
      if (signal.aborted || input?.type === 'password') return;
      input?.select();
      status('Clipboard unavailable. Select the value and copy it manually.');
    }
  });
};

const overflow: Setup = context => {
  const { root, find, on, signal, status } = context;
  const details = find<HTMLDetailsElement>('details');
  const summary = find('summary');
  const link = find<HTMLAnchorElement>('a');
  find('[data-copy-source]').textContent = link.href;
  copy(context);
  on('print', () => window.print());
  const observer = new ResizeObserver(() => {
    const narrow = root.clientWidth < 480;
    if (narrow === !summary.hidden && (narrow || details.open)) return;
    if (!narrow && summary === document.activeElement) link.focus();
    summary.hidden = !narrow;
    details.open = !narrow || details.contains(document.activeElement);
  });
  observer.observe(root);
  signal.addEventListener('abort', () => observer.disconnect());
  details.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !summary.hidden && details.open) {
      details.open = false;
      summary.focus();
      status('');
    }
  }, { signal });
};

// Only the workflow lab opts into tab storage. Persist phase and timing,
// never a download URL, file contents or any user-entered values.
const exportMessages = {
  running: 'Export in progress.', failed: 'Export interrupted. Retry to start over.',
  cancelled: 'Export cancelled.', ready: 'Export ready to download.',
};
type ExportPhase = keyof typeof exportMessages;
interface ExportState { phase: ExportPhase; started: number; fail: boolean }
function readDemo(key: string) {
  try { return sessionStorage.getItem(key); } catch { return null; }
}
function writeDemo(key: string, value: string) {
  try { sessionStorage.setItem(key, value); } catch { /* Local controls still work. */ }
}
function restoredExport(key: string): ExportState | undefined {
  try {
    const data = JSON.parse(readDemo(key) ?? 'null');
    if (data && Object.hasOwn(exportMessages, data.phase) && typeof data.phase === 'string'
      && Number.isSafeInteger(data.started) && data.started > 0 && data.started <= Date.now()
      && typeof data.fail === 'boolean') return data;
  } catch { /* Ignore a corrupt demo record. */ }
}

const notifications: Setup = ({ root, signal, on, button, status }) => {
  const rows = [...root.querySelectorAll('li')];
  let unread = false;
  function refresh() {
    const count = rows.filter(row => row.hasAttribute('data-unread')).length;
    for (const row of rows) row.hidden = unread && !row.hasAttribute('data-unread');
    button('read').disabled = !count;
    button('unread').setAttribute('aria-pressed', String(unread));
    status(count ? `${count} unread.` : 'No unread notifications.');
  }
  function mark(row: HTMLElement, isUnread: boolean) {
    row.toggleAttribute('data-unread', isUnread);
    const label = row.querySelector('strong');
    if (label) label.textContent = isUnread ? 'Unread' : 'Read';
  }
  const key = root.dataset.demoExport;
  const message = root.querySelector<HTMLElement>('[data-export-status]');
  let current = 'initial';
  if (key && message) {
    const read = readDemo(key + '.read');
    if (read) rows.forEach(row => mark(row, false));
    const show = ({ phase, started }: ExportState) => {
      current = started + '/' + phase;
      message.textContent = exportMessages[phase];
      mark(message.closest('li')!, readDemo(key + '.read') !== current);
    };
    const previous = restoredExport(key);
    if (previous) show(previous);
    document.addEventListener('sk:demo:export', e => {
      const detail = (e as CustomEvent).detail;
      if (detail?.key !== key) return;
      show(detail.state);
      refresh();
    }, { signal });
  }
  on('read', () => {
    rows.forEach(row => mark(row, false));
    if (key) writeDemo(key + '.read', current);
    button('unread').focus();
    refresh();
  });
  on('unread', () => { unread = !unread; refresh(); });
  refresh();
};

const jobs: Setup = ({ root, find, signal, on, status, button }) => {
  const bar = find<HTMLProgressElement>('progress');
  const failure = find<HTMLInputElement>('[data-fail]');
  const result = find<HTMLAnchorElement>('[data-download]');
  const key = root.dataset.demoExport;
  const run = button('run');
  const stop = button('stop');
  let timer: number;
  let href = '';
  let started = 0;
  function display(phase: ExportPhase, save = true) {
    clearInterval(timer);
    const returnFocus = document.activeElement === stop;
    const running = phase === 'running';
    run.disabled = running;
    stop.disabled = !running;
    failure.disabled = running;
    if (href) URL.revokeObjectURL(href);
    href = '';
    result.hidden = phase !== 'ready';
    result.removeAttribute('href');
    if (phase === 'ready') {
      bar.value = 100;
      href = URL.createObjectURL(new Blob(['Project,Owner\nAtlas,Kim\nOrbit,Sam\n'], { type: 'text/csv' }));
      result.href = href;
      run.textContent = 'Start another export';
    } else if (running) {
      bar.value = 0;
      run.textContent = 'Exporting…';
      timer = window.setInterval(update, 170);
    } else {
      bar.value = phase === 'failed' ? 50 : 0;
      failure.checked = false;
      run.textContent = 'Retry export';
    }
    status(exportMessages[phase]);
    if (key && save) {
      const state = { phase, started, fail: failure.checked };
      writeDemo(key, JSON.stringify(state));
      root.dispatchEvent(new CustomEvent('sk:demo:export', { bubbles: true, detail: { key, state } }));
    }
    if (!running && returnFocus) (phase === 'ready' ? result : run).focus();
  }
  function update() {
    const elapsed = Math.max(0, Date.now() - started);
    bar.value = Math.min(100, Math.floor(elapsed / 170) * 10);
    if (bar.value >= 50 && failure.checked) display('failed');
    else if (bar.value === 100) display('ready');
  }
  on('run', () => {
    started = Date.now();
    display('running');
    stop.focus();
  });
  on('stop', () => display('cancelled'));
  const previous = key && restoredExport(key);
  if (previous) {
    started = previous.started;
    failure.checked = previous.fail;
    display(previous.phase, false);
    if (previous.phase === 'running') update();
  }
  signal.addEventListener('abort', () => { clearInterval(timer); if (href) URL.revokeObjectURL(href); });
};

const saveBar: Setup = ({ find, signal, button, status, on }) => {
  const draft = find<HTMLTextAreaElement>('textarea');
  const service = find<HTMLSelectElement>('select');
  const recovery = find('[data-recovery]');
  let saved = draft.value;
  let pending = '';
  let conflict = false;
  const latest = 'Review the revised plan on 16 July.';
  function refresh() {
    const dirty = saved !== draft.value;
    button('discard').disabled = button('save').disabled = !dirty;
    status(dirty ? 'Unsaved changes.' : 'No pending changes.');
    if (!dirty) recovery.hidden = true;
  }
  function recover() {
    const reason = conflict ? 'Newer revision' : service.value;
    const messages: Record<string, [string, string]> = {
      Offline: ['Offline. Your draft is in this tab only.', 'Reconnect'],
      'Session expired': ['Your session expired. Your edits are still here.', 'Sign in again'],
      'Newer revision': ['A newer revision exists. Latest text — ' + latest, 'Keep my draft'],
      'Service unavailable': ['The service is unavailable. Your changes were not saved.', 'Retry connection'],
    };
    const [message, label] = messages[reason]!;
    conflict = reason === 'Newer revision';
    recovery.hidden = false;
    button('latest').hidden = !conflict;
    find('[data-recovery] p').textContent = message;
    button('resume').textContent = label;
    pending = reason;
    status('Save paused. Choose how to continue.');
    button('resume').focus();
  }
  draft.addEventListener('input', refresh, { signal });
  on('save', () => {
    if (service.selectedIndex !== 0 || pending || conflict) {
      if (pending && service.selectedIndex === 0) service.value = pending;
      recover();
      return;
    }
    saved = draft.value;
    refresh();
    status('Changes saved to the simulated service.');
    draft.focus();
  });
  function discard() {
    if (conflict) saved = latest;
    conflict = false;
    pending = '';
    draft.value = saved;
    refresh();
    draft.focus();
  }
  on('discard', discard);
  on('resume', () => {
    if (conflict) saved = latest;
    service.selectedIndex = 0;
    pending = '';
    conflict = false;
    recovery.hidden = true;
    refresh();
    status(draft.value === saved ? 'Up to date.' : 'Your draft is ready. Review it and save again.');
    draft.focus();
  });
  on('latest', () => { discard(); service.selectedIndex = 0; status('Latest revision loaded.'); });
};

const preview: Setup = ({ find, signal, status }) => {
  const input = find<HTMLInputElement>('input');
  const output = find('[data-preview]');
  const link = find<HTMLAnchorElement>('[data-download]');
  let url = '';
  function clear() {
    if (url) URL.revokeObjectURL(url);
    link.hidden = true;
    link.removeAttribute('href');
    output.replaceChildren();
    url = '';
  }
  input.addEventListener('change', async () => {
    clear();
    const file = input.files?.[0];
    if (!file) return status('');
    const current = url = URL.createObjectURL(file);
    link.download = file.name;
    link.href = url;
    link.hidden = false;
    const info = `${file.name} (${file.size} bytes)`;
    const fallback = () => { if (url === current) status(info + ' · Preview unavailable. Download the original file.'); };
    status(info);
    if (file.size > 5 * 1024 * 1024) return fallback();
    if (/^image\/(jpeg|png|gif|webp)$/.test(file.type)) {
      const img = new Image();
      img.alt = file.name;
      img.onload = () => { if (url === current) output.replaceChildren(img); };
      img.onerror = fallback;
      img.src = current;
    } else if (file.type === 'text/plain' && file.size <= 100000) {
      const text = document.createElement('pre');
      try {
        text.textContent = await file.text();
        if (url === current) output.append(text);
      } catch { fallback(); }
    } else fallback();
  }, { signal });
  signal.addEventListener('abort', clear);
};

const documents: Setup = ({ find, on, button, status, signal }) => {
  const tabs = find('[data-documents]');
  const confirm = find('[data-confirm]');
  const body = find<HTMLTextAreaElement>('textarea');
  let serial = 2;
  const docs = ['Meeting notes', 'Launch plan'].map(name => ({ name, text: '' }));
  let index = 0;
  function show(next: number, focus = true) {
    index = next;
    confirm.hidden = true;
    const doc = docs[index];
    body.disabled = button('close').disabled = !doc;
    body.value = doc?.text ?? '';
    button('close').textContent = doc ? 'Close ' + doc.name : 'Close document';
    tabs.replaceChildren(...docs.map((d, i) => {
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.className = 'sk-button sk-button--secondary';
      tab.textContent = d.name + (d.text ? ' (unsaved)' : '');
      tab.setAttribute('aria-pressed', String(i === index));
      tab.onclick = () => show(i);
      return tab;
    }));
    status(doc?.name ?? 'No open documents.');
    if (focus) (tabs.querySelector<HTMLElement>('[aria-pressed="true"]') ?? button('new')).focus();
  }
  function close() {
    docs.splice(index, 1);
    show(Math.max(0, Math.min(index, docs.length - 1)));
  }
  body.addEventListener('input', () => {
    const doc = docs[index]!;
    doc.text = body.value;
    tabs.children[index]!.textContent = doc.name + (doc.text ? ' (unsaved)' : '');
  }, { signal });
  on('new', () => { docs.push({ name: 'Note ' + ++serial, text: '' }); show(docs.length - 1); body.focus(); });
  on('close', () => {
    if (!docs[index]?.text) return close();
    confirm.hidden = false;
    button('keep').focus();
  });
  on('keep', () => { confirm.hidden = true; body.focus(); });
  on('remove', close);
  signal.addEventListener('abort', () => tabs.replaceChildren());
  show(0, false);
};

const audit: Setup = ({ root, find, signal, status }) => {
  const filter = find<HTMLSelectElement>('select');
  filter.addEventListener('change', () => {
    const rows = [...root.querySelectorAll<HTMLElement>('[data-outcome]')];
    for (const row of rows) row.hidden = filter.value !== 'All' && row.dataset.outcome !== filter.value;
    status(`${rows.filter(row => !row.hidden).length} matching events.`);
  }, { signal });
};

const comments: Setup = ({ find, on, status, button }) => {
  const reply = find<HTMLTextAreaElement>('textarea');
  on('post', () => {
    if (!reply.value.trim()) { status('Enter a reply.'); reply.focus(); return; }
    find('ol').append(item('You · ' + new Date().toLocaleString() + ' · ' + reply.value.trim()));
    reply.value = '';
    status('Reply added to this thread.');
    reply.focus();
  });
  on('resolve', () => {
    const resolved = !reply.disabled;
    reply.disabled = button('post').disabled = resolved;
    button('resolve').textContent = resolved ? 'Reopen thread' : 'Resolve thread';
    status(resolved ? 'Resolved.' : 'Open for replies.');
  });
};

const revisions: Setup = ({ find, on, status, signal }) => {
  const versions = ['Review on 15 July.', 'Review on 12 July.'];
  const select = find<HTMLSelectElement>('select');
  const current = find('[data-current]');
  const previous = find('[data-previous]');
  const compare = () => { previous.textContent = versions[select.selectedIndex]!; };
  compare();
  select.addEventListener('change', compare, { signal });
  on('restore', () => {
    const old = current.textContent!;
    current.textContent = previous.textContent;
    versions.push(old);
    select.add(new Option('Before revision ' + (versions.length + 1)));
    select.selectedIndex = versions.length - 1;
    compare();
    status('Restored as revision ' + (versions.length + 1) + '. Previous text is available for comparison.');
  });
};

const shortcuts: Setup = ({ root, on, button, signal, status }) => {
  const targets = [...root.querySelectorAll('li')];
  let index = -1;
  const next = () => {
    index = (index + 1) % targets.length;
    targets[index]?.focus();
    status(`Item ${index + 1} of ${targets.length}.`);
  };
  let enabled = true;
  on('next', next);
  on('shortcuts', () => {
    enabled = !enabled;
    button('shortcuts').setAttribute('aria-pressed', String(enabled));
    if (enabled) button('next').setAttribute('aria-keyshortcuts', 'Alt+J');
    else button('next').removeAttribute('aria-keyshortcuts');
    status(enabled ? 'Shortcut enabled.' : 'Shortcut disabled.');
  });
  root.addEventListener('keydown', e => {
    if (enabled && e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 'j' &&
      !(e.target as Element).closest('input,textarea,select,[contenteditable]')) {
      e.preventDefault();
      next();
    }
  }, { signal });
};

const history: Setup = ({ find, button, on, status, signal }) => {
  const records = find('[data-records]');
  const recent = find('[data-recent]');
  const ids = new Set<string>();
  const draw = () => {
    recent.replaceChildren(...[...ids].reverse().map(id => {
      const row = item('');
      const repeat = button(id).cloneNode(true) as HTMLButtonElement;
      row.append(repeat);
      return row;
    }));
    button('clear').disabled = !ids.size;
  };
  for (const id of ['sort-name', 'sort-count']) on(id, () => {
    const repeat = recent.contains(document.activeElement);
    const rows = [...records.querySelectorAll('li')];
    records.replaceChildren(...rows.sort((a, b) => id === 'sort-name'
      ? a.textContent!.localeCompare(b.textContent!) : Number(a.dataset.count) - Number(b.dataset.count)));
    ids.delete(id);
    ids.add(id);
    draw();
    status(button(id).textContent + ' applied.');
    if (repeat) recent.querySelector('button')?.focus();
  });
  on('clear', () => { ids.clear(); draw(); status('History cleared.'); button('sort-name').focus(); });
  signal.addEventListener('abort', () => recent.replaceChildren());
  draw();
};

const reorder: Setup = ({ root, signal, status, find }) => {
  const list = find('ol');
  let grabbed: HTMLElement | null = null;
  function refresh() {
    [...list.children].forEach((row, i) => {
      row.querySelector('[data-action="up"]')!.setAttribute('aria-disabled', String(i === 0));
      row.querySelector('[data-action="down"]')!.setAttribute('aria-disabled', String(i === list.children.length - 1));
    });
  }
  function move(row: HTMLElement, target: Element | null, focus: HTMLElement) {
    if (!target || target === row) return;
    if (row.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING) target.after(row);
    else target.before(row);
    refresh();
    focus.focus();
    status(`${row.querySelector('span')!.textContent} moved to position ${[...list.children].indexOf(row) + 1} of ${list.children.length}.`);
  }
  root.addEventListener('click', e => {
    const control = (e.target as Element).closest('button');
    const row = control?.closest('li');
    if (!row || !control || e.defaultPrevented) return;
    move(row, control.dataset.action === 'up' ? row.previousElementSibling : row.nextElementSibling, control);
  }, { signal });
  list.addEventListener('dragstart', e => {
    grabbed = (e.target as Element).closest('li');
    e.dataTransfer?.setData('text/plain', grabbed?.querySelector('span')?.textContent ?? '');
  }, { signal });
  list.addEventListener('dragover', e => { if (grabbed) e.preventDefault(); }, { signal });
  list.addEventListener('drop', e => {
    if (!grabbed) return;
    e.preventDefault();
    move(grabbed, (e.target as Element).closest('li'), grabbed.querySelector('button')!);
    grabbed = null;
  }, { signal });
  list.addEventListener('dragend', () => { grabbed = null; }, { signal });
  refresh();
};

const split: Setup = ({ find, signal, status }) => {
  const range = find<HTMLInputElement>('input');
  range.addEventListener('input', () => {
    find('[data-panes]').style.setProperty('--sk-content-share', range.value + '%');
    range.setAttribute('aria-valuetext', range.value + '%');
    status(`Content uses ${range.value}%.`);
  }, { signal });
};

const richText: Setup = ({ find, on, signal, status }) => {
  const input = find<HTMLTextAreaElement>('textarea');
  const output = find('[data-preview]');
  const render = () => {
    output.replaceChildren();
    // Only the two supported tokens become elements. All other input is text.
    for (const part of input.value.split(/(\*\*[^*]+\*\*|_[^_]+_)/g)) {
      const size = part.startsWith('**') && part.endsWith('**') && part.length > 4 ? 2 :
        part.startsWith('_') && part.endsWith('_') && part.length > 2 ? 1 : 0;
      if (!size) output.append(part);
      else {
        const node = document.createElement(size === 2 ? 'strong' : 'em');
        node.textContent = part.slice(size, -size);
        output.append(node);
      }
    }
  };
  for (const [command, token] of [['bold', '**'], ['italic', '_']] as const) {
    on(command, () => {
      const { selectionStart: start, selectionEnd: end } = input;
      const selection = input.value.slice(start, end) || 'text';
      if (input.value.length + token.length * 2 + selection.length - (end - start) > input.maxLength) {
        status('Shorten the note before formatting.');
        return;
      }
      input.setRangeText(token + selection + token, start, end);
      input.focus();
      input.setSelectionRange(start + token.length, start + token.length + selection.length);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      status('Applied ' + command + '.');
    });
  }
  input.addEventListener('input', render, { signal });
  render();
};

const review: Setup = ({ find, signal, on, status, button }) => {
  const original = find('[data-current]');
  const proposal = find('[data-proposal]');
  const text = find<HTMLTextAreaElement>('textarea');
  const failure = find<HTMLInputElement>('[data-fail]');
  let previous = '';
  let timer: number;
  let complete = false;
  function log(message: string) {
    find('[data-activity]').prepend(item(message));
    status(message);
  }
  function end() {
    clearTimeout(timer);
    button('stop').disabled = true;
    button('generate').disabled = false;
    text.readOnly = false;
    proposal.setAttribute('aria-busy', 'false');
  }
  function close() {
    end();
    proposal.hidden = true;
    complete = false;
    text.value = '';
    button('generate').textContent = 'Draft with AI';
    button('generate').focus();
  }
  function interrupt(message: string) {
    const focused = document.activeElement === button('stop');
    end();
    button('generate').textContent = 'Retry draft';
    log(message);
    if (focused) button('generate').focus();
  }
  on('generate', () => {
    complete = false;
    proposal.hidden = false;
    proposal.setAttribute('aria-busy', 'true');
    text.readOnly = true;
    button('approve').disabled = button('generate').disabled = true;
    button('stop').disabled = false;
    button('stop').focus();
    text.value = 'Kim confirmed the Atlas review';
    log('Preparing draft from source 1.');
    timer = window.setTimeout(() => {
      if (failure.checked) {
        failure.checked = false;
        interrupt('Incomplete response. Retry or reject this draft.');
        return;
      }
      text.value += ' for 16 July.';
      const focused = document.activeElement === button('stop');
      end();
      complete = true;
      button('approve').disabled = false;
      button('generate').disabled = true;
      log('Draft ready. Compare it with the published summary before approval.');
      if (focused) text.focus();
    }, 1100);
  });
  text.addEventListener('input', () => { button('approve').disabled = !complete || !text.value.trim(); }, { signal });
  on('stop', () => interrupt('Stopped. The partial draft cannot be approved.'));
  on('reject', () => { close(); log('Rejected. Published summary unchanged.'); });
  on('approve', () => {
    if (!complete || !text.value.trim()) return;
    previous = original.textContent!;
    original.textContent = text.value.trim();
    close();
    button('undo').hidden = false;
    log('You approved and applied the draft.');
  });
  on('undo', () => {
    original.textContent = previous;
    button('undo').hidden = true;
    button('generate').focus();
    log('Approval undone.');
  });
  signal.addEventListener('abort', () => clearTimeout(timer));
};

const installers: Record<string, Setup> = {
  'date-time-picker': schedule, 'copyable-value': copy, 'sensitive-value': copy,
  'overflow-actions': overflow, 'notification-center': notifications, 'background-jobs': jobs,
  'save-bar': saveBar, 'file-preview': preview, 'open-documents': documents,
  'audit-log': audit, 'comment-thread': comments, 'revision-history': revisions,
  shortcuts, 'command-history': history, 'reorder-list': reorder, 'split-pane': split,
  'rich-text-editor': richText, 'print-report': ({ on }) => on('print', () => window.print()), 'ai-review': review,
};

/** Cancel the action event to supply an application-specific outcome. */
export function installProductTools(root: HTMLElement): () => void {
  const controller = new AbortController();
  const { signal } = controller;
  const tool = root.dataset.skProductTool ?? '';
  const find = <T extends HTMLElement = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const button = (id: string) => find<HTMLButtonElement>(`[data-action="${id}"]`);
  const status = (text: string) => { if (!signal.aborted) find('[data-feedback]').textContent = text; };
  const handlers = new Map<string, () => void>();
  const on = (id: string, handler: () => void) => { handlers.set(id, handler); };
  root.addEventListener('click', event => {
    const target = (event.target as Element).closest<HTMLButtonElement>('button[data-action]');
    if (!target || target.closest('[data-sk-product-tool]') !== root || target.matches(':disabled,[aria-disabled="true"]')) return;
    const action = target.dataset.action!;
    const allow = root.dispatchEvent(new CustomEvent('sk:product:action', {
      bubbles: true, cancelable: true, detail: { tool, action },
    }));
    if (!allow) { event.preventDefault(); return; }
    handlers.get(action)?.();
  }, { signal });
  const simulation = ['background-jobs', 'save-bar', 'ai-review'].includes(tool);
  if (Object.hasOwn(installers, tool) && (!simulation || root.hasAttribute('data-sk-demo'))) {
    installers[tool]!({ root, signal, find, button, status, on });
  }
  return () => controller.abort();
}
