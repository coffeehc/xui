import {test as base,expect,chromium} from '@playwright/test';
import {chromiumLaunchOptions} from './chromium-launch-options.mjs';
import {captureZoomViewport} from './zoom-capture.mjs';
const test=base.extend({page:async({page},use,info)=>{const errors=[];page.on('pageerror',error=>errors.push(error.message));await use(page);await info.attach('page-errors.json',{body:JSON.stringify(errors),contentType:'application/json'});expect(errors).toEqual([]);}});
const settle=page=>page.evaluate(async()=>{await document.fonts.ready;await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));});
const field=page=>page.getByRole('textbox',{name:/Agent 唯一标识|Agent ID/});
const results=page=>page.getByRole('table',{name:'消息查询结果',exact:true});
async function setup(page,mode='light',long=false){
  await page.emulateMedia({colorScheme:mode==='light'?'light':'dark',reducedMotion:'reduce'});
  await page.addInitScript(mode=>sessionStorage.setItem('ui.theme.mode',mode),mode);
  await page.goto(`/query-page-react/${long?'?long':''}`);await expect(page.getByRole('form',{name:'消息查询条件'})).toBeVisible();await settle(page);
  await expect(page.locator('html')).toHaveAttribute('data-theme-effective',mode==='system'?'dark':mode);
}
async function noOverflow(page){
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  const clipped=await page.locator('.xui-query-form input,.xui-query-form button').evaluateAll(nodes=>nodes.filter(node=>node.getClientRects().length&&node.getAttribute('aria-hidden')!=='true').filter(node=>{const r=node.getBoundingClientRect();return r.left<0||r.right>innerWidth+1;}).map(node=>node.outerHTML));expect(clipped).toEqual([]);
}
async function focusReachable(locator){
  await locator.focus();await locator.evaluate(node=>node.scrollIntoView({block:'center',inline:'nearest'}));
  const boundary=await locator.evaluate(node=>{const target=node.closest('.xui-input-group')??node,r=target.getBoundingClientRect(),s=getComputedStyle(target),clipped=[];for(let parent=target.parentElement;parent;parent=parent.parentElement){const style=getComputedStyle(parent),bounds=parent.getBoundingClientRect(),left=bounds.left+parent.clientLeft,top=bounds.top+parent.clientTop,right=left+parent.clientWidth,bottom=top+parent.clientHeight;if(/hidden|clip|auto|scroll/.test(style.overflowX)&&(r.left<left-1||r.right>right+1))clipped.push(parent.className);if(/hidden|clip|auto|scroll/.test(style.overflowY)&&(r.top<top-1||r.bottom>bottom+1))clipped.push(parent.className);}return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:innerWidth,height:innerHeight,outline:s.outlineStyle,clipped};});
  expect(boundary.outline).toBe('none');expect(boundary.clipped).toEqual([]);expect(boundary.left).toBeGreaterThanOrEqual(0);expect(boundary.right).toBeLessThanOrEqual(boundary.width+1);expect(boundary.top).toBeGreaterThanOrEqual(0);expect(boundary.bottom).toBeLessThanOrEqual(boundary.height+1);
}
async function query(page,agent='demo-agent'){await field(page).fill(agent);await page.getByRole('button',{name:'查询消息',exact:true}).click();await expect(results(page).getByRole('row')).toHaveCount(6);}

test('manual query and row detail: one submitted read, Escape restores the opening button', async ({page}) => {
  await page.setViewportSize({width:1280,height:480});
  await setup(page);
  const requests = () => page.evaluate(() => window.queryDemo.requestCount());
  const agent = field(page);
  await agent.fill('first-agent');
  expect(await requests()).toBe(0);
  await page.getByRole('button', {name: '查询消息', exact: true}).click();
  const row = results(page).getByRole('row').filter({has: page.getByText('MSG-002', {exact: true})});
  await expect(row).toContainText('first-agent');
  expect(await requests()).toBe(1);

  await agent.fill('unsubmitted-agent');
  const trigger = row.getByRole('button', {name: '新消息等待处理', exact: true});
  await trigger.focus();
  await trigger.evaluate(node=>node.scrollIntoView({block:'center',inline:'nearest'}));
  const scroll = () => results(page).evaluate(table=>{const body=table.closest('.xui-data-table-body');return [body.scrollLeft,body.scrollTop,window.scrollY];});
  const position = await scroll();
  expect(position.some(offset=>offset>0)).toBe(true);
  await trigger.press('Enter');
  const sheet = page.getByRole('dialog', {name: '消息详情'});
  await expect(sheet).toBeVisible();
  await expect(sheet).toContainText('MSG-002');
  await expect(sheet).toContainText('first-agent');
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await expect(trigger).toBeFocused();
  expect(await scroll()).toEqual(position);
  await expect(agent).toHaveValue('unsubmitted-agent');
  expect(await requests()).toBe(1);
});

for(const mode of ['light','dark','system']){
  test(`Query results ${mode}: idle/empty/error stay in the visible wide-table scrollport`,async({page},info)=>{
    await page.setViewportSize({width:390,height:900});await setup(page,mode);
    const body=page.locator('.xui-data-table-body');
    const visible=async locator=>{
      await locator.scrollIntoViewIfNeeded();
      for(const direction of ['ltr','rtl'])for(const percent of [100,200]){
        await page.evaluate(({direction,percent})=>{document.documentElement.dir=direction;document.documentElement.style.fontSize=percent+'%';},{direction,percent});await settle(page);
        for(const end of [false,true]){
          await body.evaluate((node,{end,direction})=>{node.scrollLeft=end?node.scrollWidth*(direction==='rtl'?-1:1):0;},{end,direction});await settle(page);
          const bounds=await locator.evaluate(node=>{const r=node.getBoundingClientRect(),b=node.closest('.xui-data-table-body').getBoundingClientRect();return {left:r.left,right:r.right,bodyLeft:b.left,bodyRight:b.right,center:r.left+r.width/2,bodyCenter:b.left+b.width/2};});
          expect(bounds.left).toBeGreaterThanOrEqual(bounds.bodyLeft);expect(bounds.right).toBeLessThanOrEqual(bounds.bodyRight);expect(bounds.center).toBeCloseTo(bounds.bodyCenter,0);
        }
      }
    };
    await visible(page.getByText('输入 Agent ID 开始查询',{exact:true}));
    await page.evaluate(()=>{document.documentElement.dir='ltr';document.documentElement.style.fontSize='100%';window.queryDemo.fixture({next:'empty'});});await queryEmpty(page,'empty');await visible(page.locator('.xui-empty-state'));
    await page.evaluate(()=>{document.documentElement.dir='ltr';document.documentElement.style.fontSize='100%';window.queryDemo.fixture({next:'error'});});await queryEmpty(page,'failed');await expect(page.getByRole('alert')).toBeVisible();await visible(page.getByRole('alert'));
    await page.keyboard.press('Tab');await focusReachable(page.getByRole('button',{name:'重试查询',exact:true}));await page.getByRole('button',{name:'重试查询',exact:true}).click();await expect(results(page).getByRole('row')).toHaveCount(6);
    await info.attach(`query-${mode}-scrollport.png`,{body:await page.screenshot({fullPage:true}),contentType:'image/png'});
  });
  test(`QueryForm ${mode}: width roles, control bottoms and single surfaces`,async({page},info)=>{
    await page.setViewportSize({width:1600,height:1000});await setup(page,mode,true);
    const geometry=await page.locator('.xui-query-form').evaluate(form=>{
      const r=node=>{const b=node.getBoundingClientRect();return {width:b.width,bottom:b.bottom,top:b.top};};
      return {input:r(form.querySelector('input')),select:r(form.querySelector('button[role=combobox]')),buttons:[...form.querySelectorAll('.xui-query-controls>button')].map(r),surfaces:form.querySelectorAll('.xui-surface').length,font:getComputedStyle(form.querySelector('input')).fontSize};
    });
    expect(geometry.input.width).toBeLessThanOrEqual(480);expect(geometry.input.width).toBeGreaterThan(320);expect(geometry.select.width).toBeCloseTo(192,0);expect(geometry.surfaces).toBe(0);expect(geometry.font).toBe('14px');
    for(const button of geometry.buttons)expect(button.bottom).toBeCloseTo(geometry.input.bottom,0);expect(geometry.select.bottom).toBeCloseTo(geometry.input.bottom,0);
    // A real validation error and long label/help must not move actions below controls.
    await page.getByRole('button',{name:'查询消息',exact:true}).click();await expect(field(page)).toHaveAttribute('aria-invalid','true');
    const bottoms=await page.locator('.xui-query-form').evaluate(form=>[form.querySelector('input'),form.querySelector('button[role=combobox]'),...form.querySelectorAll('.xui-query-controls>button')].map(node=>node.getBoundingClientRect().bottom));expect(Math.max(...bottoms)-Math.min(...bottoms)).toBeLessThan(1);
    await expect(page.getByText('输入 Agent ID 开始查询',{exact:true})).toBeVisible();await expect(page.locator('.xui-data-table-count')).toBeHidden();
    const centered=await page.locator('.xui-empty-state').evaluate(node=>getComputedStyle(node).textAlign);expect(centered).toBe('center');
    await info.attach(`query-${mode}-desktop.png`,{body:await page.screenshot({fullPage:true}),contentType:'image/png'});
    if(mode==='system'){await page.emulateMedia({colorScheme:'light'});await expect(page.locator('html')).toHaveAttribute('data-theme-effective','light');}
  });
  test(`QueryForm ${mode}: narrow, long Chinese, 200% text, advanced draft and keyboard`,async({page},info)=>{
    await setup(page,mode,true);const toggle=page.getByRole('button',{name:'按日期筛选',exact:true});
    await toggle.focus();await page.keyboard.press('Enter');const start=page.getByRole('textbox',{name:'开始日期时间',exact:true});await expect(start).toBeVisible();await start.fill('2026-10-18T09:00');await start.press('Tab');
    await toggle.focus();await page.keyboard.press('Space');await expect(start).toBeHidden();await expect(page.locator('.xui-search-toolbar-advanced')).toHaveAttribute('inert','');await toggle.press('Enter');await expect(start).toHaveValue('2026-10-18T09:00');
    await field(page).fill('长中文研发团队');
    for(const width of [768,390,320])for(const percent of [100,200]){
      await page.setViewportSize({width,height:900});await page.evaluate(percent=>document.documentElement.style.fontSize=percent+'%',percent);await settle(page);await noOverflow(page);await page.keyboard.press('Tab');
      for(const locator of [field(page),toggle,page.getByRole('button',{name:'查询消息',exact:true}),start])await focusReachable(locator);
      const fields=await page.locator('.xui-query-field').evaluateAll(nodes=>nodes.map(node=>node.getBoundingClientRect().width));expect(Math.abs(fields[0]-fields[1])).toBeLessThan(1);
      await info.attach(`query-${mode}-${width}-text${percent}.png`,{body:await page.screenshot({fullPage:true}),contentType:'image/png'});
    }
    await page.evaluate(()=>{document.documentElement.style.fontSize='100%';});await page.setViewportSize({width:1280,height:900});await settle(page);
    await start.focus();await page.evaluate(()=>{document.querySelector('.xui-query-controls button[aria-expanded]').click();});await expect(toggle).toBeFocused();await expect(start).toBeHidden();
    await query(page,'长中文研发团队');await expect(page.locator('.xui-query-summary')).toContainText('2026-10-18T09:00');
    await field(page).press('Enter');await expect(results(page).getByRole('row')).toHaveCount(6);
    const detail=results(page).getByRole('button',{name:/研究任务已完成/}).first();await detail.click();await expect(page.getByRole('dialog',{name:'消息详情'})).toBeVisible();await page.keyboard.press('Escape');await expect(detail).toBeFocused();
  });
  test(`Query page ${mode}: idle/loading/ready/empty/error/refresh/scope continuity`,async({page},info)=>{
    await page.setViewportSize({width:1440,height:1000});await setup(page,mode);await expect(page.locator('.xui-data-table-count')).toBeHidden();
    await page.evaluate(()=>window.queryDemo.fixture({delay:250}));await field(page).fill('alpha');
    await field(page).evaluate(node=>{window.queryInput=node;node.focus();node.setSelectionRange(1,3);});
    await field(page).press('Enter');await expect(page.getByText('正在查询消息…',{exact:true})).toBeVisible();await expect(results(page).getByRole('row')).toHaveCount(1);await expect(field(page)).toHaveValue('alpha');
    await expect(results(page).getByRole('row')).toHaveCount(6);await expect(page.locator('.xui-data-table-count')).toHaveText('共 13 条');
    await page.getByRole('button',{name:'下一页',exact:true}).click();await expect(results(page).getByText('MSG-006',{exact:true})).toBeVisible();await expect(page.getByText('2 / 3',{exact:true})).toBeVisible();
    await field(page).fill('unsubmitted-draft');await field(page).evaluate(node=>{node.focus();node.setSelectionRange(1,4);});
    const before=await results(page).evaluate(table=>{window.queryFirstRow=table.querySelector('tbody tr');const r=table.getBoundingClientRect();return {y:r.y,height:r.height};});
    await page.evaluate(()=>{window.queryDemo.fixture({delay:400});void window.queryDemo.refresh();});await expect(page.getByText('MSG-006',{exact:true})).toBeVisible();await expect(field(page)).toBeFocused();
    expect(await field(page).evaluate(node=>node===window.queryInput&&node.selectionStart===1&&node.selectionEnd===4)).toBe(true);
    expect(await results(page).evaluate(table=>table.querySelector('tbody tr')===window.queryFirstRow)).toBe(true);
    const during=await results(page).evaluate(table=>{const r=table.getBoundingClientRect();return {y:r.y,height:r.height};});expect(during).toEqual(before);
    await expect(page.getByRole('button',{name:'刷新当前结果',exact:true})).toBeEnabled();await expect(results(page).getByText('alpha',{exact:true})).toHaveCount(5);await expect(field(page)).toHaveValue('unsubmitted-draft');
    await page.evaluate(()=>{window.queryDemo.fixture({next:'error'});void window.queryDemo.refresh();});await expect(page.getByRole('alert')).toContainText('刷新失败');await expect(results(page).getByText('MSG-006',{exact:true})).toBeVisible();
    await page.getByRole('button',{name:'重试查询',exact:true}).click();await expect(page.getByRole('alert')).toHaveCount(0);
    await page.evaluate(()=>window.queryDemo.fixture({next:'empty'}));await queryEmpty(page,'empty');await expect(page.getByText('没有匹配的消息',{exact:true})).toBeVisible();await expect(page.locator('.xui-data-table-count')).toHaveText('共 0 条');
    await page.evaluate(()=>window.queryDemo.fixture({next:'error'}));await field(page).fill('first-error');await page.getByRole('button',{name:'查询消息',exact:true}).click();await expect(page.getByRole('alert')).toContainText('查询未完成');await expect(page.locator('.xui-data-table-count')).toBeHidden();await expect(field(page)).toHaveValue('first-error');
    await page.evaluate(()=>{window.queryDemo.fixture({delay:350});void window.queryDemo.submit({agent:'old',status:'all',start:'',end:''});});await page.evaluate(()=>{window.queryDemo.fixture({delay:20});void window.queryDemo.submit({agent:'new',status:'all',start:'',end:''});});
    await expect(results(page).getByText('new',{exact:true})).toHaveCount(5);await page.waitForTimeout(400);await expect(results(page).getByText('old',{exact:true})).toHaveCount(0);
    await info.attach(`query-${mode}-results.png`,{body:await page.screenshot({fullPage:true}),contentType:'image/png'});
  });
  test(`QueryForm ${mode}: genuine Chrome 200% browser zoom`,async({},info)=>{
    const context=await chromium.launchPersistentContext('',{...chromiumLaunchOptions,headless:true,chromiumSandbox:true,viewport:null,args:['--window-size=1280,900']});
    try{
      const page=await context.newPage();await page.emulateMedia({colorScheme:mode==='light'?'light':'dark',reducedMotion:'reduce'});await page.addInitScript(mode=>sessionStorage.setItem('ui.theme.mode',mode),mode);await page.goto('http://127.0.0.1:4173/query-page-react/?long');await settle(page);
      const before=await page.evaluate(()=>({dpr:devicePixelRatio,width:innerWidth,font:getComputedStyle(document.documentElement).fontSize}));
      const settings=await context.newPage();await settings.goto('chrome://settings/appearance');await settings.locator('select#zoomLevel').selectOption('2');await settings.close();await page.bringToFront();await expect.poll(()=>page.evaluate(()=>devicePixelRatio)).toBeCloseTo(before.dpr*2,1);await settle(page);
      const after=await page.evaluate(()=>({dpr:devicePixelRatio,width:innerWidth,font:getComputedStyle(document.documentElement).fontSize,cssZoom:getComputedStyle(document.documentElement).zoom,pinch:visualViewport.scale}));expect(after.width).toBeCloseTo(before.width/2,0);expect(after.font).toBe(before.font);expect(after.cssZoom).toBe('1');expect(after.pinch).toBe(1);await noOverflow(page);
      const toggle=page.getByRole('button',{name:'按日期筛选',exact:true});await toggle.focus();await page.keyboard.press('Enter');await expect(page.getByRole('textbox',{name:'开始日期时间',exact:true})).toBeVisible();await focusReachable(page.getByRole('button',{name:'查询消息',exact:true}));await query(page);await page.keyboard.press('Tab');await focusReachable(page.getByRole('button',{name:'刷新当前结果',exact:true}));
      await info.attach('zoom.json',{body:JSON.stringify({before,after}),contentType:'application/json'});await info.attach(`query-${mode}-zoom.png`,{body:await captureZoomViewport(page),contentType:'image/png'});
    }finally{await context.close();}
  });
}
async function queryEmpty(page,agent){await field(page).fill(agent);await page.getByRole('button',{name:'查询消息',exact:true}).click();await expect(page.getByRole('button',{name:'查询消息',exact:true})).toBeEnabled();}

test('record parts keep long identifiers readable in a narrow sheet on a wide page',async({page},info)=>{
  await page.setViewportSize({width:1440,height:960});
  await setup(page,'light',true);
  const identifier='research-'+ '0123456789abcdef'.repeat(12);
  await query(page,identifier);
  const trigger=results(page).getByRole('button',{name:/研究任务已完成/}).first();
  await trigger.press('Enter');
  const sheet=page.getByRole('dialog',{name:'消息详情'});
  // Scope the semantic label and value to the same native dl group.
  const pair=sheet.locator('dl > div').filter({has:page.getByText('Agent ID',{exact:true})});
  const label=pair.getByRole('term'),value=pair.getByRole('definition');
  await expect(value).toHaveText(identifier);
  const wide=await label.boundingBox();
  expect((await value.boundingBox()).x).toBeGreaterThanOrEqual(wide.x+wide.width);
  expect(wide.width).toBeCloseTo(await label.evaluate(node=>{const probe=document.createElement('span');probe.style.cssText='display:block;width:var(--layout-field-min)';node.append(probe);const width=probe.getBoundingClientRect().width;probe.remove();return width;}),0);
  expect(await label.evaluate(node=>getComputedStyle(node).color)).not.toBe(await value.evaluate(node=>getComputedStyle(node).color));
  await info.attach('record-detail-wide.png',{body:await page.screenshot(),contentType:'image/png'});
  const valueNode=await value.elementHandle();
  await sheet.evaluate(node=>{node.style.inlineSize='22rem';});
  await expect.poll(async()=>(await value.boundingBox()).y-(await label.boundingBox()).y).toBeGreaterThan(0);
  await page.setViewportSize({width:360,height:800});
  await page.evaluate(()=>{document.documentElement.style.fontSize='200%';});
  await settle(page);
  expect(await value.evaluate((node,previous)=>node===previous,valueNode)).toBe(true);
  expect(await sheet.evaluate(node=>node.scrollWidth<=node.clientWidth+1)).toBe(true);
  expect(await value.evaluate(node=>node.scrollWidth<=node.clientWidth+1)).toBe(true);
  await info.attach('record-detail-narrow.png',{body:await page.screenshot(),contentType:'image/png'});
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  expect(await page.evaluate(()=>window.queryDemo.requestCount())).toBe(1);
});

for (const width of [1280, 390])
  test('structured filter drafts and the responsive picker at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/query-page-react/?conditions&fit-actions');
    await page.getByRole('textbox', { name: 'Agent ID' }).fill('research');
    const add = page.getByRole('button', { name: '添加条件' });
    await add.click();
    const condition = page.getByRole('group', { name: '消息状态', exact: true }).first();
    await condition.getByRole('combobox', { name: '运算符' }).selectOption('notIn');
    const trigger = page.locator('button[aria-label="消息状态"]');
    if (width === 390) await trigger.click();
    const input = page.locator('input[role="combobox"][aria-label="消息状态"]');
    if (width === 390) await expect(input).toBeFocused();
    await input.fill('已送');
    const opt = page.getByRole('option', { name: '已送达' });
    await expect(opt).toBeVisible();
    await opt.click();
    if (width === 390) {
      const done = page.getByRole('button', { name: '完成', exact: true });
      const bounds = await done.locator('..').locator('..').boundingBox();
      expect(Math.abs(bounds.y + bounds.height - 800)).toBeLessThan(3);
      await done.click();
      await expect(trigger).toBeFocused();
      await trigger.click();
      await input.press('Escape');
      await expect(trigger).toBeFocused();
    } else await input.press('Escape');
    await add.click();
    const from = page.getByLabel('起始值'),
      to = page.getByLabel('结束值');
    await from.fill('2026-10-18T09:15');
    await to.fill('2026-10-18T09:02');
    const submit = page.getByRole('button', { name: '查询消息', exact: true });
    await submit.click();
    await expect(page.getByRole('alert')).toBeVisible();
    expect(await page.evaluate(() => window.queryDemo.requestCount())).toBe(0);
    await to.fill('2026-10-18T09:20');
    await submit.click();
    const rows = page.getByRole('table', { name: '消息查询结果' }).getByRole('row');
    await expect(rows).toHaveCount(2);
    await expect(rows.last()).toContainText('MSG-007');
    await expect(rows.last()).toContainText('待处理');
    await from.fill('2026-10-18T09:00');
    await expect(rows).toHaveCount(2);
    const row = rows.last(),
      inline = row.getByRole('button', { name: '查看详情', exact: true });
    const more = row.getByRole('button', { name: 'MSG-007 更多操作' });
    const inMenu = !(await inline.isVisible());
    if (inMenu) {
      await more.press('ArrowDown');
      await page.getByRole('menuitem', { name: '查看详情' }).press('Enter');
    } else await inline.press('Enter');
    const detail = page.getByRole('dialog', { name: '消息详情' });
    await detail.getByRole('tab', { name: '投递状态' }).click();
    await expect(detail.getByRole('tabpanel', { name: '投递状态' })).toContainText('MSG-007');
    await page.keyboard.press('Escape');
    await expect(inMenu ? more : inline).toBeFocused();
    await expect(from).toHaveValue('2026-10-18T09:00');
    expect(await page.evaluate(() => window.queryDemo.requestCount())).toBe(1);
  });
