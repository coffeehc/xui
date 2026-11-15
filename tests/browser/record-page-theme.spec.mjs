import {test, expect} from '@playwright/test';
import {compileComponentTheme} from '@coffeehc/xui-react/layout';

const paint = (node, property) => node.evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);

async function followRecord(page, query) {
  await page.goto('/query-page-react/' + query);
  const input = page.getByRole('textbox', {name:'Agent ID'});
  await input.fill('research');
  await input.press('Enter');
  const table = page.getByRole('table', {name:'消息查询结果'});
  const row = table.getByRole('row').filter({hasText:'MSG-002'});
  const other = table.getByRole('row').filter({hasText:'MSG-001'});
  const id = row.getByText('MSG-002', {exact:true});
  const mark = row.getByRole('button', {name:'标记', exact:true});
  const more = row.getByRole('button', {name:'MSG-002 更多操作'});
  const styles = {};
  const baseText = await paint(id, 'color');
  styles.action = await paint(mark, 'font-weight');
  styles.trigger = await paint(more, 'text-decoration-line');
  await input.fill('unsubmitted');
  await mark.click();
  await expect(row.getByRole('button', {name:'已标记'})).toBeDisabled();
  styles.row = await paint(row, 'background-color');
  styles.secondary = await paint(id, 'color');
  await expect(other.getByText('MSG-001', {exact:true})).toHaveCSS('color', baseText);

  const popup = page.getByRole('menu'), details = popup.getByRole('menuitem', {name:'查看详情'});
  const remove = popup.getByRole('menuitem', {name:'移除标记'});
  await more.press('ArrowDown');
  await expect(details).toBeFocused();
  styles.menu = await paint(popup, 'border-top-color');
  styles.danger = await paint(remove, 'font-weight');
  styles.normal = await paint(details, 'font-weight');
  await details.press('Enter');
  const sheet = page.getByRole('dialog', {name:'消息详情'});
  await expect(sheet).toBeVisible();
  styles.sheet = await paint(sheet.getByRole('heading', {name:'消息详情'}), 'color');
  const first = sheet.getByRole('tab', {name:'记录信息'}), second = sheet.getByRole('tab', {name:'投递状态'});
  styles.active = await paint(first, 'background-color');
  const inactive = await paint(second, 'background-color');
  await first.press('ArrowRight');
  await expect(second).toBeFocused();
  await second.press('Enter');
  await expect(second).toHaveAttribute('aria-selected','true');
  await expect(first).toHaveCSS('background-color', inactive);
  await expect(second).toHaveCSS('background-color', styles.active);
  await expect(sheet.getByRole('tabpanel', {name:'投递状态'})).toContainText('MSG-002');
  await page.keyboard.press('Escape');
  await expect(more).toBeFocused();

  await more.press('ArrowDown');
  await details.press('ArrowDown');
  await expect(remove).toBeFocused();
  await remove.press('Enter');
  const dialog = page.getByRole('dialog', {name:'移除标记'});
  await expect(dialog).toContainText('MSG-002');
  styles.dialog = await paint(dialog.getByRole('heading'), 'color');
  await dialog.getByRole('button', {name:'取消'}).click();
  await expect(more).toBeFocused();
  await expect(row.getByRole('button', {name:'已标记'})).toBeDisabled();
  await more.press('ArrowDown');
  await remove.click();
  await dialog.getByRole('button', {name:'移除标记'}).click();
  await expect(more).toBeFocused();
  await expect(mark).toBeEnabled();
  await expect(id).toHaveCSS('color', baseText);
  await more.press('ArrowDown');
  await expect(remove).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(more).toBeFocused();
  await expect(input).toHaveValue('unsubmitted');
  expect(await page.evaluate(()=>window.queryDemo.requestCount())).toBe(1);
  return styles;
}

for (const [mode, width] of [['light',1280], ['dark',390]]) {
  test(`one record uses the local theme across portals and keyboard transitions (${mode}, ${width}px)`, async ({page}) => {
    await page.setViewportSize({width, height:850});
    await page.emulateMedia({colorScheme:mode,reducedMotion:'reduce'});
    await page.addInitScript(mode=>sessionStorage.setItem('ui.theme.mode',mode),mode);
    const defaults = await followRecord(page, '?theme=default');
    const themed = await followRecord(page, '');
    for (const part of ['row','secondary','action','trigger','menu','danger','sheet','active','dialog'])
      expect(themed[part], part).not.toBe(defaults[part]);
    expect(themed.normal).toBe(defaults.normal);
  });
}

test('a button can match multiple parts and only its owning overlay paints the backdrop', async ({page}) => {
  await page.goto('/query-page-react/');
  await page.addStyleTag({content:compileComponentTheme('records', [
    {component:'tableActions',part:'overflowTrigger',style:{letterSpacing:'1px'}},
    {component:'button',part:'root',variant:'text',style:{letterSpacing:'2px'}},
    {component:'menu',part:'trigger',style:{fontStyle:'italic'}},
    {component:'dataTable',part:'cell',state:'selected',style:{verticalAlign:'bottom'}},
    {component:'sheet',part:'backdrop',style:{backgroundColor:'rgb(18, 24, 30)'}},
    {component:'dialog',part:'backdrop',style:{backgroundColor:'rgb(42, 36, 30)'}},
  ])});
  await page.getByRole('textbox', {name:'Agent ID'}).fill('research');
  await page.getByRole('button', {name:'查询消息',exact:true}).click();
  const row = page.getByRole('row').filter({hasText:'MSG-002'});
  const more = row.getByRole('button', {name:'MSG-002 更多操作'});
  await expect(more).toHaveCSS('letter-spacing','2px');
  await expect(more).toHaveCSS('font-style','italic');
  await row.getByRole('button', {name:'标记',exact:true}).click();
  await expect(row.getByRole('cell').first()).toHaveCSS('vertical-align','bottom');
  await expect(page.getByRole('row').filter({hasText:'MSG-001'}).getByRole('cell').first()).not.toHaveCSS('vertical-align','bottom');
  const backdrop = page.locator('.xui-backdrop:visible');
  await more.press('ArrowDown');
  await page.getByRole('menuitem',{name:'查看详情'}).press('Enter');
  await expect(backdrop).toHaveCSS('background-color','rgb(18, 24, 30)');
  await page.keyboard.press('Escape');
  await expect(more).toBeFocused();
  await more.press('ArrowDown');
  await page.getByRole('menuitem',{name:'移除标记'}).click();
  await expect(backdrop).toHaveCSS('background-color','rgb(42, 36, 30)');
  await page.keyboard.press('Escape');
  await expect(more).toBeFocused();
});
