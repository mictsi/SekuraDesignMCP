/** Test the generated form lab with its bundled controller and actual form data. */
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { createDemoServer } from './demo-server.mjs';

const server = createDemoServer();
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const browser = await chromium.launch();

async function checkForm(touch) {
  const viewport = touch ? { width: 320, height: 850 } : { width: 1440, height: 900 };
  const page = await browser.newPage({ viewport, hasTouch: touch, isMobile: touch, reducedMotion: 'reduce' });
  page.setDefaultTimeout(4000);
  const errors = [], writes = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => { if (request.method() === 'POST') writes.push(request.url()); });
  await page.goto(`http://127.0.0.1:${server.address().port}/form-lab.html#searchable-choices`);
  const demo = page.locator('#searchable-choices .docs-demo');
  const form = demo.locator('.docs-demo__preview #lab-choices');
  const owner = form.getByRole('combobox', { name: 'Owner', exact: true });
  const reviewers = form.getByRole('combobox', { name: 'Reviewers', exact: true });
  const visible = form.getByRole('option');
  const reset = form.getByRole('button', { name: 'Reset choices' });
  const focused = locator => locator.evaluate(el => el === document.activeElement);
  const choose = locator => touch ? locator.tap() : locator.click();
  const addReviewer = async name => {
    await reviewers.fill(name);
    await reviewers.press('ArrowDown');
    await reviewers.press('Enter');
  };
  const checkPopup = async anchor => {
    const popup = await form.locator('.sk-combobox__popup:visible').boundingBox();
    const box = await anchor.boundingBox();
    assert.ok(Math.abs(box.x - popup.x) <= 1 && Math.abs(box.width - popup.width) <= 1, 'popup follows the entire control');
    assert.ok(popup.y >= box.y + box.height || popup.y + popup.height <= box.y, 'popup clears the control');
    // The popup can extend outside the preview frame. Check real hit targets.
    assert.equal(await visible.count(), 4);
    assert.ok(await visible.evaluateAll((options, min) => options.every(option => {
      const { x, y, width, height } = option.getBoundingClientRect();
      return height >= min && option.contains(document.elementFromPoint(x + width / 2, y + height / 2));
    }), touch ? 44 : 24), 'all four options are reachable beyond the demo frame');
  };
  const result = async (ownerId = '', reviewerIds = []) => {
    const data = await form.evaluate(el => Array.from(new FormData(el)));
    assert.deepEqual(data, [
      ...(ownerId ? [['ownerId', ownerId]] : []),
      ...reviewerIds.map(value => ['reviewerIds', value]),
    ]);
    assert.equal(await form.locator('[data-choice-result="ownerId"]').textContent(), ownerId || 'None');
    assert.equal(await form.locator('[data-choice-result="reviewerIds"]').textContent(), reviewerIds.join(', ') || 'None');
  };
  await page.locator('#lab-notes').fill('Keep this project draft.');
  await form.scrollIntoViewIfNeeded();
  const field = form.locator('.sk-combobox__field');
  const [single, multiple] = await Promise.all([owner.boundingBox(), field.boundingBox()]);
  if (touch) {
    assert.ok(single.y + single.height < multiple.y, 'fields stack on narrow screens');
    assert.equal(single.x, multiple.x);
    assert.equal(single.width, multiple.width);
    assert.ok(single.height >= 44 && (await reset.boundingBox()).height >= 44);
  } else {
    assert.ok(Math.abs(single.y - multiple.y) <= 1, 'wrapped hints must leave controls aligned');
  }
  assert.ok(Math.abs(single.height - multiple.height) <= 1, 'empty controls must match heights');

  await choose(owner);
  await checkPopup(owner);
  await owner.fill('AnA');
  assert.equal(await visible.count(), 1);
  await owner.press('Enter');
  await result();
  await owner.press('ArrowDown');
  assert.equal(await owner.getAttribute('aria-activedescendant'), await visible.getAttribute('id'));
  await owner.press('Enter');
  assert.equal(await owner.inputValue(), 'Ana Silva');
  await result('u-104');
  await choose(owner);
  assert.equal(await visible.count(), 4, 'committed owner label must not filter the reopened list');
  await owner.fill('andre');
  await result();
  await choose(visible);
  assert.equal(await owner.inputValue(), 'Andre Kim');
  await result('u-207');
  console.log(`PASS ${viewport.width}px owner search only submits an explicitly chosen ID and clears stale choices.`);

  await owner.press('Tab');
  assert.ok(await focused(reviewers));
  await checkPopup(field);
  await reviewers.fill('Pri');
  assert.equal(await visible.count(), 1);
  await result('u-207');
  await choose(visible);
  assert.equal(await reviewers.inputValue(), '');
  await choose(reviewers);
  assert.equal(await visible.count(), 4, 'reopening restores all matches');
  await addReviewer('lee');
  await result('u-207', ['u-312', 'u-416']);
  await choose(form.getByRole('button', { name: 'Remove Priya Raman' }));
  assert.ok(await focused(reviewers));
  await result('u-207', ['u-416']);
  await reviewers.press('Backspace');
  await result('u-207');
  console.log(`PASS ${viewport.width}px reviewers support repeated choices, chip removal and keyboard deletion.`);

  for (const name of ['Silva', 'Raman', 'Lee']) await addReviewer(name);
  await result('u-207', ['u-104', 'u-312', 'u-416']);
  assert.ok(await field.evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'chips stay within the field');
  if (touch) {
    assert.ok(await field.locator('.sk-combobox__token').evaluateAll(chips =>
      chips.at(-1).getBoundingClientRect().y > chips[0].getBoundingClientRect().y), 'chips wrap at 320px');
    assert.ok(await field.locator('button').evaluateAll(buttons => buttons.length === 3 && buttons.every(button => {
      const { width, height } = button.getBoundingClientRect();
      return width >= 44 && height >= 44;
    })), 'each chip has a 44px remove target');
    assert.ok((await reviewers.boundingBox()).height >= 44, 'adding chips preserves a touch-sized search input');
  }
  await reviewers.fill('unlisted');
  assert.equal(await visible.count(), 0);
  await form.getByText('No results.', { exact: false }).waitFor();
  await reviewers.press('Escape');
  assert.equal(await reviewers.inputValue(), 'unlisted');
  await reviewers.press('Escape');
  assert.equal(await reviewers.inputValue(), '');
  await reviewers.press('ArrowDown');
  assert.equal(await visible.count(), 4);
  await result('u-207', ['u-104', 'u-312', 'u-416']);
  await reviewers.press('Shift+Tab');
  assert.ok(await focused(form.getByRole('button', { name: 'Remove Sam Lee' })));
  await page.keyboard.press('Enter');
  assert.ok(await focused(reviewers));
  await result('u-207', ['u-104', 'u-312']);
  await reviewers.fill('silva');
  await reviewers.press('Tab');
  assert.ok(await focused(reset));
  await page.keyboard.press('Space');
  await result();
  assert.equal(await owner.inputValue(), '');
  assert.equal(await reviewers.inputValue(), '');
  assert.equal(await form.locator('.sk-combobox__token').count(), 0);
  const toggle = demo.locator('.docs-demo__toolbar button');
  await page.keyboard.press('Tab');
  assert.ok(await focused(toggle));
  await page.keyboard.press('Enter');
  assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
  const markup = await demo.getByRole('region', { name: 'Example markup' }).innerText();
  assert.match(markup, /data-sk-multiple/);
  assert.match(markup, /sk:combobox:change/);
  assert.ok(await demo.evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'example code scrolls inside its own pane');
  await page.keyboard.press('Space');
  assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
  await reviewers.focus();
  assert.equal(await visible.count(), 4);
  if (touch) {
    await page.setViewportSize({ width: 320, height: 568 });
    for (const name of ['Silva', 'Raman', 'Kim']) await addReviewer(name);
    // Neither side of the control fits all four rows at this height.
    await field.evaluate(el => el.scrollIntoView({ block: 'center' }));
    await reviewers.tap();
    const popup = form.locator('.sk-combobox__popup:visible');
    assert.ok(await popup.evaluate(el => [el, el.querySelector('[role="listbox"]')].some(node =>
      node.scrollHeight > node.clientHeight)), 'short viewport gives the popup a scroll area');
    assert.equal(await visible.count(), 4);
    for (let index = 0; index < 4; index++) {
      await page.keyboard.press('ArrowDown');
      const option = visible.nth(index);
      assert.equal(await reviewers.getAttribute('aria-activedescendant'), await option.getAttribute('id'));
      // Wait until a captured popup scroll has had the chance to reposition.
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      assert.ok(await option.evaluate(el => {
        const { x, y, width, height } = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(x + width / 2, y + height / 2));
      }), 'keyboard movement brings each result into view');
      const box = await field.boundingBox(), list = await popup.boundingBox();
      assert.ok(list.y >= box.y + box.height || list.y + list.height <= box.y, 'scrolling results keeps the input clear');
    }
    await page.keyboard.press('Enter');
    await result('', ['u-104', 'u-312', 'u-207', 'u-416']);
    console.log('PASS 320×568 popup keeps the reviewer input clear while scrolling through all options.');
  }
  assert.equal(await page.locator('#lab-notes').inputValue(), 'Keep this project draft.');
  if (touch) {
    await page.goto(`http://127.0.0.1:${server.address().port}/example-form.html`);
    const sizes = await page.locator('#project-name, #project-key, #team, #project-choice-owner, #project-choice-reviewers, .sk-combobox__field')
      .evaluateAll(controls => controls.map(control => control.getBoundingClientRect().height));
    assert.equal(sizes.length, 6);
    assert.ok(sizes.every(size => size >= 44 && size === sizes[0]), JSON.stringify(sizes));
    console.log('PASS Standalone owner, reviewer and project details fields have equal touch targets.');
  }
  assert.deepEqual(writes, []);
  assert.deepEqual(errors, []);
  console.log(`PASS ${viewport.width}px demo layout, chip wrapping, keyboard reset and markup toggle.`);
  await page.close();
}

try {
  await checkForm(false);
  await checkForm(true);
} finally {
  await browser.close();
  server.closeAllConnections();
  await new Promise(resolve => server.close(resolve));
}
