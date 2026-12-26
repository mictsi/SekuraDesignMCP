// Check the generated, live previews only. Snippets and scaffold examples are escaped text.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse } from 'parse5';

const site = resolve('sample');
const origin = 'https://docs.invalid';
const ids = new Map();
const links = [];
const errors = [];
let previews = 0;
let controls = 0;

function scan(file) {
  if (ids.has(file)) return ids.get(file);
  const targets = new Set();
  const references = [];
  const previewIds = new Set();
  function visit(node, preview = false) {
    if (node.attrs) {
      const attrs = Object.fromEntries(node.attrs.map(({ name, value }) => [name, value]));
      if (Object.hasOwn(attrs, 'data-docs-component-preview')) {
        previews++;
        preview = true;
      }
      if (attrs.id) targets.add(attrs.id);
      // The document example routes #page=… through its tree, not an element ID.
      if (file === 'example-workspace.html' && attrs.role === 'treeitem' && attrs['data-value']) {
        targets.add('page=' + attrs['data-value']);
      }
      if (preview) {
        if (attrs.id) previewIds.add(attrs.id);
        // File previews and export jobs acquire a download URL once data is available.
        if (node.tagName === 'a' && !('href' in attrs) && !('hidden' in attrs && 'data-download' in attrs)) {
          errors.push(`${file} contains a link without an href`);
        }
        for (const [name, value] of Object.entries(attrs)) {
          if (['href', 'src', 'poster', 'action', 'formaction', 'data-href'].includes(name) && node.tagName !== 'use') {
            links.push({ file, value: value.trim() });
          }
          if (['for', 'list', 'aria-controls', 'aria-labelledby', 'aria-describedby', 'aria-errormessage',
            'data-sk-combobox', 'data-sk-dialog-open', 'data-sk-disclosure', 'data-sk-drawer-open', 'data-sk-menu-trigger',
            'data-sk-palette-open', 'data-sk-popover-trigger', 'data-sk-slider-value', 'data-sk-tag-input', 'data-sk-tooltip-target'].includes(name)) {
            for (const id of value.trim().split(/\s+/)) references.push({ name, id });
          }
          if (name === 'data-sk-filter-input' && value.startsWith('#')) references.push({ name, id: value.slice(1) });
        }
      }
    }
    node.childNodes?.forEach(child => visit(child, preview));
  }
  visit(parse(readFileSync(resolve(site, file), 'utf8')));
  for (const { name, id } of references) {
    controls++;
    if (!previewIds.has(id)) errors.push(`${file} has no preview target for ${name}="${id}"`);
  }
  ids.set(file, targets);
  return targets;
}

for (const file of readdirSync(site).filter(name => /^component-.*\.html$/.test(name))) scan(file);
for (const { file, value } of links) {
  const url = new URL(value, `${origin}/${file}`);
  if (!value || value.endsWith('#') || url.protocol === 'javascript:') {
    errors.push(`${file} has a placeholder URL "${value}"`);
    continue;
  }
  if (url.origin !== origin) continue;
  const destination = decodeURIComponent(url.pathname.slice(1));
  if (!statSync(resolve(site, destination), { throwIfNoEntry: false })?.isFile()) {
    errors.push(`${file} links to missing resource ${value}`);
  } else if (url.hash && !scan(destination).has(decodeURIComponent(url.hash.slice(1)))) {
    errors.push(`${file} links to missing fragment ${value}`);
  }
}

assert.ok(previews && links.length && controls, 'Expected generated component previews with links and controls');
assert.equal(errors.length, 0, errors.join('\n'));
console.log(`Checked ${links.length} links and resources and ${controls} control references across ${previews} previews.`);
