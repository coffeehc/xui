import {test,expect} from '@playwright/test';

for (const width of [390,1280]) {
  test('在资源目录选择、折叠并查看负责人 ' + width, async ({page}) => {
    await page.setViewportSize({width,height:800});
    await page.goto('/foundations-v5-react/?directory');
    const tree = page.getByRole('tree',{name:'资源'});
    const item = name => tree.getByRole('treeitem',{name,exact:true});
    const detail = page.getByRole('region',{name:'资源详情'});
    const active = async name => expect(tree).toHaveAttribute('aria-activedescendant',await item(name).getAttribute('id'));
    await expect(item('API 网关')).toHaveAttribute('aria-selected','true');
    await expect(tree).toHaveAccessibleDescription('用方向键浏览，按 Enter 查看详情。');
    await tree.focus();
    await tree.press('ArrowDown');
    await active('消息队列');
    await expect(detail.getByRole('heading')).toHaveText('API 网关');
    await tree.press('Enter');
    await expect(detail.getByRole('heading')).toHaveText('消息队列');
    await expect(detail).toContainText('维护中');
    await expect(page.getByRole('status')).toHaveText('当前资源：消息队列');
    expect((await page.getByRole('status').boundingBox()).width).toBeLessThanOrEqual(1);
    await tree.press('ArrowLeft');
    await tree.press('ArrowLeft');
    await expect(item('应用服务')).toHaveAttribute('aria-expanded','false');
    await expect(item('消息队列')).toHaveCount(0);
    await tree.press('End');
    await tree.press('ArrowRight');
    await tree.press('ArrowRight');
    await active('值班手册');
    await tree.press('Space');
    await expect(detail.getByRole('heading')).toHaveText('值班手册');
    const group = detail.getByRole('group',{name:'负责人'});
    await expect(group.getByRole('img')).toHaveCount(2);
    const more = group.getByRole('button',{name:'查看另外 2 位负责人'});
    await more.focus();
    await more.press('Enter');
    const popup = page.getByRole('dialog',{name:'查看另外 2 位负责人'});
    await expect(popup.getByRole('listitem')).toHaveText(['贾宁','吴枫']);
    await page.keyboard.press('Escape');
    await expect(more).toBeFocused();
    await page.getByRole('button',{name:'收起全部'}).click();
    await active('团队文档');
    await expect(detail.getByRole('heading')).toHaveText('值班手册');
    await item('应用服务').locator('[data-tree-toggle]').click();
    await tree.press('a');
    await active('API 网关');
    await item('消息队列').getByText('消息队列').click();
    await expect(tree).toBeFocused();
    await expect(detail.getByRole('heading')).toHaveText('消息队列');
    await expect(group.getByRole('button',{name:'查看另外 1 位负责人'})).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

test('RTL 树按方向展开，焦点停在同一棵树内', async ({page}) => {
  await page.goto('/foundations-v5-react/?directory');
  const tree = page.getByRole('tree');
  await tree.evaluate(node => { node.dir = 'rtl'; });
  await tree.focus();
  await tree.press('End');
  await tree.press('ArrowLeft');
  await expect(tree.getByRole('treeitem',{name:'团队文档'})).toHaveAttribute('aria-expanded','true');
  await tree.press('ArrowRight');
  await expect(tree.getByRole('treeitem',{name:'团队文档'})).toHaveAttribute('aria-expanded','false');
  await tree.press('Home');
  await tree.press('Tab');
  await expect(page.getByRole('button',{name:'查看另外 2 位负责人'})).toBeFocused();
});
