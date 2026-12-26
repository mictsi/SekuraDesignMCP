/** The modular styles reported through MCP must render the same reference markup as sekura.css. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { components } from '../../dist/data/components/index.js';
import { requiredStyles } from '../../dist/lib/integration.js';

const css = name => readFileSync('dist-css/' + name, 'utf8');
const manifest = JSON.parse(css('component-manifest.json'));
const runtime = readFileSync('dist-js/sekura.iife.min.js', 'utf8');
const catalog = readFileSync('sample/components.html', 'utf8');
const recipes = components.map(component => {
  const { rootClass, design, events, autoMarker } = component.implementation;
  assert.ok(catalog.includes('>.' + rootClass + '</code>'), component.id + ' catalog root');
  const classes = [...component.html.matchAll(/class="([^"]+)"/g)].flatMap(m => m[1].split(/\s+/));
  assert.ok(classes.includes(rootClass), component.id + ' example root');
  const [file, fragment] = design.example.split('#');
  const page = readFileSync('sample/' + file, 'utf8');
  if (fragment) assert.ok(page.includes('id="' + fragment + '"'), design.example);
  for (const { className, mechanism } of design.variants) {
    if (!className) continue;
    const prefix = className.replace('{n}', '');
    assert.ok(component.css.includes('.' + prefix) || (mechanism === 'controller' && runtime.includes(className)),
      component.id + ' missing implementation of ' + className);
  }
  if (autoMarker === 'data-sk-product-tool') {
    const actions = [...new Set([...component.html.matchAll(/data-action="([^"]+)"/g)].map(m => m[1]))];
    assert.deepEqual(component.implementation.runtime.capabilities, actions, component.id + ' actions');
    assert.equal(events.some(e => e.name === 'sk:product:action'), actions.length > 0, component.id + ' events');
  }
  const styles = requiredStyles([component.id]);
  assert.equal(styles.length, new Set(styles).size, component.id + ' duplicate dependency');
  const entry = manifest.components.find(c => c.id === component.id);
  assert.deepEqual(entry.cssDependencies, component.implementation.cssDependencies, component.id + ' manifest');
  return { id: component.id, html: component.html, styles };
});
const styles = id => recipes.find(c => c.id === id).styles;
assert.deepEqual(styles('button'), ['tokens.css', 'base.css', 'components/button.css', 'components/form-field.css', 'components/text-field.css']);
assert.ok(!styles('text-field').includes('components/split-pane.css'));
assert.ok(!styles('badge').includes('components/card.css'));
assert.ok(styles('dialog').includes('components/code-block.css'), 'inline code family');
assert.ok(styles('icon-button').includes('components/tooltip.css'), 'generated tooltip');
assert.ok(styles('date-range-picker').includes('components/date-picker.css'), 'generated calendar');
assert.ok(styles('file-upload').includes('components/form-field.css'), 'generated status');
for (const name of ['button', 'select', 'text-field']) assert.ok(styles('data-grid').includes('components/' + name + '.css'));

const sheets = Object.fromEntries([...new Set(recipes.flatMap(recipe => recipe.styles))].map(file => [file, css(file)]));
sheets['sekura.css'] = css('sekura.css');
const browser = await chromium.launch({ executablePath: process.env.SK_BROWSER || process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH });
try {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  await page.setContent('<!doctype html><html lang="en"><title>Modular CSS</title><body></body></html>');
  await page.addScriptTag({ path: 'dist-js/sekura.iife.min.js' });
  await page.evaluate(source => {
    window.sheets = {};
    for (const [file, text] of Object.entries(source)) {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(text);
      window.sheets[file] = sheet;
    }
  }, sheets);
  for (const [width, theme] of [[1280, 'light'], [390, 'dark']]) {
    await page.setViewportSize({ width, height: 900 });
    const mismatches = await page.evaluate(({ recipes, theme }) => {
      const differences = [];
      const properties = [
        'display', 'position', 'flex', 'flexDirection', 'alignItems', 'justifyContent', 'gridTemplateColumns',
        'gap', 'overflow', 'visibility', 'opacity', 'color', 'backgroundColor', 'border', 'borderRadius', 'boxShadow',
        'font', 'fontSize', 'fontWeight', 'lineHeight', 'textAlign', 'textDecoration', 'margin', 'padding',
        'width', 'height', 'minWidth', 'minHeight', 'maxWidth', 'maxHeight',
      ];
      function snapshot(nodes, files) {
        document.adoptedStyleSheets = files.map(file => window.sheets[file]);
        return nodes.map(node => {
          const s = getComputedStyle(node);
          return properties.map(name => s[name]);
        });
      }
      function compare(recipe, stage) {
        const nodes = [document.body, ...document.body.querySelectorAll('*')];
        const full = snapshot(nodes, ['sekura.css']);
        const modular = snapshot(nodes, recipe.styles);
        for (const [i, expected] of full.entries()) {
          const mismatch = expected.findIndex((value, j) => value !== modular[i][j]);
          if (mismatch < 0) continue;
          differences.push([recipe.id, stage, nodes[i].className?.baseVal ?? nodes[i].className,
            properties[mismatch], expected[mismatch], modular[i][mismatch]]);
          break;
        }
      }
      document.documentElement.dataset.skTheme = theme;
      const parser = new DOMParser();
      for (const recipe of recipes) {
        const parsed = parser.parseFromString(recipe.html, 'text/html');
        document.body.replaceWith(document.importNode(parsed.body, true));
        compare(recipe, 'static');
        const instance = Sekura.enhance(document.body);
        compare(recipe, 'enhanced');
        instance.destroy();
      }
      return differences;
    }, { recipes, theme });
    assert.deepEqual(mismatches, [], theme + ' ' + width + 'px, bundle vs modular');
  }
  console.log(`Modular CSS matched all ${recipes.length} static and enhanced recipes in two viewport and theme combinations.`);
} finally {
  await browser.close();
}
