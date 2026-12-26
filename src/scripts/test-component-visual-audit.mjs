/** Render every generated component example at desktop and mobile widths.
 * The solid-background text checks supplement the full-site axe scan. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { contrastRatio } from '../../dist/lib/color.js';
import { createDemoServer } from './demo-server.mjs';

const { components } = JSON.parse(readFileSync('sample/assets/component-manifest.json', 'utf8'));
const scaffolds = new Set(['app-shell', 'document-canvas', 'error-page', 'page-header', 'side-nav', 'skip-link']);
const failures = [], previews = new Set(), markupOnly = new Set();
let renderings = 0, textRuns = 0;
const server = createDemoServer();
const browser = await chromium.launch();
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));

function inspect({ id, touch }) {
  const root = document.querySelector('[data-docs-component-preview]');
  const errors = new Set(), pairs = [];
  const fail = message => errors.add(message);
  let count = 0;
  if (!root) {
    if (!document.querySelector('#example .docs-demo__code:not([hidden]) code')?.textContent.trim()) fail('empty scaffold');
    return { errors: [...errors], pairs, count };
  }
  const apply = (key, value) => {
    const control = document.querySelector('[data-docs-preview-' + key + ']');
    control.value = value;
    control.dispatchEvent(new Event('change', { bubbles: true }));
  };
  const name = node => node.classList[0] || node.localName;
  const rgb = color => color.match(/[.\d]+/g).map(Number);
  const blend = (front, back) => front.slice(0, 3).map((channel, i) =>
    channel * (front[3] ?? 1) + back[i] * (1 - (front[3] ?? 1)));
  function textPair(node, style, theme) {
    const control = node.matches('select,textarea,input:not([type=checkbox],[type=radio],[type=range],[type=file])');
    const text = control ? node.value || node.placeholder : [...node.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (!text) return;
    const ink = control && !node.value ? getComputedStyle(node, '::placeholder').color : style.color;
    const layers = [];
    for (let parent = node; parent; parent = parent.parentElement) {
      const color = rgb(getComputedStyle(parent).backgroundColor);
      layers.unshift(color);
      if (color.length === 3 || color[3] === 1) break;
    }
    const background = layers.reduce((base, color) => blend(color, base), [255, 255, 255]);
    const large = parseFloat(style.fontSize) >= (Number(style.fontWeight) >= 700 ? 18.67 : 24);
    pairs.push([name(node), theme, blend(rgb(ink), background), background, large ? 3 : 4.5]);
  }

  for (const img of root.querySelectorAll('img')) {
    if (!img.complete || !img.naturalWidth) fail('missing image ' + img.alt);
  }
  const hasState = document.querySelector('[data-docs-preview-state]');
  for (const theme of ['light', 'dark', 'hc-light', 'hc-dark']) {
    apply('theme', theme);
    for (const density of ['comfortable', 'compact', 'dense']) {
      apply('density', density);
      count++;
      if (root.dataset.skTheme !== theme || root.dataset.skDensity !== density) fail('preview control did not apply');
      const frame = root.getBoundingClientRect();
      if (root.scrollWidth > root.clientWidth + 1) fail('horizontal overflow at ' + density);
      if (id === 'button' && !touch) {
        const actions = [...root.querySelectorAll('[data-action]')];
        const tops = actions.map(node => node.getBoundingClientRect().top);
        if (actions.length !== 3 || Math.max(...tops) - Math.min(...tops) > 1) fail('record actions misaligned at ' + density);
        const publish = root.querySelector('[aria-describedby="publish-hint"]');
        if (!publish?.parentElement.querySelector('#publish-hint')) fail('detached disabled reason');
      }
      if (id === 'form-field' && !touch) {
        const row = [...root.querySelectorAll('.sk-field-row .sk-field__control, .sk-field-row button')];
        const tops = row.map(node => node.getBoundingClientRect().top);
        if (tops.length < 3 || Math.max(...tops) - Math.min(...tops) > 1) fail('fields and actions misaligned at ' + density);
      }
      if (id === 'text-field') {
        const fields = [...root.querySelectorAll(':scope > .sk-field')].map(node => node.getBoundingClientRect());
        if (fields.some((box, i) => i && box.top <= fields[i - 1].bottom)) fail('adjacent field examples touch');
      }
      const nodes = [...root.querySelectorAll('*')].filter(el => el instanceof HTMLElement &&
        el.offsetWidth > 1 && el.offsetHeight > 1 && el.checkVisibility({ opacityProperty: true, visibilityProperty: true }));
      if (!nodes.length) fail('empty live preview');
      for (const node of nodes) {
        const style = getComputedStyle(node), box = node.getBoundingClientRect();
        if (style.overflowX === 'hidden' && style.textOverflow !== 'ellipsis' && node.scrollWidth > node.clientWidth + 1) fail('clipped width ' + name(node));
        if (style.overflowY === 'hidden' && node.scrollHeight > node.clientHeight + 1) fail('clipped height ' + name(node));
        if (node.parentElement === root && (box.left < frame.left - 1 || box.right > frame.right + 1 ||
          box.top < frame.top - 1 || box.bottom > frame.bottom + 1)) fail('outside demo ' + name(node));
        if (node.matches('button,select,textarea,summary,a.sk-button') && Math.min(box.width, box.height) < 24) fail('target under 24px ' + name(node));
        if (touch && node.matches('.sk-number__step,.sk-tag-input__remove,.sk-calendar__nav,.sk-date-picker__trigger,.sk-input-group__action')
          && Math.min(box.width, box.height) < 44) fail('touch control under 44px ' + name(node));
        if (id === 'segmented-control' && node.matches('[role=radio]')) {
          const range = document.createRange();
          range.selectNodeContents(node);
          if (range.getClientRects().length > 1) fail('short segment label wraps');
        }
        textPair(node, style, theme + ' ' + density);
      }
    }
    if (hasState) {
      apply('state', 'disabled');
      if (root.querySelector('button:enabled,input:enabled,textarea:enabled,select:enabled')) fail('disabled preview still interactive');
      for (const node of root.querySelectorAll('*')) {
        if (node instanceof HTMLElement && node.offsetWidth > 1 && node.checkVisibility({ opacityProperty: true, visibilityProperty: true })) {
          textPair(node, getComputedStyle(node), theme + ' disabled');
        }
      }
      apply('state', 'rest');
    }
  }
  if (id === 'checkbox') {
    const all = root.querySelector('[data-sk-select-all]');
    if (!all?.indeterminate) fail('missing mixed state');
    all?.click();
    if (!all?.checked || root.querySelector('[data-sk-select-row]:not(:checked)')) fail('select all failed');
  }
  if (['text-field', 'textarea', 'select'].includes(id)) {
    for (const input of root.querySelectorAll('.sk-input,.sk-textarea,.sk-select')) {
      const boundary = input.closest('.sk-input-group') || input;
      input.setAttribute('aria-invalid', 'true');
      const probe = document.createElement('span');
      probe.style.color = 'var(--sk-color-field-border-error)';
      root.append(probe);
      if (getComputedStyle(boundary).borderTopColor !== getComputedStyle(probe).color) fail('missing invalid border on ' + name(boundary));
      probe.remove();
    }
  }
  return { errors: [...errors], pairs, count };
}

async function worker(width, queue) {
  const touch = width === 320;
  const page = await browser.newPage({ viewport: { width, height: 960 }, hasTouch: touch, isMobile: touch, reducedMotion: 'reduce' });
  page.on('pageerror', error => failures.push(page.url() + ' ' + error.message));
  const rgb = ([r, g, b]) => ({ r, g, b });
  while (queue.length) {
    const { id } = queue.shift();
    const url = `http://127.0.0.1:${server.address().port}/component-${id}.html#example`;
    const response = await page.goto(url);
    assert.ok(response.ok(), url);
    const { errors, pairs, count } = await page.evaluate(inspect, { id, touch });
    if (!count && !scaffolds.has(id)) errors.push('expected live preview');
    (count ? previews : markupOnly).add(id);
    renderings += count;
    for (const [part, theme, front, back, minimum] of pairs) {
      textRuns++;
      const ratio = contrastRatio(rgb(front), rgb(back));
      if (ratio < minimum) errors.push(`${theme} ${part} text ${ratio.toFixed(2)}:1`);
    }
    for (const error of new Set(errors)) failures.push(`${id} at ${width}px — ${error}`);
  }
  await page.close();
}

try {
  await Promise.all([320, 1440].map(width => {
    const queue = [...components];
    return Promise.all([worker(width, queue), worker(width, queue)]);
  }));
  console.log(`${components.length} component pages, ${previews.size} live previews, ${markupOnly.size} markup-only scaffolds, ${renderings} renderings, ${textRuns} text checks.`);
  assert.ok(previews.size && previews.size + markupOnly.size === components.length);
  assert.equal(failures.length, 0, failures.join('\n'));
} finally {
  await browser.close();
  server.closeAllConnections();
  await new Promise(resolve => server.close(resolve));
}
