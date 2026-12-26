/** Browser checks against the distributed CSS, runtime and canonical markup. */
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { getComponent } from '../../dist/data/components/index.js';
import { contrastRatio } from '../../dist/lib/color.js';

const browser = await chromium.launch({
  executablePath: process.env.SK_BROWSER || process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const page = await browser.newPage({ viewport: { width: 1200, height: 900 }, reducedMotion: 'reduce' });
page.setDefaultTimeout(4000);
const errors = [];
page.on('pageerror', error => errors.push(error.message));

const markup = id => getComponent(id).html;
const rgb = css => {
  const [r, g, b, a = 1] = css.match(/[\d.]+/g).map(Number);
  assert.equal(a, 1, 'Expected opaque colour, got ' + css);
  return { r, g, b };
};
async function contrast(foreground, background, minimum = 4.5, property = 'color') {
  const [fg, bg] = await page.evaluate(([front, back, prop]) => [
    getComputedStyle(document.querySelector(front))[prop],
    getComputedStyle(document.querySelector(back)).backgroundColor,
  ], [foreground, background, property]);
  const ratio = contrastRatio(rgb(fg), rgb(bg));
  assert.ok(ratio >= minimum, `${foreground} ${fg} on ${background} ${bg} has contrast ${ratio.toFixed(2)}`);
}

try {
  await page.setContent(`<!doctype html><html lang="en" data-sk-theme="dark"><body>
    <main data-sk-theme="light">
      <p id="prose">Inherited text</p>
      <div class="sk-top-bar sk-top-bar--brand"><button class="sk-icon-button">+</button></div>
      <button class="sk-button sk-button--primary" disabled>Disabled</button>
      <input class="sk-input" disabled value="Disabled" />
      <div class="sk-progress"><div class="sk-progress__track"><div class="sk-progress__fill" style="inline-size:60%"></div></div></div>
      <div class="sk-progress sk-progress--circular"><div class="sk-progress__track" aria-valuenow="3" aria-valuemax="8"><div class="sk-progress__fill"></div></div></div>
      <div class="sk-code-block" id="syntax">${['keyword','string','number','function','comment'].map(role => '<span class="tok-' + role + '">' + role + '</span>').join(' ')}</div>
      ${markup('code-block').replace('class="sk-code-block"', 'class="sk-code-block sk-code-block--terminal"')}
      <table class="sk-calendar"><tbody><tr><td aria-selected="true"><button class="sk-calendar__day">14</button></td></tr></tbody></table>
      <div class="sk-loading sk-loading--blocking"><p class="sk-loading__label">Working</p>
        <div class="sk-loading__slow"><p class="sk-loading__slow-text">Please wait</p></div>
      </div>
      ${markup('segmented-control')}
      <section id="controls">${['icon-button', 'toolbar', 'text-field', 'password-field', 'combobox', 'switch'].map(markup).join('')}</section>
      <section id="narrow">
        <header class="sk-page-header"><nav class="sk-content-header__context">Breadcrumb</nav></header>
        ${markup('number-input')}${markup('status-indicator')}${markup('table')}
      </section>
      <div class="sk-field sk-field--horizontal">
        <label class="sk-field__label" for="example">Label</label>
        <p class="sk-field__hint" id="example-help">Help</p>
        <input id="example" class="sk-input" aria-describedby="example-help">
        <p class="sk-field__error">Required</p>
      </div>
      <article class="sk-card sk-card--interactive">
        <a class="sk-card__link" href="#controls">View</a>
        <div class="sk-card__actions"><button type="button" class="sk-button" data-sk-toggle-pressed aria-pressed="false">Pin</button></div>
      </article>
    </main>
  </body></html>`);
  await page.addStyleTag({ path: 'dist-css/sekura.css' });
  await page.addScriptTag({ path: 'dist-js/sekura.iife.js' });
  await page.evaluate(() => {
    document.querySelector('.sk-table').classList.add('sk-table--striped');
    Sekura.enhance();
    Sekura.enhance();
  });
  await page.keyboard.press('Tab');
  await page.locator('.sk-calendar__day').focus();
  for (const theme of ['light', 'dark', 'hc-light', 'hc-dark']) {
    await page.evaluate(theme => {
      document.documentElement.dataset.skTheme = theme.endsWith('light') ? 'dark' : 'light';
      document.querySelector('main').dataset.skTheme = theme;
    }, theme);
    await contrast('#prose', 'main');
    await contrast('.sk-top-bar .sk-icon-button', '.sk-top-bar');
    await contrast('.sk-button:disabled', '.sk-button:disabled');
    await contrast('.sk-input:disabled', '.sk-input:disabled');
    await contrast('.sk-loading__label', '.sk-loading__label');
    await contrast('.sk-loading__slow-text', '.sk-loading__slow');
    await contrast('.sk-calendar__day:focus-visible', '.sk-calendar__day', 3, 'outlineColor');
    await contrast('.sk-progress__fill', '.sk-progress__track', 3, 'backgroundColor');
    await contrast('.sk-segmented__option[aria-checked=true]', '.sk-segmented', 3, 'borderTopColor');
    for (const kind of ['keyword', 'string', 'number', 'function', 'comment']) await contrast('.tok-' + kind, '#syntax');
    for (const part of ['copy', 'language', 'pre']) await contrast('.sk-code-block__' + part, '.sk-code-block--terminal');
  }
  await page.locator('.sk-loading').evaluate(el => el.hidden = true);
  await page.locator('.sk-code-block__copy').hover();
  await contrast('.sk-code-block__copy', '.sk-code-block--terminal');
  await page.evaluate(() => {
    window.copied = [];
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      writeText: async text => { window.copied.push(text); },
    } });
  });
  await page.locator('.sk-code-block__copy').click();
  await page.locator('#controls [data-sk-copy-text]').click();
  assert.deepEqual(await page.evaluate(() => window.copied), [await page.locator('#task-export').textContent(), 'PRJ-432']);
  await page.evaluate(() => {
    navigator.clipboard.writeText = async () => { throw new Error('Permission denied'); };
  });
  await page.locator('#controls [data-sk-copy-text]').click();
  assert.match(await page.locator('#controls [data-sk-copy-feedback]').textContent(), /Could not copy/);
  assert.equal(await page.locator('#controls [data-sk-copy-text]').getAttribute('data-copied'), null);
  const ring = page.locator('.sk-progress--circular .sk-progress__track');
  assert.match(await ring.evaluate(el => getComputedStyle(el).backgroundImage), /conic-gradient.*37.5%/);
  await ring.evaluate(el => el.setAttribute('aria-valuenow', '6'));
  assert.match(await ring.evaluate(el => getComputedStyle(el).backgroundImage), /75%/);

  const toolbar = page.locator('.sk-toolbar');
  assert.equal(await toolbar.locator('[tabindex="0"]').count(), 1);
  const bold = toolbar.getByRole('button', { name: 'Bold' });
  await bold.click();
  assert.equal(await bold.getAttribute('aria-pressed'), 'false');
  await bold.press('End');
  assert.equal(await toolbar.locator(':focus').getAttribute('aria-disabled'), 'true');
  const disabled = toolbar.locator('[aria-disabled]');
  assert.equal(await disabled.evaluate(el => el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))), false);
  for (const toggle of ['#controls > [data-sk-toggle-pressed]', '.sk-card__actions button']) {
    await page.locator(toggle).click();
    assert.equal(await page.locator(toggle).getAttribute('aria-pressed'), 'true');
  }
  for (const input of ['pw', 'login-secret']) {
    const reveal = page.locator(`[data-sk-password-toggle][aria-controls="${input}"]`);
    await reveal.click();
    assert.equal(await page.locator('#' + input).getAttribute('type'), 'text');
    await reveal.press('Space');
    assert.equal(await page.locator('#' + input).getAttribute('type'), 'password');
  }
  const owner = page.locator('#owner');
  await owner.evaluate(el => el.addEventListener('sk:combobox:select', e => el.dataset.selected = e.detail.value));
  await owner.click();
  await owner.press('ArrowDown');
  await owner.press('Enter');
  assert.equal(await owner.inputValue(), 'Ana Silva');
  assert.equal(await owner.getAttribute('data-selected'), 'ana.silva@example.com');

  for (const dir of ['ltr', 'rtl']) {
    const control = page.locator('.sk-switch');
    await control.evaluate((el, dir) => { el.dir = dir; el.classList.add('sk-switch--leading', 'sk-switch--sm'); }, dir);
    const track = await control.locator('.sk-switch__track').boundingBox();
    const input = await control.locator('input').boundingBox();
    const thumb = await control.locator('.sk-switch__thumb').boundingBox();
    assert.equal(track.x, input.x);
    assert.ok(thumb.x >= track.x && thumb.x + thumb.width <= track.x + track.width);
    for (const expected of [false, true]) {
      await page.mouse.click(track.x + track.width / 2, track.y + 5);
      assert.equal(await control.locator('input').isChecked(), expected);
    }
    await page.locator('.sk-field--horizontal').evaluate((el, dir) => el.dir = dir, dir);
    const rects = await page.locator('.sk-field--horizontal > *').evaluateAll(nodes => nodes.map(n => n.getBoundingClientRect()));
    assert.equal(rects[0].x, rects[1].x);
    assert.equal(rects[2].x, rects[3].x);
    assert.ok(rects[0].bottom <= rects[1].top && rects[2].bottom <= rects[3].top);
  }

  const switchInput = page.locator('#audit');
  await switchInput.evaluate(input => {
    window.saves = 0;
    window.setting = Sekura.createAsyncSwitch(input, {
      onToggle: () => new Promise(resolve => { window.saved = resolve; window.saves++; }),
    });
  });
  await switchInput.focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('Space');
  assert.equal(await page.evaluate(() => window.saves), 1);
  assert.equal(await switchInput.evaluate(el => el.checked && el === document.activeElement), true);
  assert.equal(await switchInput.getAttribute('aria-busy'), 'true');
  await page.evaluate(() => window.saved(true));
  assert.equal(await switchInput.isChecked(), false);
  assert.equal(await switchInput.getAttribute('aria-busy'), null);
  await page.keyboard.press('Space');
  await page.evaluate(() => { window.setting.destroy(); window.saved(true); });
  assert.equal(await switchInput.isChecked(), false, 'ignore late confirmation after teardown');
  assert.equal(await switchInput.getAttribute('aria-disabled'), null);

  await page.locator('#target-days').press('End');
  assert.equal(await page.locator('.sk-number').getAttribute('data-at-max'), '');
  await page.locator('#target-days').press('Home');
  assert.equal(await page.locator('.sk-number').getAttribute('data-at-min'), '');

  const table = page.locator('.sk-table');
  await table.locator('[data-sk-sort]').first().click();
  assert.equal(await table.locator('tbody th').first().textContent(), 'Website redesign');
  await table.locator('[data-sk-sort]').last().click();
  assert.equal(await table.locator('tbody th').first().textContent(), 'Search relevance');
  assert.equal(await table.locator('th[aria-sort]').count(), 1);
  assert.equal(await table.locator('td.sk-table__cell--numeric').first().evaluate(el => getComputedStyle(el).textAlign), 'end');
  await table.locator('tbody button').first().click();
  assert.equal(await table.locator('[role="menu"]:visible').count(), 1);
  await page.keyboard.press('Escape');
  const checkboxes = table.locator('[data-sk-select-row]');
  await checkboxes.first().click();
  await checkboxes.last().press('Shift+Space');
  assert.equal(await table.locator('tr[aria-selected="true"]').count(), 2);
  assert.ok(await table.locator('[data-sk-select-all]').isChecked());
  const paints = await table.locator('tbody tr').evaluateAll(rows => rows.map(row => getComputedStyle(row).backgroundColor));
  assert.equal(paints[0], paints[1], 'striping must yield to selection');
  await checkboxes.last().click({ modifiers: ['Shift'] });
  assert.equal(await table.locator('tr[aria-selected="true"]').count(), 0);
  await table.evaluate(el => {
    window.selectionChanges = 0;
    el.addEventListener('sk:selection:change', () => window.selectionChanges++);
  });
  await table.locator('tbody button').first().click();
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => window.selectionChanges), 0);

  await page.emulateMedia({ forcedColors: 'active' });
  await checkboxes.first().click();
  const box = table.locator('tbody .sk-checkbox__box').first();
  await contrast('tbody .sk-checkbox__box', 'tbody .sk-checkbox__box', 3);
  assert.equal(await box.evaluate(el => getComputedStyle(el, '::after').scale), '1');
  await contrast('.sk-progress__fill', '.sk-progress__track', 3, 'backgroundColor');
  await page.emulateMedia({ forcedColors: 'none' });

  // Isolate reflow from the other fixtures and simulate text enlargement.
  await page.evaluate(() => {
    const part = document.querySelector('#narrow');
    document.querySelector('main').replaceChildren(part);
    document.documentElement.style.fontSize = '200%';
  });
  await page.setViewportSize({ width: 320, height: 800 });
  for (const density of ['comfortable', 'compact', 'dense']) {
    await page.locator('main').evaluate((el, density) => el.dataset.skDensity = density, density);
    const layout = await page.evaluate(() => {
      const input = document.querySelector('#target-days');
      const styles = getComputedStyle(input);
      return {
        input: input.clientWidth - parseFloat(styles.paddingInlineStart) - parseFloat(styles.paddingInlineEnd),
        label: document.querySelector('.sk-status__label').getBoundingClientRect().width,
        breadcrumb: document.querySelector('.sk-content-header__context').getBoundingClientRect().height,
        width: document.documentElement.scrollWidth,
      };
    });
    assert.ok(layout.input > 42 && layout.label > 30 && layout.breadcrumb < 100 && layout.width <= 320, JSON.stringify(layout));
  }
  assert.deepEqual(errors, []);
  console.log('Visual state, contrast, keyboard, density and reflow checks passed.');
} finally {
  await browser.close();
}
