/** Verify the published grid lab, including isolated controller ownership and failure paths. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createDemoServer } from './demo-server.mjs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';

const browser = await chromium.launch({ executablePath: process.env.SK_BROWSER || process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH });
// Use a stable origin for persisted views. Storage for file URLs can be
// partitioned per document, including across a reload of the same path.
const server = createDemoServer();
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1660, height: 980 } });
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(5000);
  await page.goto('http://127.0.0.1:' + server.address().port + '/grid-lab.html');
  const grid = page.locator('.sk-data-grid__ui');
  const label = name => grid.getByLabel(name, { exact: true });
  const button = name => grid.getByRole('button', { name, exact: true });
  const panel = name => grid.locator('summary').getByText(name, { exact: true }).click();
  const status = () => grid.locator('[role=status]').textContent();
  const active = () => page.evaluate(() => document.activeElement?.dataset.gridFocus);
  const key = value => page.keyboard.press(value);
  await grid.waitFor();
  for (const width of [1280, 1366, 1440, 1660]) {
    await page.setViewportSize({ width, height: 980 });
    const results = grid.locator('.sk-data-grid__results');
    assert.ok(await results.evaluate(el => el.scrollWidth <= el.clientWidth),
      'Initial columns including record actions should fit at ' + width + 'px');
  }
  async function checkAccessibility() {
    await page.addScriptTag({ content: readFileSync(resolve('node_modules/axe-core/axe.min.js'), 'utf8') });
    const violations = await page.evaluate(async () => (await axe.run(document.querySelector('.sk-data-grid'))).violations
      .map(v => [v.id, v.nodes.map(n => n.target)]));
    assert.deepEqual(violations, []);
  }
  await checkAccessibility();
  assert.equal(await status(), '1–6 of 24 records');
  assert.equal(await grid.locator('table [tabindex="0"]').count(), 1);
  await label('Select this page').focus();
  await key('ArrowDown'); await key('ArrowRight'); await key('ArrowRight');
  assert.equal(await active(), 'field-owner');
  await key('F2');
  await label('Edit Owner').fill(''); await key('Enter');
  assert.equal(await label('Edit Owner').getAttribute('aria-invalid'), 'true');
  await key('Escape');
  assert.equal(await active(), 'field-owner');
  await key('Enter');
  await label('Edit Owner').fill('Mia <Admin>'); await key('Enter');
  await button('Edit Owner for Atlas billing, Mia <Admin>').waitFor();
  assert.equal(await grid.locator('admin').count(), 0);
  await key('Control+End');
  assert.equal(await active(), 'inspect');
  await key('Control+Home');
  assert.equal(await active(), 'select');
  await grid.evaluate(el => el.dir = 'rtl');
  await key('ArrowLeft');
  assert.equal(await active(), 'field-service');
  await grid.evaluate(el => el.dir = 'ltr');
  await button('Expand details for Atlas billing').click();
  assert.equal(await button('Hide details for Atlas billing').getAttribute('aria-expanded'), 'true');
  await button('Inspect Atlas billing').click();
  assert.match(await grid.locator('.sk-record-inspector').textContent(), /Mia <Admin>/);
  await key('Escape');
  assert.equal(await active(), 'inspect');

  await panel('Columns');
  await label('Region').uncheck();
  await button('Move Issues earlier').click();
  await label('Owner width in rem').fill('13'); await key('Tab');
  await button('Pin Owner').click();
  assert.equal(await grid.locator('thead th').nth(1).evaluate(el => el.style.inlineSize), '13rem');
  assert.equal(await grid.locator('thead th').nth(1).evaluate(el => getComputedStyle(el).position), 'sticky');
  await panel('Columns');
  await label('Density').selectOption('Dense');
  await button('Sort by Issues').click();
  assert.equal(await grid.locator('thead [aria-sort]').getAttribute('aria-sort'), 'ascending');
  await panel('Filters');
  await label('Field').selectOption('state');
  await label('Condition').selectOption('is');
  await label('Value').fill('Ready'); await key('Enter');
  assert.match(await status(), /of 12 records/);
  await label('Field').selectOption('region');
  await label('Value').fill('North'); await button('Add filter').click();
  assert.match(await status(), /of 4 records/);
  await label('Match rules').selectOption('Any');
  assert.match(await status(), /of 16 records/);
  await button('Remove filter Region is “North”').click();
  await panel('Saved views');
  await label('View name').fill('Ready services'); await button('Save view').click();
  assert.equal(await status(), 'Saved “Ready services”.');
  await button('Apply Ready services').waitFor();
  const savedState = () => page.evaluate(() => localStorage.getItem(document.querySelector('.sk-data-grid').dataset.gridViewKey));
  const persisted = await savedState();
  assert.equal(JSON.parse(persisted)[0][0], 'Ready services');
  await button('Reset view').click();
  assert.match(await status(), /of 24 records/);
  await page.reload(); await grid.waitFor();
  assert.equal(await savedState(), persisted);
  const savedViews = grid.locator('details.sk-saved-views');
  await savedViews.locator('[aria-label="Apply Ready services"]').waitFor({ state: 'attached' });
  if (!await savedViews.evaluate(el => el.open)) await panel('Saved views');
  await button('Apply Ready services').click();
  assert.match(await status(), /of 12 records/);
  assert.equal(await label('Density').inputValue(), 'Dense');
  assert.equal(await grid.locator('thead th').nth(1).evaluate(el => el.style.inlineSize), '13rem');
  await button('Delete Ready services').click();
  await button('Reset view').click();
  await label('Search all fields').fill('No such service');
  assert.equal(await status(), '0 records');
  await button('Reset filters').click();
  await page.evaluate(() => {
    window.updates = [];
    document.addEventListener('sk:grid:bulk', event => window.updates.push(event.detail));
  });
  await label('Select this page').check();
  await button('Select all 24 matching').click();
  await button('Mark reviewed (24)').click();
  await button('Retry Harbour search').click();
  assert.equal(await status(), '1 updated. 0 failed.');
  const updates = await page.evaluate(() => window.updates);
  assert.deepEqual(updates[0].failed, ['svc-102']);
  assert.deepEqual(updates[1], { ids: ['svc-102'], failed: [] });
  assert.equal(await grid.locator('.sk-data-grid__flag').count(), 6);

  const owner = button('Edit Owner for Atlas billing, Jo Lim');
  await owner.focus();
  await page.setViewportSize({ width: 320, height: 800 });
  await grid.locator('.sk-data-grid__cards').waitFor();
  assert.equal(await owner.evaluate(el => el === document.activeElement), true, 'Keep the focused record through card reflow');
  await page.setViewportSize({ width: 1280, height: 980 });
  await grid.locator('[role="grid"]').waitFor();
  assert.equal(await owner.evaluate(el => el === document.activeElement), true, 'Keep the focused record through table reflow');
  await page.setViewportSize({ width: 320, height: 800 });
  await grid.locator('.sk-data-grid__cards').waitFor();
  assert.equal(await grid.getByRole('listitem').count(), 6);
  await panel('Columns'); await panel('Filters');
  assert.equal(await grid.evaluate(el => el.scrollWidth <= el.clientWidth + 1), true);
  await button('Next').click();
  assert.match(await status(), /7–12/);
  await button('Inspect Account directory').click();
  await button('Close details').click();
  assert.equal(await active(), 'inspect');
  await checkAccessibility();

  // The host can replace the automatic example with its own callbacks.
  await page.evaluate(() => {
    const demo = document.querySelector('.sk-data-grid');
    const consumer = document.createElement('div');
    consumer.className = 'sk-data-grid';
    const source = demo.querySelector('table').cloneNode(true);
    source.hidden = false;
    consumer.append(source, demo.querySelector('.sk-bulk-actions-bar').cloneNode(false));
    demo.replaceWith(consumer);
    let reject = true;
    window.sent = [];
    window.consumer = Sekura.createDataGrid(consumer, {
      async onEdit() {
        if (reject) { reject = false; throw Error('Conflict'); }
      },
      async onBulk(id) {
        window.sent.push(id);
        if (window.sent.length === 2 || window.sent.length === 3) throw Error('Try again');
      },
      bulkLabel: 'Approve',
    });
  });
  await button('Edit Owner for Atlas billing, Jo Lim').click();
  await label('Edit Owner').fill('Tom Lund');
  await button('Save').click();
  assert.equal(await label('Edit Owner').inputValue(), 'Tom Lund');
  assert.match(await grid.locator('[role=alert]').textContent(), /Save failed/);
  await button('Save').click();
  await button('Edit Owner for Atlas billing, Tom Lund').waitFor();
  await label('Select this page').check();
  await button('Approve (10)').click();
  await button('Retry failed (2)').click();
  assert.deepEqual(await page.evaluate(() => window.sent.slice(10)), ['svc-102', 'svc-103']);
  await page.evaluate(() => window.consumer.destroy());
  assert.equal(await page.locator('.sk-data-grid > table:visible').count(), 1);
  assert.equal(await grid.count(), 0);
  assert.deepEqual(errors, []);
  console.log('Grid lab passed keyboard, editing, RTL, saved views, filtering, scoped retries, mobile cards and axe checks.');
} finally {
  await browser.close();
  server.close();
}
