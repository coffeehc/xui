import {test,expect} from '@playwright/test';

async function queryAll(page,width=1280){
  await page.setViewportSize({width,height:900});
  await page.goto('/foundations-v5-react/?forms');
  await expect(page.getByRole('heading',{name:'记录配置工作台'})).toBeVisible();
  const reads=page.locator('output[aria-label="列表读取次数"]');
  await expect(reads).toHaveText('0');
  await page.getByRole('button',{name:'查询记录'}).click();
  await expect(reads).toHaveText('1');
  const table=page.getByRole('table',{name:'配置记录'});
  await expect(table.getByRole('button',{name:'日报规则',exact:true})).toBeVisible();
  await expect(table.getByRole('button',{name:'周报规则',exact:true})).toBeVisible();
  return {reads,table};
}

const tableBody=page=>page.locator('.xui-data-table[aria-label="配置记录"] .xui-data-table-body');
const tableRow=(table,id)=>table.locator('tbody tr').filter({hasText:id});

for(const width of [390,1280])test(`配置记录表格和列表在 ${width}px 跨页保留选择并跳过归档项`,async({page},info)=>{
  const {reads,table}=await queryAll(page,width);
  const selectPage=table.getByRole('checkbox',{name:'选择当前页',exact:true});
  await selectPage.check();
  await expect(page.getByText('已选 2 条',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'下一页',exact:true}).click();
  await expect(table.getByRole('button',{name:'月报规则',exact:true})).toBeVisible();
  await expect(table.getByRole('button',{name:'归档规则',exact:true})).toBeVisible();
  await expect(page.getByText('已选 2 条',{exact:true})).toBeVisible();
  await expect(table.getByRole('checkbox',{name:'选择 CFG-04',exact:true})).toBeDisabled();
  await table.getByRole('checkbox',{name:'选择 CFG-03',exact:true}).check();
  await expect(page.getByText('已选 3 条',{exact:true})).toBeVisible();

  await page.getByRole('button',{name:'切换为列表',exact:true}).click();
  const list=page.getByRole('list',{name:'配置记录列表',exact:true});
  await expect(list.getByRole('checkbox',{name:'选择 CFG-03',exact:true})).toBeChecked();
  await expect(list.getByRole('checkbox',{name:'选择 CFG-04',exact:true})).toBeDisabled();
  await expect(page.getByText('已选 3 条',{exact:true})).toBeVisible();
  await page.getByRole('group',{name:'列表分页'}).getByRole('button',{name:'上一页',exact:true}).click();
  await expect(list.getByRole('checkbox',{name:'选择 CFG-01',exact:true})).toBeChecked();
  await expect(list.getByRole('checkbox',{name:'选择 CFG-02',exact:true})).toBeChecked();
  await expect(reads).toHaveText('1');
  await page.screenshot({path:info.outputPath(`record-collection-${width}-selection.png`)});
});

test('列设置受控勾选和单选不重读记录，排序三态与窄屏表头滚动保留焦点',async({page})=>{
  const {reads,table}=await queryAll(page,390);
  const trigger=page.getByRole('button',{name:'列设置',exact:true});
  await trigger.click();
  const menu=page.getByRole('menu');
  const idColumn=menu.getByRole('menuitemcheckbox',{name:'显示编号',exact:true});
  await expect(idColumn).toHaveAttribute('aria-checked','true');
  await idColumn.click();
  await expect(idColumn).toHaveAttribute('aria-checked','false');
  await expect(table.getByRole('columnheader',{name:'编号',exact:true})).toHaveCount(0);
  await idColumn.click();
  await expect(idColumn).toHaveAttribute('aria-checked','true');
  await expect(table.getByRole('columnheader',{name:'编号',exact:true})).toBeVisible();
  const statusFirst=menu.getByRole('menuitemradio',{name:'状态列在前',exact:true});
  await statusFirst.click();
  await expect(statusFirst).toHaveAttribute('aria-checked','true');
  const headers=table.getByRole('columnheader');
  await expect(headers.nth(1)).toHaveAttribute('aria-label','状态');
  await expect(headers.nth(2)).toHaveAttribute('aria-label','记录');
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();

  const nameHeader=table.getByRole('columnheader',{name:'记录',exact:true});
  const nameSort=table.getByRole('button',{name:'记录',exact:true});
  await expect(nameHeader).toHaveAttribute('aria-sort','none');
  await nameSort.focus();
  await expect(nameSort).toBeFocused();
  await nameSort.click();
  await expect(nameHeader).toHaveAttribute('aria-sort','ascending');
  await nameSort.click();
  await expect(nameHeader).toHaveAttribute('aria-sort','descending');
  await nameSort.click();
  await expect(nameHeader).toHaveAttribute('aria-sort','none');
  await expect(reads).toHaveText('1');

  const body=tableBody(page),numberSort=table.getByRole('button',{name:'编号',exact:true});
  await body.evaluate(node=>{node.scrollLeft=node.scrollWidth;});
  await numberSort.focus();
  await expect(numberSort).toBeFocused();
  const geometry=await numberSort.evaluate(node=>{
    const body=node.closest('.xui-data-table').querySelector('.xui-data-table-body'),target=node.getBoundingClientRect(),port=body.getBoundingClientRect();
    return {scrollLeft:body.scrollLeft,left:target.left,right:target.right,portLeft:port.left+body.clientLeft,portRight:port.left+body.clientLeft+body.clientWidth};
  });
  expect(geometry.scrollLeft).toBeGreaterThan(0);
  expect(geometry.left).toBeGreaterThanOrEqual(geometry.portLeft-1);
  expect(geometry.right).toBeLessThanOrEqual(geometry.portRight+1);
  await expect(reads).toHaveText('1');
});

test('刷新首次失败保留当前行和选择，只有显式重试后才恢复',async({page})=>{
  const {reads,table}=await queryAll(page);
  const selected=table.getByRole('checkbox',{name:'选择 CFG-01',exact:true});
  await selected.check();
  const refresh=page.getByRole('button',{name:'刷新记录',exact:true});
  await refresh.click();
  const failure=page.getByRole('alert').filter({hasText:'刷新失败，原记录已保留'});
  await expect(failure).toBeVisible();
  await expect(table.getByRole('button',{name:'日报规则',exact:true})).toBeVisible();
  await expect(table.getByRole('button',{name:'周报规则',exact:true})).toBeVisible();
  await expect(selected).toBeChecked();
  await expect(page.getByText('已选 1 条',{exact:true})).toBeVisible();
  await expect(reads).toHaveText('2');
  await expect(refresh).toBeEnabled();
  await failure.getByRole('button',{name:'重试刷新',exact:true}).click();
  await expect(failure).toHaveCount(0);
  await expect(table.getByRole('button',{name:'日报规则',exact:true})).toBeVisible();
  await expect(selected).toBeChecked();
  await expect(page.getByText('已选 1 条',{exact:true})).toBeVisible();
  await expect(reads).toHaveText('3');
});

test('刷新失败后提交新查询会隐藏旧范围错误并保留显式选择',async({page})=>{
  const {reads,table}=await queryAll(page);
  const selected=table.getByRole('checkbox',{name:'选择 CFG-01',exact:true});
  await selected.check();
  await page.getByRole('button',{name:'刷新记录',exact:true}).click();
  const oldFailure=page.getByRole('alert').filter({hasText:'刷新失败，原记录已保留'});
  await expect(oldFailure).toBeVisible();
  await expect(reads).toHaveText('2');
  await expect(selected).toBeChecked();

  await page.getByRole('textbox',{name:'按名称查询'}).fill('日报');
  await page.getByRole('button',{name:'查询记录',exact:true}).click();
  await expect(reads).toHaveText('3');
  await expect(table.getByRole('button',{name:'日报规则',exact:true})).toBeVisible();
  for(const name of ['周报规则','月报规则','归档规则'])
    await expect(table.getByRole('button',{name,exact:true})).toHaveCount(0);
  await expect(oldFailure).toHaveCount(0);
  await expect(page.getByRole('button',{name:'重试刷新',exact:true})).toHaveCount(0);
  await expect(selected).toBeChecked();
  await expect(page.getByText('已选 1 条',{exact:true})).toBeVisible();
});

test('当前页批量暂停只移除成功选择，失败项保留并可单独重试',async({page})=>{
  const {reads,table}=await queryAll(page);
  await table.getByRole('checkbox',{name:'选择当前页',exact:true}).check();
  await expect(page.getByText('已选 2 条',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'暂停所选记录',exact:true}).click();
  const partial=page.getByRole('alert').filter({hasText:'部分失败：CFG-02，其他记录已更新'});
  await expect(partial).toBeVisible();
  await expect(tableRow(table,'CFG-01')).toContainText('暂停');
  await expect(table.getByRole('checkbox',{name:'选择 CFG-01',exact:true})).not.toBeChecked();
  await expect(table.getByRole('checkbox',{name:'选择 CFG-02',exact:true})).toBeChecked();
  await expect(page.getByText('已选 1 条',{exact:true})).toBeVisible();

  await partial.getByRole('button',{name:'重试失败记录',exact:true}).click();
  await expect(partial).toHaveCount(0);
  await expect(tableRow(table,'CFG-01')).toContainText('暂停');
  await expect(tableRow(table,'CFG-02')).toContainText('暂停');
  await expect(table.getByRole('checkbox',{name:'选择 CFG-01',exact:true})).not.toBeChecked();
  await expect(table.getByRole('checkbox',{name:'选择 CFG-02',exact:true})).not.toBeChecked();
  await expect(page.getByText('已选 0 条',{exact:true})).toHaveCount(0);
  await expect(reads).toHaveText('1');
});

test('行更多菜单打开详情并回焦，删除确认只清掉该记录选择并回到刷新入口',async({page})=>{
  const {table}=await queryAll(page,390);
  const body=tableBody(page);
  await table.getByRole('checkbox',{name:'选择 CFG-01',exact:true}).check();
  await table.getByRole('checkbox',{name:'选择 CFG-02',exact:true}).check();
  await body.evaluate(node=>{node.scrollLeft=node.scrollWidth;});
  const more=table.getByRole('button',{name:'更多操作 CFG-01',exact:true});
  await expect(more).toBeVisible();
  await more.press('ArrowDown');
  const menu=page.getByRole('menu');
  const view=menu.getByRole('menuitem',{name:'查看详情',exact:true});
  await expect(view).toBeFocused();
  await view.press('Enter');
  const detail=page.getByRole('dialog',{name:'日报规则',exact:true});
  await expect(detail).toBeVisible();
  await detail.getByRole('button',{name:'关闭详情',exact:true}).click();
  await expect(detail).toBeHidden();
  await expect(more).toBeFocused();

  await more.press('ArrowDown');
  await page.getByRole('menuitem',{name:'删除记录',exact:true}).click();
  const confirmation=page.getByRole('alertdialog',{name:'删除记录 CFG-01',exact:true});
  await expect(confirmation).toBeVisible();
  await expect(confirmation).toContainText('确认移除这条演示记录及其选择状态。');
  await confirmation.getByRole('button',{name:'确认删除',exact:true}).click();
  await expect(confirmation).toBeHidden();
  await expect(table.getByRole('button',{name:'日报规则',exact:true})).toHaveCount(0);
  await expect(table.getByRole('button',{name:'周报规则',exact:true})).toBeVisible();
  await expect(table.getByRole('checkbox',{name:'选择 CFG-02',exact:true})).toBeChecked();
  await expect(page.getByText('已选 1 条',{exact:true})).toBeVisible();
  const refresh=page.getByRole('button',{name:'刷新记录',exact:true});
  await expect(refresh).toBeFocused();
  await expect(refresh).toBeEnabled();
});

test('归档记录操作被禁用，窄屏编辑长中文后列表保留选中主题状态且不横向溢出',async({page},info)=>{
  await page.emulateMedia({colorScheme:'dark',reducedMotion:'reduce'});
  const {table}=await queryAll(page,390);
  await page.getByRole('button',{name:'下一页',exact:true}).click();
  const body=tableBody(page);
  await body.evaluate(node=>{node.scrollLeft=node.scrollWidth;});
  const archived=table.locator('tbody tr').filter({hasText:'CFG-04'});
  await expect(archived.getByRole('button',{name:'归档规则',exact:true})).toBeDisabled();
  const more=archived.getByRole('button',{name:'更多操作 CFG-04',exact:true});
  await more.press('ArrowDown');
  const menu=page.getByRole('menu');
  await expect(menu.getByRole('menuitem',{name:'查看详情',exact:true})).toBeDisabled();
  await expect(menu.getByRole('menuitem',{name:'删除记录',exact:true})).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(more).toBeFocused();

  await page.getByRole('button',{name:'切换为列表',exact:true}).click();
  const list=page.getByRole('list',{name:'配置记录列表',exact:true});
  const archivedItem=list.getByRole('listitem').filter({hasText:'CFG-04'});
  await expect(archivedItem).toHaveAttribute('aria-disabled','true');
  await expect(archivedItem.getByRole('button',{name:'归档规则',exact:true})).toBeDisabled();
  await expect(archivedItem).toContainText('CFG-04');
  await list.getByRole('checkbox',{name:'选择 CFG-03',exact:true}).check();
  const selectedItem=list.getByRole('listitem').filter({hasText:'CFG-03'});
  await expect(selectedItem).toHaveAttribute('data-selected','true');
  const themeState=await selectedItem.evaluate(node=>{
    const probe=document.createElement('span');probe.style.borderRadius='var(--radius-md)';node.append(probe);
    const state={radius:getComputedStyle(node).borderRadius,token:getComputedStyle(probe).borderRadius};probe.remove();return state;
  });
  expect(themeState.radius).toBe(themeState.token);

  await list.getByRole('button',{name:'月报规则',exact:true}).click();
  const detail=page.getByRole('dialog');
  await expect(detail).toContainText('月报规则');
  await detail.getByRole('button',{name:'编辑配置',exact:true}).click();
  const form=detail.getByRole('form',{name:'编辑配置'}),name=form.getByRole('textbox',{name:'记录名称'});
  const longName='月报规则长期配置说明测试记录用于确认窄屏列表中的中文名称可以自然换行并完整查看';
  await name.fill(longName);
  const save=detail.getByRole('button',{name:'保存配置',exact:true});
  await save.click();
  await expect(detail.getByText('保存失败，名称需要复核。草稿已保留。')).toBeVisible();
  await expect(name).toHaveValue(longName);
  await save.click();
  const longTitle=list.getByRole('button',{name:longName,exact:true});
  await expect(longTitle).toBeVisible();
  const updatedItem=list.getByRole('listitem').filter({hasText:'CFG-03'});
  await expect(updatedItem).toHaveAttribute('data-selected','true');
  await expect(page.getByText('已选 1 条',{exact:true})).toBeVisible();
  const bounds=await list.evaluate(node=>{const rect=node.getBoundingClientRect();return {left:rect.left,right:rect.right,width:node.clientWidth,scrollWidth:node.scrollWidth,viewport:innerWidth};});
  expect(bounds.scrollWidth).toBeLessThanOrEqual(bounds.width+1);
  expect(bounds.left).toBeGreaterThanOrEqual(0);
  expect(bounds.right).toBeLessThanOrEqual(bounds.viewport+1);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.screenshot({path:info.outputPath('record-collection-mobile-dark-list.png')});
});
