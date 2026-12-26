/** Cross-page contracts for the local examples, against the generated site. */
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { createDemoServer } from './demo-server.mjs';

const server = createDemoServer();
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = 'http://127.0.0.1:' + server.address().port + '/example-';
const browser = await chromium.launch();
const failures = [];
async function test(label, run) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await run(page, route => page.goto(base + route), selector => page.locator(selector));
    assert.deepEqual(errors, []);
    console.log('PASS ' + label);
  } catch (error) {
    console.error('FAIL ' + label, error);
    failures.push(label);
  } finally { await page.close(); }
}

try {
  await test('dashboard metrics, accessible chart, cards and risk filter agree', async (page, go, $) => {
    await go('dashboard.html');
    assert.equal(await $('#m-projects + p').textContent(), '8');
    assert.equal(new Set(await $('[data-project-cards] a').evaluateAll(nodes => nodes.map(a => a.href))).size, 3);
    const totals = new Set();
    for (const range of ['7d', '24h', '30d']) {
      await page.getByRole('radio', { name: range, exact: true }).click();
      const sum = (await $('#volume-table td').allTextContents()).reduce((a, b) => a + Number(b), 0);
      assert.equal(Number(await $('#m-completed + p').textContent()), sum);
      assert.equal(await $('.demo-chart__bar').count(), await $('#volume-table tbody tr').count());
      totals.add(sum);
    }
    assert.equal(totals.size, 3);
    await $('.sk-alert--warning a').click();
    assert.deepEqual(await $('#project-table tbody tr:visible th a').allTextContents(), ['Mobile onboarding', 'Website redesign']);
    await $('#project-table tbody tr:visible th a').first().click();
    assert.equal(await $('h1').textContent(), 'Mobile onboarding');
    await $('.sk-breadcrumbs a').click();
    assert.equal(await $('#project-table tbody tr:visible').count(), 2);
  });
  await test('dashboard dismiss and chart disclosure preserve keyboard navigation', async (page, go, $) => {
    await go('dashboard.html');
    await $('.sk-alert__dismiss').press('Enter');
    assert.equal(await $('.sk-alert--warning').isVisible(), false);
    assert.equal(await $('.docs-metrics').evaluate(node => document.activeElement === node), true);
    const toggle = $('[aria-controls="volume-table"]');
    await toggle.press('Enter');
    assert.equal(await $('#volume-table').isVisible(), true);
    assert.equal(await toggle.innerText(), 'Hide data table');
    await toggle.press('Space');
    assert.equal(await $('#volume-table').isVisible(), false);
    assert.equal(await toggle.innerText(), 'Show data table');
  });
  for (const width of [1440, 360]) {
    await test('filters update independently while open at ' + width + 'px', async (page, go, $) => {
      await page.setViewportSize({ width, height: 820 });
      await go('list.html?page=2');
      const filters = $('#project-filters'), trigger = $('[data-sk-popover-target="project-filters"]');
      const matches = $('[data-project-matches]'), count = $('[data-sk-filter-count]');
      const team = value => filters.locator('[value="' + value + '"]');
      const focused = locator => locator.evaluate(el => el === document.activeElement);
      const rows = $('#project-table tbody tr:visible th a');
      const position = () => $('[data-sk-project-filters], [data-project-tools]').evaluateAll(nodes =>
        nodes.map(node => node.getBoundingClientRect().top));
      const top = await position();
      await trigger.click();
      assert.equal(await filters.getByRole('button', { name: 'Apply' }).count(), 0);
      const panelBox = await filters.boundingBox();
      await team('Marketing').press('Space');
      assert.equal(await focused(team('Marketing')), true);
      assert.equal(await matches.textContent(), '1 project');
      assert.deepEqual(await rows.allTextContents(), ['Onboarding emails']);
      assert.equal(new URL(page.url()).searchParams.has('page'), false);
      await team('Product').check();
      assert.equal(await matches.textContent(), '5 projects');
      await $('#project-risk').check();
      assert.equal(await matches.textContent(), '2 projects');
      assert.deepEqual(await rows.allTextContents(), ['Mobile onboarding', 'Website redesign']);
      await team('Product').uncheck();
      assert.equal(await matches.textContent(), '0 projects');
      assert.equal(await $('[data-sk-filter-empty]').isVisible(), true);
      await filters.evaluate(panel => {
        for (const input of panel.querySelectorAll('fieldset input:not(:checked)')) input.click();
      });
      assert.equal(await count.textContent(), '5');
      assert.equal(await matches.textContent(), '2 projects');
      assert.equal(await filters.isVisible(), true);
      assert.deepEqual(await position(), top);
      assert.deepEqual(await filters.boundingBox(), panelBox);
      await page.keyboard.press('Escape');
      assert.equal(await focused(trigger), true);
      assert.equal(await filters.isVisible(), false);
      const remove = page.getByRole('button', { name: 'Remove team filter Marketing' });
      await remove.press('Enter');
      assert.equal(await focused(page.getByRole('button', { name: 'Remove team filter Platform' })), true);
      assert.deepEqual(new URL(page.url()).searchParams.getAll('team'), ['Product', 'Platform', 'Research']);
      await trigger.click();
      assert.equal(await team('Marketing').isChecked(), false);
      const clear = filters.getByRole('button', { name: 'Clear all' });
      await clear.press('Enter');
      assert.equal(await focused(clear), true);
      assert.equal(await filters.isVisible(), true);
      assert.equal(await filters.locator(':checked').count(), 0);
      assert.equal(await count.textContent(), '0');
      assert.equal(await matches.textContent(), '8 projects');
      assert.equal(new URL(page.url()).search, '');
      await filters.getByRole('button', { name: 'Done' }).press('Enter');
      assert.equal(await focused(trigger), true);
      assert.equal(await filters.isVisible(), false);
      await trigger.press('Enter');
      await team('Product').press('Shift+Tab');
      assert.equal(await focused(trigger), true);
      await trigger.press('Enter');
      await filters.getByRole('button', { name: 'Done' }).press('Tab');
      assert.equal(await focused($('[data-sk-project-filters] [data-sk-filter-clear]')), true);
      assert.equal(await filters.isVisible(), false);
    });
  }
  await test('rapid input updates results while coalescing history writes and announcements', async (page, go, $) => {
    await go('list.html');
    const writes = await $('#project-q').evaluate(input => {
      const original = history.replaceState.bind(history);
      let writes = 0;
      history.replaceState = (...args) => { writes++; return original(...args); };
      const live = document.querySelector('[data-project-announcement]');
      window.announcements = [];
      new MutationObserver(changes => {
        for (const change of changes) window.announcements.push(change.target.textContent);
      }).observe(live, { childList: true });
      for (let i = 0; i < 130; i++) {
        input.value = 'Draft ' + i;
        input.dispatchEvent(new Event('input'));
      }
      input.value = 'Website redesign';
      input.dispatchEvent(new Event('input'));
      return writes;
    });
    assert.ok(writes < 5);
    assert.deepEqual(await $('#project-table tbody tr:visible th a').allTextContents(), ['Website redesign']);
    const status = $('[data-sk-filter-status]');
    assert.equal(await status.textContent(), 'Showing 1–1 of 1 project');
    assert.equal(await status.getAttribute('role'), null);
    await page.waitForFunction(() => window.announcements.length > 0);
    assert.deepEqual(await page.evaluate(() => window.announcements), ['Showing 1–1 of 1 project']);
    await page.waitForFunction(() => new URL(location.href).searchParams.get('q') === 'Website redesign');
  });
  await test('clear search keeps active filters and restores keyboard focus', async (page, go, $) => {
    await go('list.html?filter=at-risk&q=mobile');
    const clear = $('#project-q + .sk-search__clear'), search = $('#project-q');
    const rows = $('#project-table tbody tr:visible th a');
    assert.deepEqual(await rows.allTextContents(), ['Mobile onboarding']);
    await clear.press('Enter');
    assert.equal(await search.inputValue(), '');
    assert.equal(await search.evaluate(el => el === document.activeElement), true);
    assert.equal(await clear.isVisible(), false);
    assert.equal(new URL(page.url()).search, '?filter=at-risk');
    assert.deepEqual(await rows.allTextContents(), ['Mobile onboarding', 'Website redesign']);
    await page.goBack();
    assert.equal(await clear.isVisible(), true);
    assert.equal(await search.inputValue(), 'mobile');
    await search.press('Escape');
    assert.deepEqual(await rows.allTextContents(), ['Mobile onboarding', 'Website redesign']);
    assert.equal(await clear.isVisible(), false);
  });
  await test('typed search keeps focus and history restores controls and results together', async (page, go, $) => {
    await go('list.html');
    const search = $('#project-q'), panel = $('#project-filters');
    const rows = $('#project-table tbody tr:visible th a');
    const historyLength = await page.evaluate(() => history.length);
    await search.pressSequentially('onboarding');
    assert.equal(await search.evaluate(el => el === document.activeElement && el.selectionStart === 10), true);
    assert.equal(await page.evaluate(() => history.length), historyLength + 1);
    assert.deepEqual(await rows.allTextContents(), ['Mobile onboarding', 'Onboarding emails']);
    await $('[data-sk-popover-target="project-filters"]').click();
    await panel.locator('[value=Marketing]').check();
    assert.deepEqual(await rows.allTextContents(), ['Onboarding emails']);
    await page.goBack();
    assert.equal(await panel.locator('[value=Marketing]').isChecked(), false);
    assert.equal(await search.inputValue(), 'onboarding');
    assert.equal(await rows.count(), 2);
    await page.goBack();
    assert.equal(await search.inputValue(), '');
    assert.equal(await rows.count(), 4);
    await page.goForward();
    await page.goForward();
    assert.equal(await panel.locator('[value=Marketing]').isChecked(), true);
    assert.equal(await search.inputValue(), 'onboarding');
    assert.deepEqual(await rows.allTextContents(), ['Onboarding emails']);
    await page.reload();
    assert.equal(await panel.locator('[value=Marketing]').isChecked(), true);
    assert.equal(await search.inputValue(), 'onboarding');
    assert.deepEqual(await rows.allTextContents(), ['Onboarding emails']);
  });
  await test('owner search, date feedback, chips, URLs and saved views', async (page, go, $) => {
    await go('list.html');
    await $('#project-q').fill('Priya Raman');
    assert.equal(await $('#project-table tbody tr:visible').count(), 2);
    await $('#due-from').fill('2026-09-01');
    await $('#due-to').fill('2026-08-01');
    assert.equal(await $('#date-range-error').isVisible(), true);
    await page.getByRole('button', { name: 'Remove filter To 2026-08-01' }).click();
    assert.equal(await $('#date-range-error').isVisible(), false);
    await $('[data-sk-sort]').nth(1).click();
    await $('[data-project-views] summary').click();
    await $('#view-name').fill('Next month');
    await $('[data-project-views] form button').click();
    const url = page.url();
    await $('[data-sk-project-filters] [data-sk-filter-clear]').click();
    await $('[data-project-bookmarks] a').click();
    assert.equal(await $('[data-project-views]').evaluate(view => view.open), true);
    assert.equal(await $('[data-project-bookmarks] a').evaluate(el => el === document.activeElement), true);
    assert.equal(page.url(), url);
    assert.deepEqual(await $('#project-table tbody tr:visible th a').allTextContents(), ['Accessibility audit']);
    await $('#project-table tbody tr:visible th a').click();
    assert.equal(await $('.sk-breadcrumbs [aria-current]').textContent(), 'Accessibility audit');
    await $('.sk-breadcrumbs a').click();
    assert.equal(page.url(), url);
    await $('[data-project-views] summary').click();
    await $('[data-project-bookmarks] button').click();
    assert.equal(await $('[data-project-bookmarks] a').count(), 0);
  });
  await test('invalid date ranges cannot expand selection or expose bulk actions', async (page, go, $) => {
    await go('list.html');
    await $('#due-from').fill('2026-09-01');
    await $('[data-sk-select-all]').check();
    assert.equal(await $('[data-sk-select-row]:checked').count(), 3);
    await $('#due-to').fill('2026-08-31');
    for (const reload of [false, true]) {
      if (reload) await page.reload();
      assert.equal(await $('#date-range-error').isVisible(), true);
      assert.equal(await $('#project-table tbody tr:visible').count(), 0);
      assert.equal(await $('[data-sk-select-row]:checked').count(), 0);
      assert.equal(await $('[data-sk-select-all]').isDisabled(), true);
      assert.equal(await $('[data-sk-export]').isDisabled(), true);
      assert.equal(await $('#project-bulk-bar').isVisible(), false);
      assert.equal(await $('[data-project-all]').isVisible(), false);
    }
    await $('#due-to').fill('');
    assert.equal(await $('#project-table tbody tr:visible').count(), 3);
    assert.equal(await $('[data-sk-select-row]:checked').count(), 0);
    assert.equal(await $('[data-sk-select-all]').isEnabled(), true);
  });
  await test('cross-page selection survives sorting, explicitly scopes deletion and retries failed rows only', async (page, go, $) => {
    await go('list.html');
    await $('[data-sk-select-all]').check();
    await $('[data-sk-sort]').nth(1).click();
    assert.equal(await $('[data-sk-select-row]:checked').count(), 4);
    await $('[data-sk-sort]').first().click();
    await $('[data-project-all]').click();
    await $('[data-sk-dialog-open="bulk-delete-dialog"]').click();
    assert.match(await $('#bd-title').textContent(), /8 projects/);
    await $('#bulk-delete-dialog [value=cancel]').click();
    await $('[data-sk-portfolio]').click();
    assert.equal(await $('[data-sk-select-row]:checked').count(), 1);
    assert.match(await $('[data-project-partial] p').textContent(), /Billing overhaul/);
    await $('[data-project-partial] button').click();
    await page.reload();
    assert.equal(await $('#project-table tbody th').filter({ hasText: 'Q3 portfolio' }).count(), 8);
    await $('[data-sk-page-next]').click();
    await page.reload();
    assert.match(await $('[data-sk-page-label]').textContent(), /2 of 2/);
  });
  await test('duplicated records have independent actions and survive deletion and undo', async (page, go, $) => {
    await go('list.html');
    await $('[data-project-trigger]').first().click();
    await $('[data-project-menu]:visible [data-project-action=duplicate]').click();
    await page.waitForURL('**/example-detail.html?*');
    assert.equal(await $('h1').textContent(), 'Accessibility audit (copy)');
    await $('.sk-breadcrumbs a').click();
    const row = $('#project-table tbody tr').filter({ hasText: '(copy)' });
    await row.locator('[data-project-trigger]').click();
    assert.equal(await row.count(), 1);
    await $('[data-project-menu]:visible [data-sk-dialog-open]').click();
    await $('#dp-confirm').fill('Accessibility audit (copy)');
    await $('#delete-project-dialog [value=confirm]').click();
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await row.locator('[data-project-trigger]').click();
    assert.equal(await $('[data-project-menu]:visible').count(), 1);
    await page.reload();
    assert.equal(await row.count(), 1);
    assert.equal(await $('#project-table tbody tr').count(), 9);
  });
  await test('old project links cannot open a different project after deletion', async (page, go, $) => {
    await go('detail.html?project=Website%20redesign');
    assert.equal(await $('h1').textContent(), 'Website redesign');
    await go('list.html?q=Website');
    await $('#project-table tr:visible [data-project-trigger]').click();
    await $('[data-project-menu]:visible [data-sk-dialog-open]').click();
    await $('#dp-confirm').fill('Website redesign');
    await $('#delete-project-dialog [value=confirm]').click();
    await $('[data-sk-filter-empty]').waitFor();
    await go('form.html');
    await $('#project-name').fill('website');
    await $('#team').selectOption('research');
    await $('form[data-sk-validate] [type=submit]').click();
    await page.waitForURL('**/example-list.html');
    await $('#project-q').fill('website');
    await $('#project-table tbody tr:visible th a').click();
    assert.equal(await $('h1').textContent(), 'website');
    for (const route of ['detail.html?project=website', 'form.html?project=website', 'detail.html?project=Website%20redesign']) {
      await go(route);
      assert.equal(await $('h1').textContent(), 'Project unavailable');
    }
  });
  await test('desktop task inspection keeps focus visible and restores it on Escape', async (page, go, $) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await go('detail.html');
    const trigger = $('[data-sk-drawer-open=task-drawer]').first();
    await trigger.press('Enter');
    const drawer = $('#task-drawer');
    await drawer.waitFor();
    assert.equal(await drawer.getAttribute('aria-modal'), 'true');
    for (const key of ['Tab', 'Tab', 'Tab', 'Shift+Tab']) {
      await page.keyboard.press(key);
      assert.ok(await drawer.evaluate(el => el.contains(document.activeElement)));
    }
    await page.keyboard.press('Escape');
    await drawer.waitFor({ state: 'hidden' });
    assert.ok(await trigger.evaluate(el => el === document.activeElement));
  });
  await test('mobile editing returns focus to the inspected record', async (page, go, $) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await go('detail.html');
    const trigger = $('[data-sk-drawer-open=task-drawer]').first();
    await trigger.click();
    await $('[data-sk-task-edit]').click();
    await $('#task-editor-name').fill('Reviewed task');
    await $('#task-editor [type=submit]').click();
    await $('#task-drawer').waitFor();
    assert.equal(await $('#task-drawer-title').textContent(), 'Reviewed task');
    await $('[data-sk-task-edit]').click();
    await $('#task-editor-name').fill('Discarded edit');
    await page.keyboard.press('Escape');
    await $('#task-drawer').waitFor();
    assert.equal(await $('#task-drawer-title').textContent(), 'Reviewed task');
    await $('#task-drawer [data-sk-drawer-close]').click();
    assert.equal(await trigger.evaluate(el => el === document.activeElement), true);
  });
  await test('task detail, defaults, status and counts persist together', async (page, go, $) => {
    await go('detail.html?project=website');
    const tasks = $('#panel-tasks tbody tr');
    assert.equal(await tasks.count(), 6);
    await tasks.first().locator('button').click();
    assert.deepEqual(await $('#task-drawer dd').allTextContents(), ['Done', 'Low', 'Ana Silva', '8 Aug 2026']);
    await $('#task-drawer [data-sk-drawer-close]').click();
    await $('[data-sk-task-add]').click();
    await $('#task-editor-name').fill('Check keyboard navigation');
    await $('#task-editor [type=submit]').click();
    await page.reload();
    assert.equal(await $('.sk-tabs__count').textContent(), '7');
    assert.match(await $('#tasks-caption').textContent(), /7 of 7/);
    await tasks.last().locator('button').click();
    assert.deepEqual(await $('#task-drawer dd').allTextContents(), ['To do', 'Medium', 'Unassigned', 'No due date']);
    await $('[data-sk-task-edit]').click();
    await $('#task-status').selectOption('Done');
    await $('#task-editor [type=submit]').click();
    assert.match(await $('.sk-page-header__description').textContent(), /7 tasks, 3 complete/);
    await $('[data-sk-task-delete]').click();
    assert.equal(await $('.sk-tabs__count').textContent(), '6');
  });
  await test('project assignments require a chosen owner and round trip people by ID', async (page, go, $) => {
    const owner = $('#project-choice-owner'), reviewers = $('#project-choice-reviewers');
    const submit = $('form[data-sk-validate] [type=submit]');
    const saved = () => page.evaluate(() => {
      const { ownerId, reviewerIds } = JSON.parse(sessionStorage.getItem('sk-demo-projects')).projects
        .find(project => project.name === 'Owner lookup');
      return { ownerId, reviewerIds };
    });
    await go('form.html');
    assert.equal(await owner.inputValue(), 'Ana Silva');
    await $('#project-name').fill('Owner lookup');
    await owner.fill('Priya Raman');
    await submit.click();
    assert.equal(await owner.getAttribute('aria-invalid'), 'true');
    assert.equal(await $('#error-summary a').getAttribute('href'), '#project-choice-owner');
    assert.equal(await page.evaluate(() => sessionStorage.getItem('sk-demo-projects')), null);
    await $('#error-summary a').click();
    await owner.press('ArrowDown');
    await owner.press('Enter');
    assert.equal(await owner.getAttribute('aria-invalid'), null);
    assert.equal(await owner.inputValue(), 'Priya Raman');
    await reviewers.fill('sam');
    await $('#project-reviewer-list [data-value="u-416"]').click();
    await reviewers.fill('Andre');
    await reviewers.press('ArrowDown');
    await reviewers.press('Enter');
    await submit.click();
    await page.waitForURL('**/example-list.html');
    assert.deepEqual(await saved(), { ownerId: 'u-312', reviewerIds: ['u-416', 'u-207'] });
    await $('#project-q').fill('Sam Lee');
    const row = $('#project-table tbody tr:visible');
    assert.equal(await row.locator('[data-project-owner]').textContent(), 'Priya Raman');
    assert.match(await row.textContent(), /Sam Lee, Andre Kim/);
    await row.locator('th a').click();
    await $('#tab-details').click();
    assert.match(await $('#panel-details').textContent(), /Sam Lee, Andre Kim/);
    await $('#tab-people').click();
    assert.deepEqual(await $('#panel-people li').allTextContents(),
      ['Priya Raman · Owner', 'Sam Lee · Reviewer', 'Andre Kim · Reviewer']);
    await $('[data-project-edit]').click();
    assert.equal(await owner.inputValue(), 'Priya Raman');
    assert.deepEqual(await $('.sk-combobox__token > span').allTextContents(), ['Sam Lee', 'Andre Kim']);
    await page.getByRole('button', { name: 'Remove Sam Lee' }).click();
    await owner.fill('Andre');
    await $('#project-owner-list [data-value="u-207"]').click();
    await submit.click();
    await page.waitForURL('**/example-detail.html?*');
    assert.deepEqual(await saved(), { ownerId: 'u-207', reviewerIds: ['u-207'] });
    await $('#tab-people').click();
    assert.deepEqual(await $('#panel-people li').allTextContents(), ['Andre Kim · Owner, Reviewer']);
    await go('form.html?project=help');
    assert.equal(await owner.inputValue(), 'Lena Ohlsson');
  });
  await test('invalid drafts block submit and edits round trip every field', async (page, go, $) => {
    await go('form.html');
    await $('#project-name').fill('Research refresh');
    await $('#project-key').fill('RRF');
    await $('#team').selectOption('research');
    await $('#start-date').fill('2026-02-31');
    await $('#target-days').fill('abc');
    const submit = $('form[data-sk-validate] [type=submit]');
    await submit.click();
    assert.equal(await $('#error-summary').isVisible(), true);
    assert.equal(await $('#error-summary a').count(), 2);
    await $('#start-date').fill('2026-09-01');
    await $('#target-days').fill('10');
    await $('[name=visibility][value=private]').check();
    await $('[name=notify][value=overdue]').check();
    await $('#labels').fill('quarterly');
    await $('#labels').press('Enter');
    await $('#summary').fill('Scope the next customer interviews.');
    await submit.click();
    await page.waitForURL('**/example-list.html');
    await $('#project-q').fill('Research refresh');
    const row = $('#project-table tbody tr:visible');
    assert.equal(await row.locator('time').getAttribute('datetime'), '2026-09-15');
    await row.locator('[aria-haspopup=menu]').click();
    assert.equal(await row.count(), 1);
    await $('[data-project-menu]:visible a').click();
    assert.equal(await $('h1').textContent(), 'Edit project');
    assert.equal(await submit.textContent(), 'Save changes');
    assert.equal(await $('#project-name').inputValue(), 'Research refresh');
    assert.equal(await $('#project-key').inputValue(), 'RRF');
    assert.equal(await $('#team').inputValue(), 'research');
    assert.equal(await $('#target-days').inputValue(), '10');
    assert.equal(await $('#start-date').inputValue(), '2026-09-01');
    assert.equal(await $('[name=visibility]:checked').inputValue(), 'private');
    assert.equal(await $('[name=notify]:checked').count(), 2);
    assert.match(await $('.sk-tag-input').textContent(), /quarterly/);
    assert.equal(await $('#summary').inputValue(), 'Scope the next customer interviews.');
    await $('#project-name').fill('Research plan');
    await submit.click();
    await page.waitForURL('**/example-detail.html?*');
    assert.equal(await $('h1').textContent(), 'Research plan');
    await go('list.html');
    assert.equal(await $('#project-table tbody tr').count(), 9);
  });
  await test('failed save preserves dirty input and reports failure', async (page, go, $) => {
    await page.addInitScript(() => {
      Storage.prototype.setItem = function () { throw new DOMException('Blocked', 'SecurityError'); };
    });
    await go('form.html');
    await $('#project-name').fill('Offline draft');
    await $('form[data-sk-validate] [type=submit]').click();
    assert.match(await $('#project-error').textContent(), /Could not save/);
    assert.equal(await $('#project-name').inputValue(), 'Offline draft');
    assert.equal(await page.evaluate(() => !window.dispatchEvent(new Event('beforeunload', { cancelable: true }))), true);
  });
  await test('mobile pricing links carry the selected plan through setup and review', async (page, go, $) => {
    await page.setViewportSize({ width: 360, height: 780 });
    for (const [index, plan] of ['free', 'team', 'organisation'].entries()) {
      await go('marketing.html');
      await $('.mk__plan a').nth(index).click();
      assert.equal(new URL(page.url()).searchParams.get('plan'), plan);
      await $('[data-setup-plan]').waitFor();
      assert.ok((await $('[data-setup-plan]').innerText()).toLowerCase().startsWith(plan));
    }
    await $('#setup-name').fill('W'.repeat(60));
    await $('#step-workspace button').click();
    await $('#invite-emails').fill('reviewer@example.org');
    await $('#step-invites [type=submit]').click();
    await $('#step-review').waitFor();
    assert.match(await $('[data-sk-setup-summary]').innerText(), /Organisation plan/);
    assert.ok(await $('main').evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    await $('[data-sk-setup-confirm]').click();
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('sk-demo-workspace')).plan), 'organisation');
    await page.reload();
    assert.equal(await $('#step-workspace').isVisible(), true);
    assert.equal(await $('[data-sk-setup-confirm]').isVisible(), false);
  });
  await test('marketing FAQ and plan comparison work with the keyboard on mobile', async (page, go, $) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await go('marketing.html');
    const table = $('[aria-labelledby="compare-caption"]');
    await table.press('ArrowRight');
    await page.waitForFunction(() => document.querySelector('[aria-labelledby="compare-caption"]').scrollLeft > 0);
    await $('#faq-1').press('End');
    assert.equal(await $('#faq-4').evaluate(el => el === document.activeElement), true);
    await page.keyboard.press('Enter');
    assert.equal(await $('#faq-4-panel').isVisible(), true);
    await $('#faq-4-panel a').click();
    assert.ok(page.url().endsWith('/accessibility.html'));
  });
  await test('onboarding carries roles and notification choices to confirmation', async (page, go, $) => {
    await go('onboarding.html');
    await $('#setup-name').fill('Audit team');
    await $('#step-workspace button').click();
    await $('#step-invites').waitFor();
    assert.equal(await $('[data-setup-team]').innerText(), 'Audit team');
    await $('#invite-emails').fill('invalid');
    await $('#step-invites [type=submit]').click();
    assert.equal(await $('#invite-emails').getAttribute('aria-invalid'), 'true');
    await $('#invite-emails').fill('a@example.org');
    await $('#invite-role').selectOption('viewer');
    await $('[name=notifyInvitees]').uncheck();
    await $('#step-invites [type=submit]').click();
    await $('#step-review').waitFor();
    assert.match(await $('[data-sk-setup-summary]').innerText(), /Audit team.*viewer.*Do not send/);
    await $('[data-sk-setup-confirm]').click();
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('sk-demo-workspace'))),
      { name: 'Audit team', invitations: 'a@example.org', role: 'viewer', notifyInvitees: false });
    await $('[data-setup-finish]').click();
    assert.ok(page.url().endsWith('dashboard.html'));
  });
  await test('password recovery clears old confirmations on edit and reopen', async (page, go, $) => {
    await go('signin.html');
    const open = $('[data-sk-reset-open]'), input = $('#reset-email'), message = $('[data-sk-reset-status]');
    await open.click();
    await input.fill('first@example.org');
    await input.press('Enter');
    assert.match(await message.innerText(), /sends no email/);
    await input.fill('second@example.org');
    assert.equal(await message.textContent(), '');
    await input.press('Enter');
    await page.keyboard.press('Escape');
    await $('#password-reset').waitFor({ state: 'hidden' });
    await open.click();
    assert.equal(await input.inputValue(), '');
    assert.equal(await message.textContent(), '');
    await $('#password-reset [data-sk-dialog-close]').click();
    await $('[data-sk-sso]').click();
    assert.equal(await $('#otp').evaluate(node => node === document.activeElement), true);
    await $('#signin-challenge [data-sk-dialog-close]').click();
    assert.equal(await $('#signin-challenge').isVisible(), false);
  });
  await test('sign-in accepts the replacement demo code and settings follow navigation', async (page, go, $) => {
    await go('signin.html');
    await $('[data-sk-sso]').click();
    await $('[data-sk-resend]').click();
    await $('#otp').fill('123456');
    await $('#signin-challenge [type=submit]').click();
    assert.equal(await $('#otp').evaluate(el => el.validity.customError), true);
    await $('#otp').fill('654321');
    await $('#signin-challenge [type=submit]').click();
    await page.waitForURL('**/example-dashboard.html');
    await go('settings.html');
    await $('#reduce-motion').click();
    await $('#mono-ids').click();
    await page.waitForFunction(() => localStorage.getItem('sk-setting-mono-ids') === 'false');
    await go('detail.html');
    assert.equal(await $('html').getAttribute('data-sk-reduce-motion'), '');
    assert.equal(await $('html').getAttribute('data-sk-mono-ids'), null);
  });
  await test('account preview rejects broken images and uses the global notification region', async (page, go, $) => {
    await go('settings.html');
    await $('#profile-photo').setInputFiles({ name: 'broken.png', mimeType: 'image/png', buffer: Buffer.from('broken') });
    await page.getByText('Could not load this image. Choose a different photo.').waitFor();
    assert.equal(await $('#profile .sk-avatar').innerText(), 'AK');
    await $('main').evaluate(el => {
      const preview = document.createElement('div');
      preview.className = 'sk-toast-region';
      el.prepend(preview);
    });
    await $('[data-sk-dialog-open="delete-account-dialog"]').click();
    await $('#da-confirm').fill('andre.kim@example.com');
    await page.keyboard.press('Escape');
    await $('[data-sk-dialog-open="delete-account-dialog"]').click();
    assert.equal(await $('#da-confirm').inputValue(), '');
    assert.equal(await $('#delete-account-dialog [value=confirm]').isEnabled(), false);
    await $('#da-confirm').fill('andre.kim@example.com');
    await $('#delete-account-dialog [value=confirm]').click();
    await $('body > .sk-toast-region .sk-toast').waitFor();
    assert.match(await $('body > .sk-toast-region').innerText(), /account is unchanged/);
    assert.equal(await $('main .sk-toast-region').innerText(), '');
  });
  await test('retry examples recover in place and preserve successful work', async (page, go, $) => {
    await go('states.html');
    await $('#err-key').fill('WEB');
    assert.equal(await $('#err-key-error').isVisible(), false);
    await $('[data-state-retry]').click();
    await page.getByText('Refresh activity', { exact: true }).waitFor();
    await $('[data-state-failed]').click();
    assert.equal(await $('#failed-tasks li:visible').count(), 2);
    await $('[data-state-retry-failed]').click();
    assert.match(await $('[data-state-partial] .sk-alert__title').textContent(), /12 of 12 tasks moved/);
    await $('[data-state-request]').click();
    assert.equal(await page.getByText(/demonstration sends no message/).isVisible(), true);
  });
  await test('cards fit long project names, enlarged text, RTL and dark mode', async (page, go, $) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.setViewportSize({ width: 320, height: 900 });
    await go('form.html?project=website');
    await $('#project-name').fill('W'.repeat(60));
    const reviewers = $('#project-choice-reviewers');
    for (const name of ['Lena', 'Priya']) {
      await reviewers.fill(name);
      await reviewers.press('ArrowDown');
      await reviewers.press('Enter');
    }
    await $('form[data-sk-validate] [type=submit]').click();
    await page.waitForURL('**/example-detail.html?*');
    for (const route of ['list.html?page=2', 'detail.html?project=website', 'dashboard.html', 'form.html?project=website',
      'signin.html', 'onboarding.html', 'marketing.html', 'settings.html', 'states.html', 'workspace.html']) {
      await go(route);
      if (route.startsWith('form.html')) assert.equal(await $('.sk-combobox__token').count(), 2);
      for (const scale of [100, 200]) {
        await page.evaluate(scale => document.documentElement.style.fontSize = scale + '%', scale);
        for (const dir of ['ltr', 'rtl']) {
          await page.evaluate(dir => document.documentElement.dir = dir, dir);
          assert.ok(await $('main').evaluate(el => el.scrollWidth <= el.clientWidth + 1), route + ' ' + scale + '% ' + dir);
          assert.ok(await $('.mk__plan .sk-badge').evaluateAll(nodes => nodes.every(el => el.scrollWidth <= el.clientWidth + 1)));
          assert.ok(await $('.project-table').evaluateAll(tables => tables.every(el => el.scrollWidth <= el.clientWidth + 1)));
          assert.ok(await $('.project-table tbody tr:visible td:last-child button').evaluateAll(buttons =>
            buttons.every(el => el.getBoundingClientRect().left >= 0 && el.getBoundingClientRect().right <= innerWidth)));
        }
      }
    }
  });
  await test('mobile filters and density remain available in both directions', async (page, go, $) => {
    await page.setViewportSize({ width: 320, height: 780 });
    await go('list.html');
    assert.equal(await $('#due-from').isVisible(), false);
    await $('[data-project-expand]').click();
    assert.equal(await $('#due-from').isVisible(), true);
    await $('#project-density [data-sk-density-option=dense]').click();
    assert.equal(await $('#project-table').getAttribute('data-sk-density'), 'dense');
    for (const dir of ['ltr', 'rtl']) {
      await page.evaluate(dir => document.documentElement.dir = dir, dir);
      assert.ok(await $('main').evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    }
  });
} finally {
  await browser.close();
  server.close();
}
assert.deepEqual(failures, []);
