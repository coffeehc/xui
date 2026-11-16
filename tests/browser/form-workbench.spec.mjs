import {test,expect} from '@playwright/test';

async function waitForSteadyOpacity(page,selectors){
  await page.waitForFunction(selectors=>selectors.every(selector=>{
    const element=document.querySelector(selector);
    return !!element&&getComputedStyle(element).opacity==='1'&&!element.hasAttribute('data-starting-style')&&!element.hasAttribute('data-ending-style');
  }),selectors);
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
}

async function queryDaily(page){
  await page.goto('/foundations-v5-react/?forms');
  await expect(page.getByRole('heading',{name:'记录配置工作台'})).toBeVisible();
  await page.getByRole('textbox',{name:'按名称查询'}).fill('日报');
  await page.getByRole('button',{name:'查询记录'}).click();
  await expect(page.getByRole('button',{name:'日报规则',exact:true})).toBeVisible();
}

async function openDailyEditor(page){
  await queryDaily(page);
  await page.getByRole('button',{name:'日报规则',exact:true}).click();
  const detail=page.getByRole('dialog');
  await expect(detail.getByRole('button',{name:'编辑配置'})).toBeVisible();
  await detail.getByRole('button',{name:'编辑配置'}).click();
  const form=detail.getByRole('form',{name:'编辑配置'});
  await expect(form.getByRole('textbox',{name:'记录名称'})).toBeVisible();
  return {detail,form};
}

for(const width of [390,1280]){
  test(`记录配置查询在 ${width}px 只于提交时读取，并保留已应用结果`,async({page})=>{
    await page.setViewportSize({width,height:900});
    await page.goto('/foundations-v5-react/?forms');
    await expect(page.getByRole('heading',{name:'记录配置工作台'})).toBeVisible();
    const reads=page.getByRole('status',{name:'列表读取次数'});
    const query=page.getByRole('textbox',{name:'按名称查询'});
    await expect(reads).toHaveText('0');
    await expect(page.getByText('点击查询开始')).toBeVisible();

    await query.fill('日报');
    await expect(reads).toHaveText('0');
    await page.getByRole('button',{name:'查询记录'}).click();
    await expect(reads).toHaveText('1');
    await expect(page.getByRole('button',{name:'日报规则',exact:true})).toBeVisible();
    await expect(page.getByRole('button',{name:'周报规则',exact:true})).toHaveCount(0);

    const help=page.getByRole('button',{name:'查询说明'});
    await help.click();
    await expect(page.getByText('输入名称的一部分，点击查询后更新结果。')).toBeVisible();
    await page.getByRole('button',{name:'清空名称'}).click();
    await expect(query).toHaveValue('');
    await expect(reads).toHaveText('1');
    await expect(page.getByRole('button',{name:'日报规则',exact:true})).toBeVisible();
    await expect(page.getByRole('button',{name:'周报规则',exact:true})).toHaveCount(0);

    const status=page.getByRole('combobox',{name:'记录状态'});
    await status.click();
    const paused=page.getByRole('option',{name:'暂停',exact:true});
    await expect(paused).toContainText('保留配置，暂不执行');
    await paused.click();
    await expect(status).toContainText('暂停');
    await page.getByRole('button',{name:'查询记录'}).click();
    await expect(reads).toHaveText('2');
    await expect(page.getByRole('button',{name:'周报规则',exact:true})).toBeVisible();
    await expect(page.getByRole('button',{name:'日报规则',exact:true})).toHaveCount(0);
  });
}

test('详情编辑的首次保存失败保留草稿，修正后保存并回焦已更新记录',async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  const {detail,form}=await openDailyEditor(page);
  const name=form.getByRole('textbox',{name:'记录名称'});
  const source=form.getByRole('combobox',{name:'配置来源'});
  await expect(source).toHaveAttribute('aria-readonly','true');
  await name.fill('日报规则 v2');
  await form.getByRole('button',{name:'高级配置'}).click();
  const parameter=form.getByRole('textbox',{name:'环境参数 参数值 1'});
  await expect(detail.getByRole('button',{name:'保存配置'})).toBeEnabled();
  await waitForSteadyOpacity(page,['.xui-sheet','.xui-disclosure-body']);
  await page.screenshot({path:test.info().outputPath('1280-editor-advanced.png')});
  await parameter.fill('/daily-v2');
  const json=form.getByRole('textbox',{name:'扩展配置'});
  await json.fill('{"channel":"daily-v2","retry":3}');

  const save=detail.getByRole('button',{name:'保存配置'});
  await save.click();
  await expect(detail.getByText('保存失败，名称需要复核。草稿已保留。')).toBeVisible();
  await expect(name).toHaveValue('日报规则 v2');
  await expect(name).toHaveAttribute('aria-invalid','true');
  await expect(parameter).toHaveValue('/daily-v2');
  await expect(json).toHaveValue('{"channel":"daily-v2","retry":3}');
  await expect(name).toBeFocused();

  await name.fill('日报规则 v3');
  await expect(name).not.toHaveAttribute('aria-invalid','true');
  await expect(detail.getByText('保存失败，名称需要复核。草稿已保留。')).toHaveCount(0);
  await save.click();
  const updated=page.locator('[data-record-open="CFG-01"]');
  await expect(updated).toBeVisible();
  await expect(updated).toHaveText('日报规则 v3');
  await expect(updated).toBeFocused();
  await expect(page.locator('output[aria-label="列表读取次数"]')).toHaveText('1');
});

test('窄屏成员选择器保留历史成员，重试候选查询后继续远程搜索和选择',async({page})=>{
  await page.setViewportSize({width:390,height:850});
  const {detail,form}=await openDailyEditor(page);
  await form.getByRole('button',{name:'高级配置'}).click();
  await expect(detail.getByRole('button',{name:'保存配置'})).toBeEnabled();
  await waitForSteadyOpacity(page,['.xui-sheet','.xui-disclosure-body']);
  await page.screenshot({path:test.info().outputPath('390-editor-advanced.png')});
  const trigger=form.getByRole('combobox',{name:'复核成员'}).first();
  await trigger.scrollIntoViewIfNeeded();
  await trigger.click();
  const panel=page.locator('.xui-positioner.xui-tokenizer-bottom');
  const search=page.getByRole('combobox',{name:'复核成员'}).last();
  const close=page.getByRole('button',{name:'完成选择'});
  await expect(panel).toBeVisible();
  await expect(search).toBeFocused();
  const retry=page.getByRole('button',{name:'重试成员查询'});
  await expect(retry).toBeEnabled();
  await expect(close).toBeEnabled();
  await waitForSteadyOpacity(page,['.xui-sheet','.xui-disclosure-body','[data-xui-component="tokenizer"][data-xui-part="popup"]']);
  await page.screenshot({path:test.info().outputPath('390-reviewer-picker.png')});
  const panelBox=await panel.boundingBox(),inputBox=await search.boundingBox(),closeBox=await close.boundingBox();
  expect(panelBox).not.toBeNull();expect(inputBox).not.toBeNull();expect(closeBox).not.toBeNull();
  expect(panelBox.y+panelBox.height).toBeGreaterThanOrEqual(849);
  expect(inputBox.y).toBeGreaterThanOrEqual(panelBox.y);
  expect(closeBox.y).toBeGreaterThanOrEqual(panelBox.y);
  expect(closeBox.y+closeBox.height).toBeLessThanOrEqual(850);
  expect(inputBox.x).toBeLessThan(closeBox.x);

  await expect(retry).toBeVisible();
  await retry.click();
  await expect(panel.getByRole('option',{name:/林澄/})).toBeVisible();
  await expect(page.getByRole('button',{name:'重试成员查询'})).toHaveCount(0);
  await expect(search).toBeFocused();
  await search.fill('lin');
  await expect(panel.getByRole('option',{name:/林澄/})).toBeVisible();
  await expect(panel.getByRole('option',{name:/孙杉/})).toHaveCount(0);
  await search.fill('sun');
  await panel.getByRole('option',{name:/孙杉/}).click();
  await search.fill('chen');
  await panel.getByRole('option',{name:/陈可/}).click();
  await close.click();
  await expect(trigger).toBeFocused();

  for(const label of ['林澄','原成员（former）','孙杉','陈可'])
    await expect(form.getByRole('button',{name:`移除 ${label}`})).toBeVisible();
});

test('锁定高级配置时只读且仍进入FormData，关闭后非法JSON会自动展开并定位',async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  const {detail,form}=await openDailyEditor(page);
  const disclosure=form.getByRole('button',{name:'高级配置'});
  await disclosure.click();
  const parameter=form.getByRole('textbox',{name:'环境参数 参数值 1'});
  await parameter.fill('/daily-template');
  const json=form.getByRole('textbox',{name:'扩展配置'});
  await json.fill('{"channel":"daily","custom":{"limit":5}}');
  await form.getByRole('button',{name:'整理配置'}).click();
  const formatted=await json.inputValue();
  expect(formatted).toContain('\n    "channel": "daily"');
  expect(formatted).toContain('\n        "limit": 5');

  const inherit=form.getByRole('checkbox',{name:'锁定高级配置'});
  await inherit.check();
  await expect(parameter).toHaveJSProperty('readOnly',true);
  await expect(json).toHaveJSProperty('readOnly',true);
  await expect(form.getByRole('button',{name:'整理配置'})).toBeDisabled();
  const payload=await form.evaluate(node=>{
    const data=new FormData(node);
    return {source:data.get('source'),parameters:data.get('parameters'),configuration:data.get('configuration')};
  });
  expect(payload.source).toBe('template');
  expect(JSON.parse(payload.parameters)).toEqual([{id:'path',key:'PATH',value:'/daily-template'}]);
  expect(payload.configuration).toBe(formatted);

  await inherit.uncheck();
  await json.fill('{"invalid": }');
  await disclosure.click();
  await expect(disclosure).toHaveAttribute('aria-expanded','false');
  await detail.getByRole('button',{name:'保存配置'}).click();
  await expect(disclosure).toHaveAttribute('aria-expanded','true');
  await expect(json).toBeVisible();
  await expect(json).toHaveAttribute('aria-invalid','true');
  await expect(json).toBeFocused();
  await expect(page.locator('output[aria-label="最近保存载荷"]')).toHaveText('');
  await expect(page.locator('[data-record-open="CFG-01"]')).toBeAttached();
});

test('取消编辑返回原行，查询草稿与应用结果保留且取消值未污染原记录',async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  const {detail,form}=await openDailyEditor(page);
  const name=form.getByRole('textbox',{name:'记录名称'});
  await name.fill('日报规则 未保存修改');
  await form.getByRole('button',{name:'高级配置'}).click();
  await form.getByRole('textbox',{name:'扩展配置'}).fill('{"channel":"cancelled","retry":99}');
  await detail.getByRole('button',{name:'取消编辑'}).click();
  const original=page.getByRole('button',{name:'日报规则',exact:true});
  await expect(original).toBeFocused();
  await expect(page.getByRole('textbox',{name:'按名称查询'})).toHaveValue('日报');
  await expect(page.getByRole('status',{name:'列表读取次数'})).toHaveText('1');
  await expect(original).toBeVisible();
  await expect(page.getByRole('button',{name:'周报规则',exact:true})).toHaveCount(0);

  await original.click();
  await expect(detail).toContainText('日报规则');
  await detail.getByRole('button',{name:'编辑配置'}).click();
  const reopened=detail.getByRole('form',{name:'编辑配置'});
  await expect(reopened.getByRole('textbox',{name:'记录名称'})).toHaveValue('日报规则');
  await reopened.getByRole('button',{name:'高级配置'}).click();
  await expect(reopened.getByRole('textbox',{name:'扩展配置'})).toHaveValue('{"channel":"daily","retry":2}');
});
