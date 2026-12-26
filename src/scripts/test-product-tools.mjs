/** Browser checks for production markup, local workflow examples and copied theme scopes. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createDemoServer } from './demo-server.mjs';
import { chromium } from 'playwright-core';
import { components } from '../../dist/data/components/index.js';
import { layouts } from '../../dist/data/layouts.js';
import { contrastRatio } from '../../dist/lib/color.js';

const browser = await chromium.launch();
const server = createDemoServer();
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = 'http://127.0.0.1:' + server.address().port + '/';
const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1400, height: 900 } });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
const go = file => page.goto(base + file + '.html');
const tool = id => page.locator('.sk-' + id).first();
const action = (id, name) => tool(id).locator('[data-action="' + name + '"]').first();
const click = (id, name) => action(id, name).click();
const feedback = id => tool(id).locator('[data-feedback]').textContent();
page.setDefaultTimeout(4500);

try {
  await go('workflows');
  await page.locator('#scheduled').waitFor();
  await page.locator('#start-time').fill('13:40');
  assert.equal(await page.locator('#start-time').inputValue(), '13:40');
  await page.locator('#start-time').fill('');
  assert.equal(await page.locator('#start-time').evaluate(el => el.checkValidity()), false);
  await tool('contextual-help').locator('summary').press('Enter');
  assert.equal(await tool('contextual-help').locator('details p').isVisible(), true);
  await tool('contextual-help').locator('summary').press('Space');
  assert.equal(await tool('contextual-help').locator('details p').isVisible(), false);
  await tool('chart').locator('summary').press('Enter');
  assert.deepEqual(await tool('chart').locator('tbody td').allTextContents(), ['24', '12']);
  await tool('chart').locator('summary').press('Enter');
  assert.equal(await page.locator('#occurrence option').count(), 3);
  assert.equal(await page.locator('#occurrence').evaluate(el => el.checkValidity()), false);
  await page.locator('#occurrence').selectOption({ index: 2 });
  const instant = page.locator('[name=instant]');
  assert.equal(await instant.inputValue(), '2026-10-25T01:30:00.000Z');
  await page.locator('#scheduled').fill('2026-03-29T02:30');
  assert.match(await feedback('date-time-picker'), /does not exist/);
  assert.equal(await instant.inputValue(), '');
  await page.locator('#scheduled-zone').selectOption('Asia/Kolkata');
  assert.equal(await instant.inputValue(), '2026-03-28T21:00:00.000Z');
  await page.locator('#otp').fill('001002');
  assert.equal(await page.locator('#otp').evaluate(el => el.checkValidity()), true);
  await page.locator('[data-sk-password-toggle]').click();
  assert.equal(await page.locator('#login-secret').getAttribute('type'), 'text');

  await page.evaluate(() => {
    document.addEventListener('sk:combobox:select', e => window.person = e.detail.value);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: () => Promise.reject(new Error('Denied')) } });
  });
  await page.locator('#assignee').fill('Sam');
  await page.getByRole('option', { name: /Engineering/ }).click();
  assert.equal(await page.evaluate(() => window.person), 'person-1');
  assert.match(await page.locator('#assignee').inputValue(), /Engineering/);
  assert.equal(await page.locator('[name=assigneeId]').inputValue(), 'person-1');
  await page.locator('#assignee').fill('Unknown');
  assert.equal(await page.locator('[name=assigneeId]').inputValue(), '');
  await page.locator('#assignee').press('Escape');
  await click('sensitive-value', 'reveal');
  await click('sensitive-value', 'copy');
  assert.match(await feedback('sensitive-value'), /unavailable/);
  await click('copyable-value', 'copy');
  assert.equal(await page.locator('#private-reference').getAttribute('type'), 'password');
  assert.equal(await feedback('sensitive-value'), 'Reference hidden.');
  assert.match(await feedback('copyable-value'), /unavailable/);
  assert.equal(await action('sensitive-value', 'copy').isDisabled(), true);

  const save = name => click('save-bar', name);
  for (const reason of ['Offline', 'Session expired', 'Newer revision', 'Service unavailable']) {
    await page.locator('#draft').fill('Retain draft for ' + reason);
    await page.locator('#connection').selectOption(reason);
    await save('save');
    await save('resume');
    assert.equal(await page.locator('#draft').inputValue(), 'Retain draft for ' + reason);
    assert.equal(await action('save-bar', 'save').isEnabled(), true);
    await save('save');
    assert.match(await feedback('save-bar'), /saved/);
  }
  await page.locator('#draft').fill('Uncommitted');
  await save('discard');
  assert.equal(await page.locator('#draft').inputValue(), 'Retain draft for Service unavailable');
  await page.locator('#draft').fill('Another revision');
  await page.locator('#connection').selectOption('Newer revision');
  await save('save');
  await page.evaluate(() => {
    window.recoveryActions = [];
    document.addEventListener('sk:product:action', e => {
      if (e.detail.tool === 'save-bar') window.recoveryActions.push(e.detail.action);
    });
  });
  await save('latest');
  assert.equal(await page.locator('#draft').inputValue(), 'Review the revised plan on 16 July.');
  assert.deepEqual(await page.evaluate(() => window.recoveryActions), ['latest'], 'One recovery command per user action');
  await page.locator('#document-body').fill('Do not lose this');
  await tool('open-documents').getByRole('button', { name: 'Launch plan', exact: true }).click();
  await tool('open-documents').getByRole('button', { name: 'Meeting notes (unsaved)', exact: true }).click();
  await click('open-documents', 'close');
  await click('open-documents', 'keep');
  assert.equal(await page.locator('#document-body').inputValue(), 'Do not lose this');
  await click('open-documents', 'close');
  await click('open-documents', 'remove');
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Launch plan');
  await click('revision-history', 'restore');
  assert.match(await tool('revision-history').locator('[data-current]').textContent(), /15 July/);
  await page.locator('#reply').fill('<form>Review</form>');
  await click('comment-thread', 'post');
  assert.equal(await tool('comment-thread').locator('form').count(), 0);
  await click('comment-thread', 'resolve');
  assert.equal(await page.locator('#reply').isDisabled(), true);
  await click('comment-thread', 'resolve');
  await page.locator('#audit-filter').selectOption('Denied');
  assert.equal(await tool('audit-log').locator('li:visible').count(), 1);
  assert.doesNotMatch(await tool('notification-center').textContent(), /ready to download/i);
  await click('notification-center', 'read');
  await click('notification-center', 'unread');
  assert.equal(await tool('notification-center').locator('li:visible').count(), 0);

  const ai = name => click('ai-review', name);
  const published = tool('ai-review').locator('[data-current]');
  const original = await published.textContent();
  await ai('generate');
  await ai('stop');
  assert.equal(await action('ai-review', 'approve').isDisabled(), true);
  await ai('reject');
  await tool('ai-review').locator('[data-fail]').check();
  await ai('generate');
  await page.locator('#note-source').focus();
  await tool('ai-review').getByText(/Incomplete response/).first().waitFor();
  assert.equal(await page.evaluate(() => document.activeElement.id), 'note-source', 'A delayed interruption leaves the user in their current field');
  assert.equal(await action('ai-review', 'approve').isDisabled(), true);
  await ai('generate');
  await page.locator('#note-source').focus();
  await tool('ai-review').locator('[data-action=approve]:enabled').waitFor();
  assert.equal(await page.evaluate(() => document.activeElement.id), 'note-source', 'An arriving proposal must not redirect typing');
  await page.locator('#proposal').fill('Human reviewed.');
  assert.equal(await published.textContent(), original);
  await ai('approve');
  assert.equal(await published.textContent(), 'Human reviewed.');
  await ai('undo');
  assert.equal(await published.textContent(), original);
  const job = name => click('background-jobs', name);
  await job('run');
  await job('stop');
  assert.match(await tool('notification-center').textContent(), /Export cancelled/);
  await tool('background-jobs').locator('[data-fail]').check();
  await job('run');
  await tool('background-jobs').getByText(/Export interrupted/).waitFor();
  await job('run');
  const download = page.waitForEvent('download');
  await tool('background-jobs').locator('a').waitFor();
  assert.equal(await page.evaluate(() => document.activeElement.hasAttribute('data-download')), true);
  await tool('background-jobs').locator('a').click();
  assert.equal((await download).suggestedFilename(), 'projects.csv');

  const file = page.locator('#preview-file');
  await file.setInputFiles({ name: 'sample.txt', mimeType: 'text/plain', buffer: Buffer.from('<img src=x>') });
  assert.equal(await tool('file-preview').locator('pre').textContent(), '<img src=x>');
  await file.setInputFiles({ name: 'page.html', mimeType: 'text/html', buffer: Buffer.from('<img src=x>') });
  assert.match(await feedback('file-preview'), /unavailable/);
  assert.equal(await tool('file-preview').locator('img,iframe,object').count(), 0);
  await click('command-history', 'sort-name');
  await click('command-history', 'sort-count');
  await tool('command-history').locator('[data-recent] button').last().click();
  assert.match(await tool('command-history').locator('[data-records] li').first().textContent(), /Design/);
  await click('command-history', 'clear');
  await action('shortcuts', 'next').press('Alt+j');
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Design');
  await click('shortcuts', 'shortcuts');
  await action('shortcuts', 'next').press('Alt+j');
  assert.equal(await page.evaluate(() => document.activeElement.dataset.action), 'next');
  await click('shortcuts', 'shortcuts');
  await action('shortcuts', 'next').press('Alt+j');
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Research');
  await action('reorder-list', 'down').press('Enter');
  assert.equal(await tool('reorder-list').locator('li span').first().textContent(), 'Publish');
  assert.match(await feedback('reorder-list'), /position 2/);
  await page.locator('#note-source').fill('<img src=x>');
  await page.locator('#note-source').selectText();
  await click('rich-text-editor', 'bold');
  assert.equal(await tool('rich-text-editor').locator('strong img').count(), 0);
  assert.equal(await tool('rich-text-editor').locator('[data-preview] strong').textContent(), '<img src=x>');
  await page.locator('#content-share').press('End');
  assert.match(await feedback('split-pane'), /65%/);
  await page.evaluate(() => { window.print = () => window.printed = true; });
  await click('print-report', 'print');
  assert.equal(await page.evaluate(() => window.printed), true);
  await page.emulateMedia({ media: 'print' });
  assert.equal(await page.locator('#report').isVisible(), true);
  assert.equal(await page.locator('#draft').isVisible(), false);
  await page.emulateMedia({ media: 'screen' });

  // Prevent a local action and observe the stable, non-sensitive event contract.
  await page.evaluate(() => {
    document.addEventListener('sk:product:action', e => { window.observed = e.detail; e.preventDefault(); }, { once: true });
  });
  await click('sensitive-value', 'reveal');
  assert.deepEqual(await page.evaluate(() => window.observed), { tool: 'sensitive-value', action: 'reveal' });
  assert.equal(await page.locator('#private-reference').getAttribute('type'), 'password');
  await page.setViewportSize({ width: 320, height: 860 });
  for (const dir of ['ltr', 'rtl']) {
    await page.evaluate(dir => document.documentElement.dir = dir, dir);
    const bars = await tool('chart').locator('meter').evaluateAll(nodes => nodes.map(n => n.getBoundingClientRect()));
    assert.equal(bars[0].x, bars[1].x, dir + ' chart bar origins');
    assert.equal(bars[0].width, bars[1].width, dir + ' chart meter scales');
    for (const id of ['notification-center', 'audit-log', 'comment-thread']) {
      const padding = await tool(id).locator('ol').evaluate(list => parseFloat(getComputedStyle(list).paddingInlineStart));
      assert.ok(padding >= 32, id + ' needs space for numbered markers inside the border');
    }
  }
  await page.evaluate(() => document.documentElement.dir = 'ltr');
  assert.ok(await page.getByRole('link', { name: 'Sekura design system home', exact: true }).isVisible());
  await tool('overflow-actions').locator('summary').click();
  await action('overflow-actions', 'print').press('Escape');
  assert.equal(await page.evaluate(() => document.activeElement.tagName), 'SUMMARY');
  await page.reload();
  await tool('background-jobs').locator('[data-download]').waitFor();
  assert.match(await tool('notification-center').textContent(), /Export ready to download/);
  assert.equal(await feedback('notification-center'), '1 unread.');
  await click('notification-center', 'read');
  await page.reload();
  assert.equal(await feedback('notification-center'), 'No unread notifications.');
  await job('run');
  await page.reload();
  await tool('background-jobs').locator('[data-download]').waitFor();
  assert.equal(await feedback('notification-center'), '1 unread.');
  await go('workbench');
  const state = page.locator('#bench-state');
  const row = page.locator('[data-sk-size-row="md"]');
  await state.selectOption('busy');
  assert.equal(await row.locator(':enabled').count(), 0, 'Busy preview locks steppers and fields');
  await state.selectOption('invalid');
  assert.equal(await row.locator('[aria-invalid=true]').count(), 3);
  assert.equal(await row.locator('[aria-describedby="bench-md-help"]').count(), 3);
  await page.waitForFunction(() => {
    const row = document.querySelector('[data-sk-size-row="md"]');
    const borders = [...row.querySelectorAll(':scope > :is(input, select, .sk-input-group)')].map(el => getComputedStyle(el).borderTopColor);
    return borders.length === 3 && new Set(borders).size === 1;
  });
  await state.selectOption('rest');
  await row.locator('input').first().fill('Production review');
  await row.locator('[data-sk-bench-button]').click();
  assert.match(await page.locator('#bench-md-help').textContent(), /Production review/);
  const filters = page.locator('[data-sk-alignment-filters]');
  const visible = page.locator('[data-bench-runs] tr:visible');
  await page.locator('#bench-run-query').fill('Production');
  await filters.locator('[type=submit]').click();
  assert.equal(await visible.count(), 1);
  assert.match(await visible.textContent(), /run-002/);
  await page.locator('#bench-run-from').fill('2026-07-16');
  await filters.locator('[type=submit]').click();
  assert.equal(await visible.count(), 0);
  await filters.locator('[type=reset]').click();
  assert.equal(await visible.count(), 3);
  const compare = page.locator('[data-sk-alignment-compare] [type=submit]');
  await compare.click();
  assert.match(await page.locator('[data-sk-alignment-compare-state]').textContent(), /\+7/);
  await page.locator('#bench-candidate').fill('run-001');
  await compare.click();
  assert.match(await page.locator('[data-sk-alignment-compare-state]').textContent(), /later/);
  await go('example-detail');
  await page.goto(base + 'example-detail.html?project=accessibility');
  assert.equal(await page.locator('.docs-product-open li').count(), 2);
  assert.match(await page.locator('.docs-product-open [aria-current]').textContent(), /accessibility/i);
  await page.locator('[data-sk-persistent-nav]').click();
  await page.locator('.docs-product-open button').last().click();
  assert.equal(await page.locator('.docs-product-open li').count(), 1);
  await page.keyboard.press('Escape');
  await page.evaluate(() => document.documentElement.style.fontSize = '200%');
  assert.ok(await page.locator('.docs-product-header').evaluate(el => el.clientHeight < 150 && el.scrollWidth <= el.clientWidth));
  assert.deepEqual(errors, []);

  // Mount real copied fragments inside an opposing theme, without docs styling.
  const css = readFileSync('dist-css/sekura.css', 'utf8');
  for (const layout of layouts) assert.ok(css.includes(layout.css), layout.id);
  for (const id of ['list-page', 'list-detail']) {
    await page.setContent(layouts.find(l => l.id === id).html);
    await page.addStyleTag({ content: css });
    await page.addScriptTag({ path: 'dist-js/sekura.iife.js' });
    await page.evaluate(() => { window.controllers = Sekura.enhance(); });
    if (id === 'list-page') {
      await page.locator('[data-value=dense]').click();
      assert.equal(await page.locator('#project-results').getAttribute('data-sk-density'), 'dense');
      await page.locator('[data-sk-select-all]').check();
      assert.match(await page.locator('[data-sk-selection-count]').textContent(), /2 projects selected/);
      await page.locator('[data-sk-clear-selection]').click();
      assert.equal(await page.locator('#project-actions').isVisible(), false);
      await page.locator('[data-sk-popover-trigger]').click();
      assert.ok(await page.locator('#filters').isVisible());
      await page.keyboard.press('Escape');
    } else {
      await page.locator('[data-sk-drawer-open]').click();
      assert.equal(await page.locator('#task-details').getAttribute('aria-modal'), 'true');
      await page.keyboard.press('Escape');
      assert.ok(await page.locator('#task-details').isHidden());
    }
    await page.evaluate(() => window.controllers.destroy());
  }
  const snippets = components.filter(c => !/<(html|body|main|script)\b/i.test(c.html));
  await page.setContent('<!doctype html><html lang="en"><body></body></html>');
  await page.addStyleTag({ content: css });
  // Keep each fragment isolated so duplicate IDs and page-wide component
  // selectors cannot change the measured foreground/background combination.
  await page.evaluate(views => {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(document.querySelector('style').textContent);
    for (const { id, html } of views) {
      const host = document.createElement('section');
      host.dataset.component = id;
      const shadow = host.attachShadow({ mode: 'open' });
      shadow.adoptedStyleSheets = [sheet];
      const content = document.createElement('div');
      content.innerHTML = html;
      shadow.append(content);
      document.body.append(host);
    }
  }, snippets.map(({ id, html }) => ({ id, html })));
  const failures = [];
  let checked = 0;
  for (const theme of ['dark', 'light', 'hc-light', 'hc-dark']) {
    const pairs = await page.evaluate(theme => {
      document.documentElement.dataset.skTheme = theme.endsWith('light') ? 'dark' : 'light';
      const pairs = [];
      const hosts = [...document.querySelectorAll('section[data-component]')];
      hosts.forEach(host => { host.shadowRoot.firstElementChild.dataset.skTheme = theme; });
      for (const host of hosts) {
        const scope = host.shadowRoot.firstElementChild;
        const styles = new Map();
        const css = el => {
          if (!styles.has(el)) styles.set(el, getComputedStyle(el));
          return styles.get(el);
        };
        for (const el of [scope, ...scope.querySelectorAll('*')]) {
          if (!el.getClientRects().length || css(el).visibility !== 'visible' ||
              el.closest('.sk-visually-hidden, [hidden]') || el.getBoundingClientRect().width <= 1) continue;
          if (el !== scope && ![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) &&
              !(el.matches('input,textarea') && el.value)) continue;
          let surface = el;
          while (surface && css(surface).backgroundColor === 'rgba(0, 0, 0, 0)') surface = surface.parentElement;
          if (!surface) throw new Error('Missing local canvas on ' + host.dataset.component);
          const fg = css(el).color;
          const bg = css(surface).backgroundColor;
          // Translucent overlays and gradients have dedicated rendered-state checks.
          if (!fg.startsWith('rgb(') || !bg.startsWith('rgb(') || css(surface).backgroundImage !== 'none') continue;
          const size = parseFloat(css(el).fontSize);
          const large = size >= 24 || (size >= 18.67 && Number(css(el).fontWeight) >= 700);
          pairs.push([host.dataset.component, el.className, fg, bg, large ? 3 : 4.5]);
        }
      }
      return pairs;
    }, theme);
    for (const [id, selector, fg, bg, minimum] of pairs) {
      const rgb = color => {
        const [r, g, b] = color.match(/[\d.]+/g).map(Number);
        return { r, g, b };
      };
      checked++;
      if (contrastRatio(rgb(fg), rgb(bg)) < minimum) failures.push({ theme, id, selector, bg, fg });
    }
  }
  assert.ok(checked > 1000, checked);
  assert.deepEqual(failures, []);
  console.log(`Workflow actions, draft recovery, DST, AI approval, safety checks and ${checked} color checks in ${snippets.length} copied theme scopes across 4 themes passed.`);
} finally {
  await browser.close();
  server.close();
}
