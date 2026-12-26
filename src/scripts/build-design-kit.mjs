/** Derive native design-tool controls from the browser's resolved production CSS. */
import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { build } from 'esbuild';
import { components } from '../../dist/data/components/index.js';
const {version}=JSON.parse(readFileSync('package.json','utf8'));
const states = {
  button: ['rest', 'busy', 'disabled'],
  checkbox: ['rest', 'checked', 'disabled'],
  switch: ['rest', 'checked', 'disabled'],
  table: ['rest', 'selected', 'empty'],
  'side-nav': ['collapsed', 'expanded', 'current'],
  dialog: ['confirm', 'destructive', 'busy'],
  drawer: ['details', 'editing', 'empty'],
  card: ['rest', 'compact', 'selected'],
  alert: ['info', 'warning', 'danger'],
  badge: ['neutral', 'success', 'warning'],
};

/** Small, self-contained layouts. The browser resolves every layer before Figma import. */
function example(id, state) {
  switch (id) {
    case 'table':
      return `<div class="sk-table"><table><thead><tr><th>Service</th><th>Region</th></tr></thead>
        <tbody>${state === 'empty' ? '<tr><td colspan="2">No services found</td></tr>' :
          `<tr aria-selected="${state === 'selected'}"><th>Atlas billing</th><td>North</td></tr>
          <tr><th>Harbour search</th><td>South</td></tr>`}</tbody></table></div>`;
    case 'side-nav':
      return `<nav class="sk-side-nav" style="inline-size:var(--sk-layout-nav-width)">
        <div class="sk-side-nav__branch-row"><a class="sk-side-nav__item">Projects</a>
        <button class="sk-side-nav__toggle">${state === 'collapsed' ? '›' : '⌄'}</button></div>
        ${state === 'collapsed' ? '' : `<div class="sk-side-nav__children"><a class="sk-side-nav__item" ${state === 'current' ? 'aria-current="page"' : ''}>Service reviews</a><a class="sk-side-nav__item">Archive</a></div>`}
        <a class="sk-side-nav__item">Reports</a></nav>`;
    case 'dialog':
      return `<div class="sk-dialog__panel ${state === 'destructive' ? 'sk-dialog--destructive' : ''}">
        <header class="sk-dialog__header"><h2 class="sk-dialog__title">${state === 'destructive' ? 'Delete service?' : 'Save review?'}</h2></header>
        <div class="sk-dialog__body">${state === 'destructive' ? 'This permanently deletes Atlas billing.' : 'Apply these changes to Atlas billing.'}</div>
        <footer class="sk-dialog__footer"><button class="sk-button sk-button--secondary">Cancel</button>
        <button class="sk-button sk-button--${state === 'destructive' ? 'danger' : 'primary'}" ${state === 'busy' ? 'aria-busy="true" disabled' : ''}>${state === 'destructive' ? 'Delete' : 'Save'}</button></footer>
      </div>`;
    case 'drawer':
      return `<aside class="sk-drawer sk-drawer--inline" data-open>
        <header class="sk-drawer__header"><h2 class="sk-drawer__title">Service details</h2></header>
        <div class="sk-drawer__body">${state === 'editing' ? '<div class="sk-input">Atlas billing</div>' : state === 'empty' ? 'Select a service to view details.' : 'Atlas billing · North'}</div>
        <footer class="sk-drawer__footer"><button class="sk-button sk-button--secondary">Close</button>
        ${state === 'editing' ? '<button class="sk-button sk-button--primary">Save</button>' : ''}</footer>
      </aside>`;
    case 'card':
      return `<article class="sk-card sk-card--${state}">
        <div class="sk-card__header"><div class="sk-card__heading"><h2 class="sk-card__title">Atlas billing</h2>
        <p class="sk-card__description">4 issues · North</p></div></div>
        <div class="sk-card__body">Owner · Jo Lim</div></article>`;
    case 'alert':
      return `<div class="sk-alert sk-alert--${state}"><div class="sk-alert__content">
        <strong class="sk-alert__title">${state === 'danger' ? 'Update failed' : state === 'warning' ? 'Review needed' : 'Service review'}</strong>
        <p class="sk-alert__body">${state === 'danger' ? 'Retry the two failed updates.' : 'Two services need your attention.'}</p>
      </div></div>`;
    case 'badge':
      return `<span class="sk-badge sk-badge--${state}">${state === 'neutral' ? 'Draft' : state === 'success' ? 'Ready' : 'Review'}</span>`;
    default: return '';
  }
}


const browser=await chromium.launch(); const page=await browser.newPage();
const items=[];
const covered = components.filter(component => component.implementation.designKit);
try {
  await page.setContent('<style>'+readFileSync('dist-css/sekura.css','utf8')+'</style><div id="preview"></div>');
  for(const spec of covered) {
    const id=spec.id;
    for(const theme of ['light','dark','hc-light','hc-dark']) for(const density of ['comfortable','compact','dense']) for(const state of states[id] ?? ['rest','invalid','disabled']) {
      const data=await page.evaluate(({id,theme,density,state,markup})=>{
        document.documentElement.dataset.skTheme=theme; document.documentElement.dataset.skDensity=density;
        const root=document.getElementById('preview');
        const disabled=state==='disabled'?' disabled':''; const invalid=state==='invalid'?' aria-invalid="true"':'';
        root.style.width = markup ? '352px' : '320px';
        root.innerHTML=markup || (id==='button'?`<button class="sk-button sk-button--primary" ${disabled} ${state==='busy'?'aria-busy="true"':''}>Save project</button>`:
          id==='checkbox'?`<label class="sk-checkbox"><input type="checkbox" class="sk-checkbox__input"${disabled}${state==='checked'?' checked':''}><span class="sk-checkbox__box"></span><span>Allow notifications</span></label>`:
          id==='switch'?`<label class="sk-switch"><input type="checkbox" class="sk-switch__input"${disabled}${state==='checked'?' checked':''}><span class="sk-switch__track"><span class="sk-switch__thumb"></span></span><span>Allow notifications</span></label>`:
          id==='textarea'?`<textarea class="sk-textarea" rows="3"${disabled}${invalid}>Project notes</textarea>`:
          id==='select'?`<select class="sk-select"${disabled}${invalid}><option>Design team</option></select>`:`<input class="sk-input" value="Website redesign"${disabled}${invalid}>`);
        const element=root.querySelector(id==='checkbox'?'.sk-checkbox__box':id==='switch'?'.sk-switch__track':':scope > *');
        const css=getComputedStyle(element); const tokens=getComputedStyle(document.documentElement);
        const number=p=>parseFloat(css[p])||0;
        function layer(el) {
          const s = getComputedStyle(el);
          const rect = el.getBoundingClientRect();
          const before = getComputedStyle(el, '::before');
          const start = before.content === 'none' ? null : {
            width: parseFloat(before.width), inset: parseFloat(before.top), color: before.backgroundColor,
          };
          const kids = [...el.children];
          const horizontal = s.display === 'table-row' || (s.display === 'flex' && s.flexDirection === 'row');
          const sides = ['Top', 'Right', 'Bottom', 'Left'];
          const edges = sides.map(side => parseFloat(s['border' + side + 'Width']) || 0);
          const edge = sides[edges.findIndex(Boolean)] || 'Top';
          return {
            name: el.classList[0] || el.localName,
            width: rect.width, height: rect.height, horizontal, start,
            text: kids.length ? '' : el.textContent.trim(),
            background: s.backgroundColor, color: s.color, fontSize: parseFloat(s.fontSize),
            lineHeight: parseFloat(s.lineHeight) || parseFloat(s.fontSize) * 1.4, bold: Number(s.fontWeight) >= 600,
            radius: parseFloat(s.borderTopLeftRadius) || 0, border: s['border' + edge + 'Color'], edges,
            padding: sides.map(side => parseFloat(s['padding' + side]) || 0),
            gap: parseFloat(horizontal ? s.columnGap : s.rowGap) || 0,
            align: s.justifyContent, center: s.alignItems === 'center',
            children: kids.map(layer),
          };
        }
        return {layout:markup ? layer(element) : null,height:element.getBoundingClientRect().height,width:element.getBoundingClientRect().width,background:css.backgroundColor,color:css.color,border:css.borderTopColor,borderWidth:number('borderTopWidth'),radius:number('borderTopLeftRadius'),fontSize:number('fontSize'),lineHeight:number('lineHeight')||20,paddingX:number('paddingLeft'),paddingY:number('paddingTop'),surface:tokens.getPropertyValue('--sk-color-surface-base').trim(),text:['checkbox','switch'].includes(id)?getComputedStyle(root.firstElementChild).color:tokens.getPropertyValue('--sk-color-text-primary').trim(),secondary:tokens.getPropertyValue('--sk-color-text-secondary').trim(),error:tokens.getPropertyValue('--sk-color-status-danger-text').trim(),thumb:id==='switch'?getComputedStyle(root.querySelector('.sk-switch__thumb')).backgroundColor:null};
      },{id,theme,density,state,markup:example(id,state)});
      items.push({id,theme,density,state,...data,implementation:spec.implementation});
    }
  }
} finally {await browser.close();}
mkdirSync('dist-design-kit',{recursive:true});
const kit={schemaVersion:1,version,coverage:covered.map(component=>component.id),fieldOrder:['label','hint','control','error'],verification:{source:'Resolved production CSS',figmaImport:'Manual acceptance required',guide:'DESIGN-HANDOFF.md'},items};
writeFileSync('dist-design-kit/components.json',JSON.stringify(kit,null,2)+'\n');
await build({entryPoints:['design-tools/figma/code.ts'],outfile:'dist-design-kit/code.js',bundle:true,format:'iife',target:'es2020',define:{__KIT__:JSON.stringify(kit)}});
// Figma assigns an ID when a local plugin is created/published; do not invent an account ID.
writeFileSync('dist-design-kit/manifest.json',JSON.stringify({name:`Sekura controls ${version}`,api:'1.0.0',main:'code.js',editorType:['figma'],documentAccess:'dynamic-page',networkAccess:{allowedDomains:['none']}},null,2)+'\n'); // version-check-ignore
copyFileSync('design-tools/figma/README.md','dist-design-kit/README.md');
copyFileSync('DESIGN-HANDOFF.md','dist-design-kit/DESIGN-HANDOFF.md');
console.log(`Design kit: ${items.length} native variants across ${kit.coverage.length} component sets, 4 themes and 3 densities.`);
