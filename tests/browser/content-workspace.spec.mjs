import {test, expect} from '@playwright/test';
import {compileComponentTheme} from '@coffeehc/xui-react/layout';
import {chooseSelect} from './select-interaction.mjs';

test('manual query opens a reading workspace, reflows the same tab and returns focus to its row', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/log-react/?workspace&token-filters');
  const records = page.getByRole('combobox', {name: '分组 / 观察记录', exact: true});
  await chooseSelect(page, records, 'records');
  const trigger = page.getByRole('button', {name: '查看详情 demo:r2', exact: true});
  await expect(trigger).toBeVisible();

  const requests = () => page.evaluate(() => window.logDemo.getRequests().map(request => request.kind));
  const previous = await requests();
  const filters = page.getByRole('button', {name: '筛选条件', exact: true});
  if (await filters.getAttribute('aria-expanded') !== 'true') await filters.click();
  await page.getByRole('textbox', {name: '摘要文本', exact: true}).fill('来源请求超时');
  const severity = page.getByRole('combobox', {name:'等级', exact:true});
  await severity.fill('err');
  await expect(page.getByRole('option', {name:'error', exact:true})).toBeVisible();
  await severity.press('Enter');
  await expect(page.getByRole('button', {name:'移除 error', exact:true})).toBeVisible();
  await severity.press('Escape');
  expect(await requests()).toEqual(previous);
  await page.getByRole('button', {name: '应用筛选', exact: true}).click();
  await expect.poll(requests).toEqual([...previous, 'records']);
  const filter = await page.evaluate(() => window.logDemo.getRequests().at(-1).body.filter);
  expect(filter.text).toBe('来源请求超时');
  expect(filter.severities).toEqual(['error']);

  const source = '<img src=x>\n\t' + 'demo:worker(123) '.repeat(100);
  await page.evaluate(stack => {
    const rows = window.logDemo.getRows();
    window.logDemo.setRows(rows.map(row => row.id === 'demo:r2' ? {...row, stack} : row));
  }, source);
  await trigger.click();
  const dialog = page.getByRole('dialog', {name: '观察详情'});
  const detail = dialog.getByRole('tab', {name: '详细内容'});
  const stack = dialog.getByRole('tab', {name: '调用栈'});
  const pane = part => dialog.locator(`[data-xui-component="contentWorkspace"][data-xui-part="${part}"]`);
  await expect(detail).toHaveAttribute('aria-selected', 'true');
  await expect(dialog.getByRole('tabpanel')).toContainText('这是合成观察的详细内容。');
  await expect(pane('inspector')).toContainText('demo:r2');
  const wideMain = await pane('main').boundingBox();
  const wideInspector = await pane('inspector').boundingBox();
  expect(wideInspector.x).toBeGreaterThanOrEqual(wideMain.x + wideMain.width - 1);
  expect(wideMain.width / wideInspector.width).toBeCloseTo(2, 1);

  await detail.focus();
  await page.keyboard.press('ArrowRight');
  await expect(stack).toBeFocused();
  await expect(stack).toHaveAttribute('aria-selected', 'true');
  const code = dialog.getByRole('tabpanel').getByRole('region', {name: '调用栈'});
  expect(await code.textContent()).toBe(source);
  await expect(code.locator('img')).toHaveCount(0);
  await expect.poll(() => code.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);

  // Resize only the container so a viewport media query would fail.
  await pane('root').evaluate(el => {el.style.inlineSize = '30rem';});
  const narrowMain = await pane('main').boundingBox();
  const narrowInspector = await pane('inspector').boundingBox();
  expect(narrowInspector.y).toBeGreaterThanOrEqual(narrowMain.y + narrowMain.height - 1);
  await expect(stack).toBeFocused();
  await pane('root').evaluate(el => el.style.removeProperty('inline-size'));
  await page.setViewportSize({width: 390, height: 720});
  await page.evaluate(() => {document.documentElement.style.fontSize = '200%';});
  await expect(stack).toHaveAttribute('aria-selected', 'true');
  await expect(stack).toBeFocused();
  await code.focus();
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => code.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
  expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  expect(await requests()).toEqual([...previous, 'records', 'record']);
});

test('expired detail in workspace mode retains identifiers and omits the reader', async ({page}) => {
  await page.goto('/log-react/?workspace');
  await chooseSelect(page, page.getByRole('combobox', {name: '分组 / 观察记录', exact: true}), 'records');
  const expired = page.getByRole('button', {name: '查看详情 demo:r1', exact: true});
  await expired.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText(/已过保留期/)).toBeVisible();
  await expect(dialog.getByText('demo:r1', {exact: true})).toBeVisible();
  await expect(dialog.getByRole('tablist')).toHaveCount(0);
  await expect(dialog.locator('pre')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(expired).toBeFocused();
});

test('theme recipes style the rendered reader parts within their scope', async ({page}) => {
  await page.goto('/log-react/?workspace');
  await chooseSelect(page, page.getByRole('combobox', {name: '分组 / 观察记录', exact: true}), 'records');
  await page.getByRole('button', {name: '查看详情 demo:r2', exact: true}).click();
  const dialog = page.getByRole('dialog');
  const panes = dialog.locator('[data-xui-component="contentWorkspace"][data-xui-part="panes"]');
  const code = dialog.getByRole('tabpanel').locator('code');
  await expect(code).toBeVisible();
  const original = await panes.evaluate(el => getComputedStyle(el).gap);
  await page.addStyleTag({content: compileComponentTheme('reading', [
    {component: 'contentWorkspace', part: 'panes', style: {gap: 0}},
    {component: 'codeBlock', part: 'code', style: {fontStyle: 'italic'}},
  ])});
  await expect(panes).toHaveCSS('gap', original);
  await dialog.evaluate(el => el.setAttribute('data-xui-theme', 'reading'));
  await expect(panes).toHaveCSS('gap', '0px');
  await expect(code).toHaveCSS('font-style', 'italic');
  await dialog.evaluate(el => el.removeAttribute('data-xui-theme'));
  await expect(panes).toHaveCSS('gap', original);
  await expect(code).not.toHaveCSS('font-style', 'italic');
});
