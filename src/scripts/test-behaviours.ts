/// <reference lib="dom" />
/*
 * The DOM lib is referenced per-file rather than added to the project: this
 * script runs in Node but its page.evaluate callbacks are browser code. The
 * server build must not see DOM globals.
 */

/**
 * Behaviour tests, driven through a real browser.
 *
 * This closes the gap the assessment identified: the specification defined exact
 * keyboard and ARIA contracts, and nothing verified that any implementation met
 * them. These tests press real keys against a real DOM and assert on focus,
 * attributes and announcements.
 *
 * Run with: npm run test:behaviours
 * Requires: a chromium available to playwright-core.
 */

import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

const BUNDLE = resolve(process.cwd(), 'dist-js/sekura.iife.js');
if (!existsSync(BUNDLE)) {
  console.error('dist-js/sekura.iife.js missing. Run: npm run build:behaviours');
  process.exit(1);
}

/* ------------------------------------------------------------------ *
 * Fixtures — the markup each controller is documented to work against.
 * ------------------------------------------------------------------ */

const FIXTURES: Record<string, string> = {
  menu: `
    <button id="before">before</button>
    <button id="trigger" data-sk-menu-trigger="menu">Actions</button>
    <div id="menu" class="sk-menu">
      <button role="menuitem" id="m1">Edit project</button>
      <button role="menuitem" id="m2">Duplicate project</button>
      <button role="menuitem" id="m3" aria-disabled="true">Export</button>
      <button role="menuitem" id="m4">Delete project</button>
    </div>
    <button id="after">after</button>`,

  tabs: `
    <div id="tablist" data-sk-tabs>
      <button role="tab" id="t1" aria-controls="p1" aria-selected="true">One</button>
      <button role="tab" id="t2" aria-controls="p2" aria-selected="false">Two</button>
      <button role="tab" id="t3" aria-controls="p3" aria-selected="false">Three</button>
    </div>
    <div id="p1">Panel one</div>
    <div id="p2">Panel two</div>
    <div id="p3">Panel three</div>`,

  combobox: `
    <input id="input" data-sk-combobox="list" />
    <ul id="list">
      <li role="option" id="o1" data-value="alpha">alpha</li>
      <li role="option" id="o2" data-value="beta">beta</li>
      <li role="option" id="o3" data-value="gamma">gamma</li>
      <li role="option" id="unavailable" data-value="delta" hidden>delta</li>
    </ul>`,

  disclosure: `
    <button id="trigger" data-sk-disclosure="panel">Advanced</button>
    <div id="panel"><button id="inner">inside</button></div>`,

  number: `
    <span class="sk-number">
      <input id="n" data-sk-number min="1" max="10" step="1" value="5" />
      <button data-sk-step="1">up</button>
      <button data-sk-step="-1">down</button>
    </span>`,

  tags: `
    <div class="sk-tag-input">
      <input id="t" data-sk-tag-input="tl" data-sk-tags="alpha,beta"
             data-sk-options="alpha,beta,gamma,delta" />
    </div>
    <ul id="tl" hidden></ul>`,

  toolbar: `
    <div id="tb" data-sk-toolbar aria-label="Actions">
      <button id="b1">One</button>
      <button id="b2">Two</button>
      <button id="b3">Three</button>
    </div>
    <button id="after">after</button>`,

  datepicker: `
    <div class="sk-date-picker" data-sk-datepicker>
      <input id="d" value="2026-08-21" min="2026-08-10" />
      <button id="dt" data-sk-datepicker-trigger>Pick</button>
      <div id="dp" data-sk-datepicker-panel hidden></div>
    </div>
    <button id="after">after</button>`,

  accordion: `
    <div id="acc" data-sk-accordion="single">
      <button data-sk-accordion-trigger aria-controls="ap1" id="ah1">One</button>
      <div id="ap1">One body</div>
      <button data-sk-accordion-trigger aria-controls="ap2" id="ah2">Two</button>
      <div id="ap2">Two body</div>
    </div>`,

  dialog: `
    <button id="opener" data-sk-dialog-open="dlg">Open</button>
    <dialog id="dlg" data-sk-dialog>
      <button id="cancel" autofocus>Cancel</button>
      <button id="confirm">Delete project</button>
    </dialog>`,

  segmented: `
    <div id="seg" data-sk-segmented role="radiogroup" aria-label="View">
      <button role="radio" id="s1" data-value="list" aria-checked="true">List</button>
      <button role="radio" id="s2" data-value="board" aria-checked="false">Board</button>
      <button role="radio" id="s3" data-value="cal" aria-checked="false">Calendar</button>
    </div>`,

  selection: `
    <table id="tbl" data-sk-selection="projects">
      <thead><tr><th><input type="checkbox" data-sk-select-all /></th><th>Name</th></tr></thead>
      <tbody>
        <tr><td><input type="checkbox" data-sk-select-row id="r1" /></td><td>a</td></tr>
        <tr><td><input type="checkbox" data-sk-select-row id="r2" /></td><td>b</td></tr>
      </tbody>
    </table>`,

  drawer: `
    <button id="opener" data-sk-drawer-open="dr">Open</button>
    <aside id="dr" data-sk-drawer data-sk-modal="true" hidden>
      <h2 id="dt">Details</h2>
      <button id="dclose" data-sk-drawer-close>Close</button>
    </aside>`,
};

function page(fixture: string, bundle: string): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>t</title>
<style>[hidden]{display:none!important}</style></head>
<body>${fixture}<script>${bundle}</script><script>Sekura.enhance();</script></body></html>`;
}

/* ------------------------------------------------------------------ *
 * Harness
 * ------------------------------------------------------------------ */

let passed = 0;
const failures: string[] = [];

function check(name: string, condition: boolean, detail = ''): void {
  if (condition) passed += 1;
  else failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
}

async function main(): Promise<void> {
  const bundle = readFileSync(BUNDLE, 'utf8');

  // Serve over http: file:// restricts some APIs and is not how the bundle runs.
  const server = createServer((req, res) => {
    const name = (req.url ?? '/').replace(/^\//, '') || 'menu';
    const fixture = FIXTURES[name];
    if (!fixture) {
      res.writeHead(404).end('no fixture');
      return;
    }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(page(fixture, bundle));
  });
  await new Promise<void>((r) => server.listen(0, r));
  const port = (server.address() as AddressInfo).port;
  const url = (name: string) => `http://127.0.0.1:${port}/${name}`;

  // playwright-core is a devDependency, so this resolves normally in CI.
  // SEKURA_PLAYWRIGHT overrides it for unusual local setups.
  const override = process.env.SEKURA_PLAYWRIGHT;
  const pw = override
    ? await import(resolve(override))
    : ((await import('playwright-core')) as unknown as typeof import('playwright-core'));
  const browser = await pw.chromium.launch({
    executablePath: process.env.SK_BROWSER || process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  const ctx = await browser.newContext();

  const active = (p: any) => p.evaluate(() => document.activeElement?.id ?? null);
  const attr = (p: any, sel: string, name: string) =>
    p.evaluate(([s, a]: [string, string]) => document.querySelector(s)?.getAttribute(a), [sel, name]);

  /* ---------------- Menu ---------------- */
  {
    const p = await ctx.newPage();
    await p.goto(url('menu'));

    check('menu: closed initially', (await attr(p, '#trigger', 'aria-expanded')) === 'false');
    check('menu: has aria-haspopup', (await attr(p, '#trigger', 'aria-haspopup')) === 'menu');

    // ArrowDown on the trigger opens and focuses the first item.
    await p.focus('#trigger');
    await p.keyboard.press('ArrowDown');
    check('menu: ArrowDown opens', (await attr(p, '#trigger', 'aria-expanded')) === 'true');
    check('menu: focus moves to first item', (await active(p)) === 'm1', `got ${await active(p)}`);

    // A menu moves REAL focus, unlike a combobox.
    await p.keyboard.press('ArrowDown');
    check('menu: ArrowDown moves focus', (await active(p)) === 'm2', `got ${await active(p)}`);

    // Disabled items remain discoverable but cannot execute.
    await p.keyboard.press('ArrowDown');
    check('menu: focuses aria-disabled item', (await active(p)) === 'm3', `got ${await active(p)}`);
    await p.keyboard.press('Enter');
    check('menu: disabled item does not close or activate', (await attr(p, '#trigger', 'aria-expanded')) === 'true' && (await active(p)) === 'm3');
    await p.keyboard.press('ArrowDown');
    check('menu: moves beyond disabled item', (await active(p)) === 'm4', `got ${await active(p)}`);

    // Wraps.
    await p.keyboard.press('ArrowDown');
    check('menu: wraps to first', (await active(p)) === 'm1', `got ${await active(p)}`);

    await p.keyboard.press('End');
    check('menu: End goes last', (await active(p)) === 'm4', `got ${await active(p)}`);
    await p.keyboard.press('Home');
    check('menu: Home goes first', (await active(p)) === 'm1', `got ${await active(p)}`);

    // Type-ahead.
    await p.keyboard.press('d');
    check('menu: typeahead jumps', (await active(p)) === 'm2', `got ${await active(p)}`);

    // Escape closes AND restores focus to the trigger.
    await p.keyboard.press('Escape');
    check('menu: Escape closes', (await attr(p, '#trigger', 'aria-expanded')) === 'false');
    check('menu: Escape restores focus to trigger', (await active(p)) === 'trigger', `got ${await active(p)}`);

    // Tab must not be trapped.
    await p.keyboard.press('ArrowDown');
    await p.keyboard.press('Tab');
    check('menu: Tab closes rather than trapping', (await attr(p, '#trigger', 'aria-expanded')) === 'false');
    check('menu: Tab reaches next page control', (await active(p)) === 'after', `got ${await active(p)}`);
    await p.focus('#trigger');
    await p.keyboard.press('ArrowDown');
    await p.keyboard.press('Shift+Tab');
    check('menu: Shift+Tab reaches previous page control', (await active(p)) === 'before', `got ${await active(p)}`);

    await p.close();
  }

  /* ---------------- Tabs ---------------- */
  {
    const p = await ctx.newPage();
    await p.goto(url('tabs'));

    check('tabs: roving tabindex is one stop',
      await p.evaluate(() => {
        const tabs = Array.from(document.querySelectorAll('[role="tab"]')) as HTMLElement[];
        return tabs.filter((t) => t.tabIndex === 0).length === 1;
      }));
    check('tabs: unselected panels hidden',
      await p.evaluate(() => (document.getElementById('p2') as HTMLElement).hidden));

    await p.focus('#t1');
    await p.keyboard.press('ArrowRight');
    check('tabs: ArrowRight moves', (await active(p)) === 't2', `got ${await active(p)}`);
    check('tabs: automatic activation selects', (await attr(p, '#t2', 'aria-selected')) === 'true');
    check('tabs: panel revealed',
      await p.evaluate(() => !(document.getElementById('p2') as HTMLElement).hidden));
    check('tabs: previous panel hidden',
      await p.evaluate(() => (document.getElementById('p1') as HTMLElement).hidden));

    await p.keyboard.press('End');
    check('tabs: End goes last', (await active(p)) === 't3', `got ${await active(p)}`);
    await p.keyboard.press('ArrowRight');
    check('tabs: wraps', (await active(p)) === 't1', `got ${await active(p)}`);

    // RTL must mirror arrow direction — CSS flips the layout, the key handler
    // has to flip too.
    await p.evaluate(() => document.documentElement.setAttribute('dir', 'rtl'));
    await p.focus('#t1');
    await p.keyboard.press('ArrowLeft');
    check('tabs: RTL ArrowLeft moves forward', (await active(p)) === 't2', `got ${await active(p)}`);

    await p.close();
  }

  /* ---------------- Combobox ---------------- */
  {
    const p = await ctx.newPage();
    await p.goto(url('combobox'));

    check('combobox: role set', (await attr(p, '#input', 'role')) === 'combobox');
    check('combobox: closed initially', (await attr(p, '#input', 'aria-expanded')) === 'false');

    await p.focus('#input');
    await p.keyboard.press('ArrowDown');
    check('combobox: ArrowDown opens', (await attr(p, '#input', 'aria-expanded')) === 'true');

    // The defining property: DOM focus never leaves the input.
    check('combobox: focus STAYS on input', (await active(p)) === 'input', `got ${await active(p)}`);
    check('combobox: aria-activedescendant set', Boolean(await attr(p, '#input', 'aria-activedescendant')));
    check('combobox: first option active', (await attr(p, '#input', 'aria-activedescendant')) === 'o1');

    await p.keyboard.press('ArrowDown');
    check('combobox: cursor moves without focus', (await active(p)) === 'input');
    check('combobox: activedescendant advanced', (await attr(p, '#input', 'aria-activedescendant')) === 'o2');

    await p.keyboard.press('Enter');
    check('combobox: Enter commits value',
      await p.evaluate(() => (document.getElementById('input') as HTMLInputElement).value === 'beta'));
    check('combobox: closes after commit', (await attr(p, '#input', 'aria-expanded')) === 'false');

    // First Escape closes but keeps the text; a second clears it.
    await p.keyboard.press('ArrowDown');
    await p.keyboard.press('Escape');
    check('combobox: Escape closes', (await attr(p, '#input', 'aria-expanded')) === 'false');
    check('combobox: Escape keeps typed text',
      await p.evaluate(() => (document.getElementById('input') as HTMLInputElement).value === 'beta'));
    await p.keyboard.press('Escape');
    check('combobox: second Escape clears',
      await p.evaluate(() => (document.getElementById('input') as HTMLInputElement).value === ''));
    await p.locator('#input').fill('delta');
    check('combobox: search respects options hidden by the application', await p.locator('#unavailable').isHidden());
    await p.locator('#input').fill('gamma');
    await p.keyboard.press('ArrowDown');
    await p.keyboard.press('Enter');
    await p.keyboard.press('ArrowDown');
    check('combobox: a new search restores only available options', (await p.locator('#list [role=option]:visible').count()) === 3 && await p.locator('#unavailable').isHidden());

    await p.close();
  }

  /* ---------------- Disclosure ---------------- */
  {
    const p = await ctx.newPage();
    await p.goto(url('disclosure'));

    check('disclosure: collapsed initially', (await attr(p, '#trigger', 'aria-expanded')) === 'false');
    check('disclosure: panel hidden, not just invisible',
      await p.evaluate(() => (document.getElementById('panel') as HTMLElement).hidden));
    check('disclosure: collapsed content out of tab order',
      await p.evaluate(() => {
        const inner = document.getElementById('inner') as HTMLElement;
        return inner.offsetParent === null;
      }));

    await p.click('#trigger');
    check('disclosure: expands', (await attr(p, '#trigger', 'aria-expanded')) === 'true');
    check('disclosure: panel revealed',
      await p.evaluate(() => !(document.getElementById('panel') as HTMLElement).hidden));
    await p.close();
  }

  /* ---------------- Accordion ---------------- */
  {
    const p = await ctx.newPage();
    await p.goto(url('accordion'));
    await p.click('#ah1');
    check('accordion: first opens', (await attr(p, '#ah1', 'aria-expanded')) === 'true');
    await p.click('#ah2');
    check('accordion: second opens', (await attr(p, '#ah2', 'aria-expanded')) === 'true');
    check('accordion: single mode closes the first', (await attr(p, '#ah1', 'aria-expanded')) === 'false');

    await p.focus('#ah1');
    await p.keyboard.press('ArrowDown');
    check('accordion: ArrowDown moves between headers', (await active(p)) === 'ah2', `got ${await active(p)}`);
    await p.close();
  }

  /* ---------------- Dialog ---------------- */
  {
    const p = await ctx.newPage();
    await p.goto(url('dialog'));

    await p.click('#opener');
    check('dialog: opens', await p.evaluate(() => (document.getElementById('dlg') as HTMLDialogElement).open));
    check('dialog: focuses [autofocus], the SAFE option', (await active(p)) === 'cancel', `got ${await active(p)}`);

    // Native modal traps Tab.
    await p.keyboard.press('Tab');
    const afterTab = await active(p);
    check('dialog: Tab stays inside', afterTab === 'confirm' || afterTab === 'cancel', `got ${afterTab}`);

    await p.keyboard.press('Escape');
    check('dialog: Escape closes', await p.evaluate(() => !(document.getElementById('dlg') as HTMLDialogElement).open));
    check('dialog: focus returns to opener', (await active(p)) === 'opener', `got ${await active(p)}`);
    await p.close();
  }

  /* ---------------- Segmented ---------------- */
  {
    const p = await ctx.newPage();
    await p.goto(url('segmented'));
    check('segmented: one tab stop',
      await p.evaluate(() => {
        const items = Array.from(document.querySelectorAll('[role="radio"]')) as HTMLElement[];
        return items.filter((i) => i.tabIndex === 0).length === 1;
      }));
    await p.focus('#s1');
    await p.keyboard.press('ArrowRight');
    check('segmented: arrow moves and checks', (await attr(p, '#s2', 'aria-checked')) === 'true');
    check('segmented: previous unchecked', (await attr(p, '#s1', 'aria-checked')) === 'false');
    await p.close();
  }

  /* ---------------- Selection ---------------- */
  {
    const p = await ctx.newPage();
    await p.goto(url('selection'));
    await p.click('#r1');
    check('selection: header goes indeterminate (announced "mixed")',
      await p.evaluate(() => (document.querySelector('[data-sk-select-all]') as HTMLInputElement).indeterminate));
    await p.click('#r2');
    check('selection: header checks when all selected',
      await p.evaluate(() => {
        const h = document.querySelector('[data-sk-select-all]') as HTMLInputElement;
        return h.checked && !h.indeterminate;
      }));
    check('selection: rows marked aria-selected',
      (await attr(p, 'tbody tr', 'aria-selected')) === 'true');
    await p.close();
  }

  /* ---------------- Drawer ---------------- */
  {
    const p = await ctx.newPage();
    await p.goto(url('drawer'));

    check('drawer: closed drawer is inert (no invisible tab stops)',
      await p.evaluate(() => document.getElementById('dr')!.hasAttribute('inert')));

    await p.click('#opener');
    check('drawer: modal sets aria-modal', (await attr(p, '#dr', 'aria-modal')) === 'true');
    check('drawer: modal sets role=dialog', (await attr(p, '#dr', 'role')) === 'dialog');
    check('drawer: inert removed when open',
      await p.evaluate(() => !document.getElementById('dr')!.hasAttribute('inert')));

    await p.keyboard.press('Escape');
    check('drawer: Escape closes', await p.evaluate(() => document.getElementById('dr')!.hidden));
    check('drawer: focus restored', (await active(p)) === 'opener', `got ${await active(p)}`);
    check('drawer: inert restored on close',
      await p.evaluate(() => document.getElementById('dr')!.hasAttribute('inert')));
    await p.close();
  }

  /* ---------------- Idempotent enhance ---------------- */
  {
    const p = await ctx.newPage();
    await p.goto(url('menu'));
    const second = await p.evaluate(() => (window as any).Sekura.enhance().count);
    check('enhance: idempotent — re-running wires nothing new', second === 0, `wired ${second}`);
    await p.close();
  }


  /* ---------------- Number input ---------------- */
  {
    const p = await ctx.newPage();
    await p.goto(url('number'));

    check('number: is a spinbutton, not a bare text box',
      (await attr(p, '#n', 'role')) === 'spinbutton');
    check('number: bounds are exposed',
      (await attr(p, '#n', 'aria-valuemin')) === '1' && (await attr(p, '#n', 'aria-valuemax')) === '10');

    await p.focus('#n');
    await p.keyboard.press('ArrowUp');
    check('number: ArrowUp steps by step', (await p.inputValue('#n')) === '6');
    await p.keyboard.press('ArrowDown');
    await p.keyboard.press('ArrowDown');
    check('number: ArrowDown steps back', (await p.inputValue('#n')) === '4');

    await p.keyboard.press('End');
    check('number: End jumps to max', (await p.inputValue('#n')) === '10');
    await p.keyboard.press('ArrowUp');
    check('number: cannot exceed max', (await p.inputValue('#n')) === '10');
    await p.keyboard.press('Home');
    check('number: Home jumps to min', (await p.inputValue('#n')) === '1');

    // The whole reason type="number" is rejected.
    await p.evaluate(() => {
      const el = document.getElementById('n') as HTMLInputElement;
      el.dispatchEvent(new WheelEvent('wheel', { deltaY: -100, bubbles: true }));
    });
    check('number: the wheel does NOT change the value', (await p.inputValue('#n')) === '1');

    // Clamp on blur, not per keystroke, or "10" is untypeable when min is 5.
    await p.fill('#n', '99');
    check('number: mid-typing value is left alone', (await p.inputValue('#n')) === '99');
    await p.evaluate(() => (document.getElementById('n') as HTMLElement).blur());
    check('number: clamps on blur', (await p.inputValue('#n')) === '10');
    await p.close();
  }

  /* ---------------- Tag input ---------------- */
  {
    const p = await ctx.newPage();
    await p.goto(url('tags'));

    const tokens = () => p.$$eval('.sk-tag-input__token', (els: Element[]) => els.length);
    check('tags: initial tags rendered as tokens', (await tokens()) === 2);
    check('tags: each remove button names its own tag',
      await p.$$eval('.sk-tag-input__remove', (els: Element[]) =>
        els.every((e) => /Remove \S+/.test(e.getAttribute('aria-label') ?? ''))));

    await p.focus('#t');
    await p.keyboard.type('gamma');
    await p.keyboard.press('Enter');
    check('tags: Enter commits a tag', (await tokens()) === 3);
    check('tags: input cleared after commit', (await p.inputValue('#t')) === '');

    await p.keyboard.type('gamma');
    await p.keyboard.press('Enter');
    check('tags: duplicates rejected', (await tokens()) === 3);
    // The rejected text stays so it can be edited rather than retyped.
    check('tags: a rejected value is left in the field', (await p.inputValue('#t')) === 'gamma');

    // Backspace ARMS, it does not delete. Deleting on the first press is how a
    // tag disappears without the user meaning it.
    await p.fill('#t', '');
    await p.keyboard.press('Backspace');
    check('tags: first Backspace arms rather than removes', (await tokens()) === 3);
    check('tags: the armed token is marked',
      await p.$$eval('.sk-tag-input__token[data-armed]', (els: Element[]) => els.length === 1));
    await p.keyboard.press('Backspace');
    check('tags: second Backspace removes', (await tokens()) === 2);

    check('tags: the whole control is one tab stop',
      await p.evaluate(() => {
        const stops = Array.from(
          document.querySelectorAll('.sk-tag-input [tabindex]:not([tabindex="-1"]), .sk-tag-input input, .sk-tag-input button')
        ).filter((el) => (el as HTMLElement).tabIndex >= 0);
        return stops.length === 1;
      }));
    await p.close();
  }

  /* ---------------- Toolbar ---------------- */
  {
    const p = await ctx.newPage();
    await p.goto(url('toolbar'));

    check('toolbar: has the role', (await attr(p, '#tb', 'role')) === 'toolbar');
    check('toolbar: exactly one control is tabbable',
      await p.$$eval('#tb button', (els: Element[]) => els.filter((e) => (e as HTMLElement).tabIndex === 0).length === 1));

    await p.focus('#b1');
    await p.keyboard.press('ArrowRight');
    check('toolbar: ArrowRight moves focus', (await active(p)) === 'b2');
    await p.keyboard.press('End');
    check('toolbar: End goes to the last control', (await active(p)) === 'b3');
    await p.keyboard.press('ArrowRight');
    check('toolbar: arrows wrap', (await active(p)) === 'b1');

    // The entire point: Tab leaves the toolbar rather than walking it.
    await p.keyboard.press('Tab');
    check('toolbar: Tab exits rather than visiting every button', (await active(p)) === 'after');
    await p.close();
  }

  /* ---------------- Date picker ---------------- */
  {
    const p = await ctx.newPage();
    await p.goto(url('datepicker'));

    check('datepicker: closed initially', (await attr(p, '#dt', 'aria-expanded')) === 'false');
    check('datepicker: panel is a modal dialog',
      (await attr(p, '#dp', 'role')) === 'dialog' && (await attr(p, '#dp', 'aria-modal')) === 'true');

    await p.click('#dt');
    check('datepicker: opens', (await attr(p, '#dt', 'aria-expanded')) === 'true');
    check('datepicker: focus lands inside the grid',
      await p.evaluate(() => document.activeElement?.classList.contains('sk-calendar__day') ?? false));
    check('datepicker: grid is one tab stop',
      await p.$$eval('.sk-calendar__day', (els: Element[]) => els.filter((e) => (e as HTMLElement).tabIndex === 0).length === 1));
    check('datepicker: every day carries a full date label',
      await p.$$eval('.sk-calendar__day', (els: Element[]) =>
        els.every((e) => (e.getAttribute('aria-label') ?? '').length > 8)));
    check('datepicker: six rows always, so the panel does not reflow',
      await p.$$eval('.sk-calendar__grid tbody tr', (els: Element[]) => els.length === 6));

    await p.keyboard.press('ArrowRight');
    check('datepicker: ArrowRight moves a day',
      await p.evaluate(() => document.activeElement?.getAttribute('data-date') === '2026-08-22'));
    await p.keyboard.press('ArrowDown');
    check('datepicker: ArrowDown moves a week',
      await p.evaluate(() => document.activeElement?.getAttribute('data-date') === '2026-08-29'));
    await p.keyboard.press('PageDown');
    check('datepicker: PageDown moves a month',
      await p.evaluate(() => document.activeElement?.getAttribute('data-date') === '2026-09-29'));

    await p.keyboard.press('Enter');
    check('datepicker: Enter writes the value into the input',
      (await p.inputValue('#d')) === '2026-09-29');
    check('datepicker: selecting closes', (await attr(p, '#dt', 'aria-expanded')) === 'false');
    check('datepicker: focus returns to the trigger', (await active(p)) === 'dt');

    await p.click('#dt');
    await p.keyboard.press('Escape');
    check('datepicker: Escape closes', (await attr(p, '#dt', 'aria-expanded')) === 'false');
    check('datepicker: Escape restores focus', (await active(p)) === 'dt');
    check('datepicker: closed panel is hidden',
      await p.evaluate(() => (document.getElementById('dp') as HTMLElement).hidden));
    // The meaningful test is not "no tabindex=0 exists" — a tabindex inside a
    // hidden element is already out of the tab order. It is whether Tab from
    // the trigger reaches the next control instead of falling into the panel.
    await p.focus('#dt');
    await p.keyboard.press('Tab');
    check('datepicker: Tab past a closed picker skips the calendar', (await active(p)) === 'after');

    await p.click('#dt');
    check('datepicker: days before min are disabled and say why',
      await p.evaluate(() => {
        const el = document.querySelector('[data-date="2026-08-09"]');
        return !el || (el.getAttribute('aria-disabled') === 'true' && Boolean(el.getAttribute('data-why')));
      }));
    await p.close();
  }

  await browser.close();
  server.close();

  console.log('Sekura behaviour tests');
  console.log('='.repeat(64));
  console.log(`${passed} passed, ${failures.length} failed`);
  if (failures.length) {
    console.log('');
    for (const f of failures) console.log(`  ✗ ${f}`);
    process.exit(1);
  }
  console.log('');
  console.log('Keyboard and ARIA contracts verified against a real DOM.');
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
