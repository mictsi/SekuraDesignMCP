/** Exercise application-owned outcomes in the live component examples. */
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { createDemoServer } from './demo-server.mjs';

const server = createDemoServer();
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = 'http://127.0.0.1:' + server.address().port + '/';
const browser = await chromium.launch();
try {
  for (const width of [1440, 360]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce',
      colorScheme: width === 360 ? 'dark' : 'light' });
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const preview = page.locator('[data-docs-component-preview]');
    const $ = selector => preview.locator(selector);
    const focused = locator => locator.evaluate(el => el === document.activeElement);
    async function open(id, query = '') {
      await page.goto(base + 'component-' + id + '.html' + query);
      assert.equal(await preview.getAttribute('data-docs-component-preview'), id);
      await preview.scrollIntoViewIfNeeded();
    }

    await open('pagination', '?page=1');
    const prev = $('[rel=prev]'), next = $('[rel=next]');
    assert.equal(await prev.getAttribute('aria-disabled'), 'true');
    assert.equal(await prev.getAttribute('href'), null);
    assert.match(await $('[role=status]').innerText(), /1–2 of 6/);
    await next.press('Enter');
    assert.equal(await focused(next), true);
    assert.match(await $('.sk-pagination__page[aria-current]').textContent(), /page 2/);
    assert.equal(new URL(page.url()).searchParams.get('page'), '2');
    await next.click();
    assert.equal(await next.getAttribute('aria-disabled'), 'true');
    assert.match(await $('ul[aria-label]').innerText(), /Website redesign/);
    await page.goBack();
    assert.match(await $('[role=status]').innerText(), /3–4 of 6/);
    if (width <= 480) await prev.click();
    else await $('.sk-pagination__page').first().click();
    assert.match(await $('ul[aria-label]').innerText(), /Accessibility audit/);

    for (const [command, destination] of [['Settings', 'settings'], ['Projects', 'list']]) {
      await open('command-palette');
      await $('[data-sk-palette-open]').click();
      await $('[role=combobox]').fill(command);
      if (command === 'Settings') await page.keyboard.press('Enter');
      else await $('[data-value=projects]').click();
      await page.waitForURL(base + 'example-' + destination + '.html');
    }

    await open('form-field');
    const hostname = $('#hostname'), reminder = $('#reminder');
    await hostname.fill('web-01');
    assert.equal(await hostname.getAttribute('aria-invalid'), null);
    assert.equal(await hostname.getAttribute('aria-describedby'), 'hostname-hint');
    await hostname.fill('Wrong');
    assert.equal(await $('#hostname-error').isVisible(), false);
    await reminder.fill('31');
    assert.equal(await $('#hostname-error').isVisible(), true);
    await reminder.press('Tab');
    assert.equal(await reminder.getAttribute('aria-describedby'), 'reminder-hint reminder-error');
    await reminder.fill('30');
    assert.equal(await $('#reminder-error').isVisible(), false);
    await $('#filter-project').fill('WEB');
    await $('[type=reset]').click();
    assert.equal(await $('#filter-project').inputValue(), '');
    await $('#filter-project').fill('WEB');
    await $('#filter-through').fill('2026-09-01');
    await $('[type=submit]').click();
    await page.waitForURL('**/example-list.html?*');
    assert.equal(await page.locator('#project-q').inputValue(), 'WEB');
    assert.equal(await page.locator('#due-to').inputValue(), '2026-09-01');

    await open('stack');
    await $('#stack-name').fill('Release checks');
    await $('#stack-owner').fill('Sam Lee');
    await $('[type=submit]').click();
    assert.match(await $('#stack-result').innerText(), /Release checks.*Sam Lee/);
    await $('#stack-name').fill('  ');
    await $('[type=submit]').click();
    assert.equal(await focused($('#stack-name')), true);
    await $('[type=reset]').click();
    assert.equal(await $('#stack-name').inputValue(), 'Release checks');
    assert.equal(await $('#stack-name').evaluate(el => el.validity.valid), true);

    await open('alert');
    const check = $('.sk-alert__actions button');
    await check.click();
    assert.match(await $('.sk-alert--success').innerText(), /Both people joined/);
    await check.click();
    await $('.sk-alert__dismiss').press('Enter');
    assert.equal(await $('.sk-alert--danger').isVisible(), false);
    assert.equal(await focused(check), true);

    await open('toast');
    const replay = $('.sk-cluster button');
    await $('.sk-toast__action').click();
    assert.match(await preview.innerText(), /Website redesign restored/);
    assert.equal(await $('.sk-toast').count(), 0);
    await replay.click();
    await $('.sk-toast__dismiss').press('Enter');
    assert.equal(await focused(replay), true);
    assert.equal(await $('.sk-toast').count(), 0);
    assert.equal(await page.locator('body > .sk-toast-region .sk-toast').count(), 0);

    await open('empty-state');
    await $('.sk-empty-state button').click();
    assert.equal(await $('li').count(), 6);
    await preview.getByRole('button', { name: 'Restore filters' }).click();
    assert.equal(await focused($('.sk-empty-state button')), true);

    await open('error-boundary');
    await $('.sk-error-boundary button').click();
    assert.equal(await focused($('.sk-card__title')), true);
    assert.match(await preview.innerText(), /Ana completed/);
    await preview.getByRole('button', { name: 'Reset example' }).click();
    assert.equal(await focused($('.sk-error-boundary button')), true);

    // Let the same demonstration run both ways, without a real nine-second wait.
    await page.clock.install();
    await open('loading-screen');
    assert.equal(await $('[data-slow-notice]').isVisible(), false);
    await page.clock.fastForward(5100);
    await $('[data-slow-notice] button').click();
    await page.clock.fastForward(10000);
    assert.match(await preview.innerText(), /Loading cancelled/);
    await preview.getByRole('button', { name: 'Load again' }).click();
    await page.clock.fastForward(9200);
    assert.equal(await $('li').count(), 6);
    assert.equal(await $('.sk-loading').getAttribute('aria-busy'), 'false');
    assert.equal(await focused(preview.getByRole('button', { name: 'Load again' })), true);
    assert.deepEqual(errors, []);
    console.log('PASS nine interactive component previews at ' + width + 'px');
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
}
