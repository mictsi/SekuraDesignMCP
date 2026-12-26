/** Check actual preview outcomes, including files, keyboard operation and recovery. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import { createDemoServer } from './demo-server.mjs';

const server = createDemoServer();
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = 'http://127.0.0.1:' + server.address().port + '/component-';
const browser = await chromium.launch();
try {
  for (const width of [1440, 320]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce', hasTouch: width === 320 });
    page.setDefaultTimeout(4500);
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    const preview = page.locator('[data-docs-component-preview]');
    const get = selector => preview.locator(selector);
    const outcome = get('.docs-action-result');
    const focused = node => node.evaluate(el => document.activeElement === el);
    async function open(id) {
      await page.goto(base + id + '.html');
      await preview.scrollIntoViewIfNeeded();
      assert.equal(await preview.getAttribute('data-docs-component-preview'), id);
    }
    async function download(control, filename) {
      const [file] = await Promise.all([page.waitForEvent('download'), control.click()]);
      assert.equal(file.suggestedFilename(), filename);
      const result = await readFile(await file.path(), 'utf8');
      await file.delete();
      return result;
    }
    async function undo(trigger) {
      const undo = preview.getByRole('button', { name: 'Undo deletion' });
      assert.equal(await focused(undo), true);
      assert.equal(await trigger.isVisible(), false);
      await undo.press('Enter');
      assert.equal(await focused(trigger), true);
      assert.match(await outcome.innerText(), /restored/);
    }

    await open('button');
    const save = get('[data-action="save"]');
    await save.press('Enter');
    assert.equal(await save.getAttribute('aria-busy'), 'true');
    assert.equal(await focused(save), true);
    await get('[data-action="save"]:not([aria-busy])').waitFor();
    assert.match(await outcome.innerText(), /Saved 12 records/);
    for (const blocked of ['[aria-disabled=true]', '[aria-busy=true]']) {
      await get(blocked).press('Enter');
      assert.match(await outcome.innerText(), /Saved 12 records/);
    }
    await get('[data-action="delete"]').click();
    await undo(save);
    assert.equal((await download(get('[data-action="export-csv"]'), 'records.csv')).split('\r\n').length, 13);

    await open('button-group');
    await get('[role=radio]').first().press('ArrowRight');
    assert.equal(await get('[aria-checked=true]').innerText(), 'Board');
    assert.match(await outcome.innerText(), /Board/);
    await get('[data-action="duplicate-project"]').click();
    assert.match(await download(get('[data-action="export-csv"]'), 'projects.csv'), /Website redesign \(copy 1\)/);
    await get('[data-action="edit-project"]').click();
    await page.waitForURL('**/example-form.html?project=website');
    assert.equal(await page.locator('input').evaluateAll(nodes => nodes.some(el => el.value === 'Website redesign')), true);

    await open('menu');
    const actions = get('#row-actions-trigger');
    await actions.press('Enter');
    await get('[data-value="duplicate-project"]').press('Enter');
    assert.equal(await focused(actions), true);
    assert.match(await outcome.innerText(), /copy 1/);
    await actions.click();
    await get('#row-export-trigger').click();
    assert.equal(JSON.parse(await download(get('[data-value="export-json"]'), 'projects.json')).length, 2);
    await actions.click();
    await get('[data-value="delete-project"]').click();
    await undo(actions);

    await open('split-button');
    const name = get('input');
    const main = get('[data-action="save-close"]');
    const menu = get('[data-sk-menu-trigger]');
    await name.fill('  ');
    await main.click();
    assert.equal(await name.evaluate(el => el.validity.valid), false);
    await name.fill('New website');
    await menu.click();
    await get('[data-value="save-continue"]').press('Enter');
    assert.equal(await name.isVisible(), true);
    assert.match(await outcome.innerText(), /New website/);
    await menu.click();
    assert.deepEqual(JSON.parse(await download(get('[data-value="save-template"]'), 'template.json')), { name: 'New website' });
    await main.click();
    assert.equal(await name.isVisible(), false);
    await preview.getByRole('button', { name: 'Reopen editor' }).click();
    assert.equal(await focused(name), true);
    assert.equal(await name.inputValue(), 'New website');
    assert.deepEqual(errors, []);
    await page.close();
    console.log('Button, button group, menu and split button outcomes passed at ' + width + 'px.');
  }
} finally {
  await browser.close();
  server.close();
}
