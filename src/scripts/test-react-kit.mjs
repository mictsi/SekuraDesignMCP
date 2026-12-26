/** Exercise the native React exports and all generated starter variants. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import * as components from '../../dist-react/index.js';

const kit = JSON.parse(readFileSync('dist-design-kit/components.json', 'utf8'));
const expected = new Set(['button', 'text-field', 'textarea', 'select', 'checkbox', 'switch',
  'table', 'side-nav', 'dialog', 'drawer', 'badge', 'card', 'alert']);
assert.deepEqual(new Set(kit.coverage), expected);
assert.equal(kit.items.length, expected.size * 36);
for (const id of expected) {
  const cases = kit.items.filter(record => record.id === id);
  assert.equal(new Set(cases.map(({ state, density, theme }) => [state, density, theme].join('/'))).size, 36);
  for (const record of cases) {
    assert.ok(components[record.implementation.nativeReactExport], id);
    assert.ok(record.width > 0 && record.height > 0, id);
  }
}
function flatten(layer) { return [layer, ...layer.children.flatMap(flatten)]; }
for (const record of kit.items.filter(v => v.layout)) {
  const layers = flatten(record.layout);
  assert.ok(layers.some(layer => layer.text), record.id + ' text');
  if (record.state === 'current' || (record.id === 'table' && record.state === 'selected')) {
    assert.ok(layers.some(layer => layer.start?.width === 4), record.id + ' leading indicator');
  }
  for (const layer of layers) {
    assert.ok(layer.width > 0 && layer.height > 0, layer.name);
    assert.ok(layer.padding.every(Number.isFinite) && layer.edges.every(Number.isFinite));
  }
}

// A local API-shaped host checks executable plugin output without publishing a Figma file.
let next = 0;
const sets = [];
const make = type => ({
  type, id: String(++next), width: 100, height: 100, children: [],
  setPluginData(key, data) { this[key] = JSON.parse(data); },
  appendChild(child) { this.children.push(child); },
  resize(width, height) { assert.ok(width > 0 && height > 0); this.width = width; this.height = height; },
  async setReactionsAsync(reactions) { this.reactions = reactions; },
});
await new Promise((resolve, reject) => {
  const figma = {
    loadFontAsync: async () => {}, setCurrentPageAsync: async () => {},
    createPage: () => make('PAGE'), createText: () => make('TEXT'), createFrame: () => make('FRAME'),
    createRectangle: () => make('RECTANGLE'), createEllipse: () => make('ELLIPSE'),
    createComponent: () => make('COMPONENT'),
    createNodeFromSvg: () => ({ ...make('SVG'), findAll: () => [make('VECTOR')] }),
    combineAsVariants(variants) { sets.push(variants); return make('COMPONENT_SET'); },
    viewport: { scrollAndZoomIntoView() {} },
    closePlugin(message) { if (message.startsWith('Created ')) resolve(); else reject(new Error(message)); },
  };
  runInNewContext(readFileSync('dist-design-kit/code.js', 'utf8'), { figma });
});
assert.equal(sets.length, expected.size);
for (const variants of sets) {
  assert.equal(variants.length, 36);
  for (const variant of variants) {
    assert.equal(variant.sekura.version, kit.version);
    assert.ok(flatten(variant).some(node => node.type === 'TEXT' && node.characters), variant.name);
  }
}

const react = await build({
  stdin: { loader: 'tsx', resolveDir: process.cwd(), contents: `
    import React, { useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import { Table, SideNav, Dialog, Drawer, Badge, Alert, Card, Button } from './dist-react/index.js';
    function App() {
      const [modal, showModal] = useState(false);
      const [drawer, showDrawer] = useState(false);
      return <main>
        <h1>Review queue</h1>
        <SideNav label="Primary" currentHref="/reports"
          items={[{label:'Overview',href:'/'},{label:'Projects',href:'/projects',children:[{label:'Reports',href:'/reports'}]}]}
          openItems={[{label:'Atlas billing',href:'/atlas'},{label:'Reports',href:'/reports'}]} />
        <Card heading="Service reviews" description="4 records" href="/reviews" actions={<Badge tone="warning">Review</Badge>}>
          <Alert tone="info" heading="Update available">Two records changed.</Alert>
        </Card>
        <Table caption="Services" density="dense" stickyHeader>
          <thead><tr><th scope="col">Name</th></tr></thead>
          <tbody><tr><th scope="row">Atlas billing</th></tr></tbody>
        </Table>
        <Button onClick={() => showModal(true)}>Open dialog</Button>
        <Dialog heading="Confirm update" open={modal} onOpenChange={showModal}>Review selected services.</Dialog>
        <Button onClick={() => showDrawer(true)}>Open details</Button>
        <Drawer heading="Service details" open={drawer} onOpenChange={showDrawer}>Atlas billing</Drawer>
      </main>;
    }
    createRoot(document.querySelector('#app')).render(<React.StrictMode><App /></React.StrictMode>);
  ` }, bundle: true, write: false, format: 'iife',
});
const browser = await chromium.launch({ executablePath: process.env.SK_BROWSER || process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 860 } });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.setContent('<!doctype html><html lang="en"><title>React test</title><div id="app"></div></html>');
  await page.addStyleTag({ path: 'dist-css/sekura.css' });
  await page.addScriptTag({ content: react.outputFiles[0].text });
  const button = name => page.getByRole('button', { name, exact: true });
  const submenu = button('Projects submenu');
  await submenu.waitFor();
  assert.equal(await submenu.getAttribute('aria-expanded'), 'true');
  assert.equal(await page.locator('[aria-current=page]').count(), 1);
  assert.equal(await page.locator('.sk-side-nav__open-items a').count(), 1);
  await submenu.click();
  assert.equal(await page.getByRole('link', { name: 'Reports' }).count(), 0);
  await submenu.click();
  assert.equal(await page.getByRole('table', { name: 'Services' }).count(), 1);
  assert.equal(await page.getByRole('article', { name: 'Service reviews' }).count(), 1);
  assert.equal(await page.locator('.sk-alert__title').textContent(), 'Update available');
  assert.equal(await page.locator('.sk-badge--warning').textContent(), 'Review');
  for (const [trigger, selector] of [['Open dialog', 'dialog:modal'], ['Open details', 'aside[data-open]']]) {
    const opener = button(trigger);
    await opener.click();
    await page.locator(selector).waitFor();
    assert.ok(await page.locator(selector).evaluate(el => el.contains(document.activeElement)));
    await page.keyboard.press('Escape');
    await page.locator(selector).waitFor({ state: 'hidden' });
    await page.waitForFunction(text => document.activeElement?.textContent === text, trigger);
    await opener.click();
    await button('Close').click();
    await page.locator(selector).waitFor({ state: 'hidden' });
  }
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' });
  const violations = await page.evaluate(async () => (await axe.run()).violations.map(v => [v.id, v.nodes.map(n => n.target)]));
  assert.deepEqual(violations, []);
  assert.deepEqual(errors, []);
  console.log('React and design kit passed coverage, native navigation, focus restoration, accessibility and editable layer checks.');
} finally {
  await browser.close();
}
