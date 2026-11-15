import {test,expect} from '@playwright/test';
for(const kind of ['react'])for(const theme of ['light','dark','system'])test(`${kind} ${theme} table actions use semantic gap and wrap without clipping keyboard focus`,async({page},info)=>{
 await page.goto(`/capabilities-${kind}/`);await page.evaluate(theme=>window.xuiTheme?.setMode(theme),theme);await page.locator('button,summary').filter({hasText:'访问密钥标准接口'}).click();
 const edit=page.getByRole('button',{name:'Edit 示例过期令牌',exact:true});await expect(edit).toBeVisible();const actions=edit.locator('..');await expect(actions).toHaveClass(/xui-table-actions/);await expect(actions).toHaveCSS('gap','4px');
 await page.evaluate(()=>document.documentElement.style.setProperty('--table-action-gap','12px'));await expect(actions).toHaveCSS('gap','12px');
 await info.attach('api-key-actions',{body:await page.screenshot({fullPage:true}),contentType:'image/png'});
 await page.setViewportSize({width:390,height:844});await page.goto('/react/foundation-contract.html');await page.waitForFunction(()=>!!window.renderTableActionsCase);await page.evaluate(theme=>{document.documentElement.dataset.theme=theme;window.renderTableActionsCase();},theme);
 const group=page.locator('.xui-table-actions');await expect(group).toBeVisible();const buttons=group.getByRole('button');await expect(buttons).toHaveCount(3);
 const boxes=await buttons.evaluateAll(nodes=>nodes.map(node=>{const r=node.getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right};}));expect(boxes[1].top-boxes[0].bottom).toBeCloseTo(4,1);expect(boxes[2].top-boxes[1].bottom).toBeCloseTo(4,1);
 for(let index=0;index<3;index++){for(let step=0;step<5&&!await buttons.nth(index).evaluate(node=>node===document.activeElement);step++)await page.keyboard.press('Tab');await expect(buttons.nth(index)).toBeFocused();const clipped=await buttons.nth(index).evaluate(node=>{const s=getComputedStyle(node),r=node.getBoundingClientRect(),errors=[];if(s.outlineStyle!=='none')errors.push('outline');for(let p=node.parentElement;p;p=p.parentElement){const ps=getComputedStyle(p),b=p.getBoundingClientRect(),left=b.left+p.clientLeft,top=b.top+p.clientTop;if(/auto|scroll|hidden|clip/.test(ps.overflowX)&&(r.left<left-.5||r.right>left+p.clientWidth+.5))errors.push(p.className);if(/auto|scroll|hidden|clip/.test(ps.overflowY)&&(r.top<top-.5||r.bottom>top+p.clientHeight+.5))errors.push(p.className);}return errors;});expect(clipped).toEqual([]);await info.attach(`long-actions-focus-${index}`,{body:await page.screenshot(),contentType:'image/png'});}
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('row policy responds to its container, keeps order and restores keyboard focus across widths',async({page})=>{
 await page.goto('/react/foundation-contract.html');
 await page.evaluate(()=>window.renderOverflowActions(true));
 const container=page.getByLabel('Action container'), more=page.getByRole('button',{name:'More record actions'});
 const edit=page.getByRole('button',{name:'Edit',exact:true}), menu=page.getByRole('menu');
 await expect(edit).toBeVisible();
 await more.press('ArrowDown');
 await expect(menu.getByRole('menuitem')).toHaveText(['Remove']);
 await page.keyboard.press('Escape');await expect(more).toBeFocused();
 await edit.focus();
 await container.evaluate(n=>n.style.inlineSize='162px');
 await expect(edit).toHaveCount(0);await expect(more).toBeFocused();
 await expect(page.getByRole('button',{name:'View',exact:true})).toBeVisible();
 await more.press('ArrowDown');
 await expect(menu.getByRole('menuitem')).toHaveText(['Edit','Pause','Remove']);
 await expect(menu.getByRole('menuitem',{name:'Remove'})).toHaveAttribute('data-tone','danger');
 await expect(menu.getByRole('menuitem',{name:'Pause'})).toBeDisabled();
 await container.evaluate(n=>n.style.inlineSize='24rem');
 await expect(menu.getByRole('menuitem',{name:'Edit'})).toBeFocused();
 await page.keyboard.press('Enter');
 await expect(menu).toBeHidden();await expect(edit).toBeVisible();
 expect(await page.evaluate(()=>window.foundationEvents)).toEqual(['edit']);
 await page.evaluate(()=>window.renderOverflowActions(false));
 await expect(more).toHaveCount(0);
 await edit.focus();await container.evaluate(n=>n.style.inlineSize='162px');
 await expect(more).toBeFocused();await more.press('ArrowDown');
 await container.evaluate(n=>n.style.inlineSize='24rem');
 await page.keyboard.press('Escape');
 await expect(more).toHaveCount(0);await expect(edit).toBeFocused();
});

test('a collapsed API key action opens its original confirmation and returns to the row without a write',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/api-key-react/?row-actions');
 await page.evaluate(()=>document.documentElement.style.fontSize='200%');
 const more=page.getByRole('button',{name:'更多操作 资料读取',exact:true});
 const reads=()=>page.evaluate(()=>window.apiKeyDemo.getCalls());
 await expect(more).toBeVisible();const before=await reads();
 await more.press('ArrowDown');
 const item=page.getByRole('menuitem',{name:/资料读取/});await expect(item).toBeFocused();await item.press('Enter');
 const dialog=page.getByRole('dialog');await expect(dialog).toBeVisible();await expect(dialog).toContainText('资料读取');
 expect(await reads()).toEqual(before);
 await page.keyboard.press('Escape');await expect(dialog).toBeHidden();await expect(more).toBeFocused();
 const blocked=page.getByRole('button',{name:'更多操作 旧记录',exact:true});await blocked.press('ArrowDown');
 const unavailable=page.getByRole('menuitem',{name:/旧记录/});await expect(unavailable).toBeDisabled();
 await page.keyboard.press('Enter');await expect(dialog).toBeHidden();expect(await reads()).toEqual(before);
});

test('measured overflow keeps the leading auto action, freezes an open menu and returns focus', async ({
  page,
}) => {
  await page.goto('/react/foundation-contract.html');
  await page.evaluate(() => window.renderOverflowActions(true, true));
  const group = page.getByLabel('Action container'),
    more = group.getByRole('button', { name: 'More record actions' });
  const view = group.getByRole('button', { name: 'View' }),
    edit = group.getByRole('button', { name: 'Edit' }),
    pause = group.getByRole('button', { name: 'Pause' });
  const gap = await edit.evaluate((node) => parseFloat(getComputedStyle(node.parentElement).columnGap));
  const width = async (locator) => (await locator.boundingBox()).width;
  const enoughForOne =
    Math.ceil((await width(view)) + (await width(edit)) + (await width(more)) + gap * 2) + 1;
  await group.evaluate((node, w) => (node.style.width = w + 'px'), enoughForOne);
  await expect(edit).toBeVisible();
  await expect(pause).toHaveCount(0);
  const actions = group.locator('.xui-table-actions');
  await actions.evaluate((node) => (node.style.columnGap = '32px'));
  await expect(edit).toHaveCount(0);
  await actions.evaluate((node) => node.style.removeProperty('column-gap'));
  await expect(edit).toBeVisible();
  await more.press('ArrowDown');
  const menu = page.getByRole('menu');
  await expect(menu.getByRole('menuitem')).toHaveText(['Pause', 'Remove']);
  await group.evaluate((node) => (node.style.width = '400px'));
  await expect(menu.getByRole('menuitem')).toHaveCount(2);
  await page.keyboard.press('Escape');
  await expect(more).toBeFocused();
  await expect(pause).toBeVisible();
  await edit.focus();
  await group.evaluate((node) => (node.style.width = '80px'));
  await expect(more).toBeFocused();
  await more.press('ArrowDown');
  await expect(menu.getByRole('menuitem')).toHaveText(['Edit', 'Pause', 'Remove']);
});
