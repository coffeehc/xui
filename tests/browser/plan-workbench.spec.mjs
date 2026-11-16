import {test,expect} from '@playwright/test';

async function openPlan(page,width=1280,height=800){
 await page.setViewportSize({width,height});
 await page.goto('/foundations-v5-react/?plan');
 await expect(page.getByRole('heading',{name:'计划配置工作台',exact:true})).toBeVisible();
 return {
  form:page.getByRole('form',{name:'计划条件',exact:true}),
  save:page.getByRole('button',{name:'保存计划',exact:true}),
  rangeTrigger:page.getByRole('button',{name:'选择生效范围',exact:true}),
  tree:page.getByRole('tree',{name:'计划区域',exact:true}),
  uploads:page.getByRole('list',{name:'计划附件',exact:true}),
 };
}

async function capture(page,info,name){
 await page.screenshot({path:info.outputPath(name),fullPage:true});
}

async function formData(form){
 return form.evaluate(node=>Object.fromEntries(new FormData(node).entries()));
}

async function chooseOption(page,label,value){
 const trigger=page.getByRole('combobox',{name:label,exact:true});
 await trigger.click();
 const list=page.getByRole('listbox',{name:label,exact:true});
 await list.getByRole('option',{name:value,exact:true}).click();
 await expect(trigger).toContainText(value);
}

const uploadInput=page=>page.getByRole('region',{name:'计划附件',exact:true}).locator('input[type="file"]');

for(const width of [390,1280])test(`计划日期范围在 ${width}px 校验工作日并提交原生表单数据`,async({page},info)=>{
 const {form,save}=await openPlan(page,width,840);
 const orientation=page.getByRole('combobox',{name:'分栏方向',exact:true});
 const handle=page.getByRole('separator',{name:'调整计划条件与预览',exact:true});
 if(width===390){
  await expect(orientation).toContainText('上下排列');
  await expect(handle).toHaveAttribute('aria-orientation','horizontal');
 }else{
  await expect(orientation).toContainText('左右排列');
  await expect(handle).toHaveAttribute('aria-orientation','vertical');
 }
 await capture(page,info,`plan-workbench-${width}-initial.png`);
 const start=form.locator('input[name="from"]');
 const end=form.locator('input[name="to"]');
 const saved=page.locator('[aria-label="已保存计划"]');
 expect(await formData(form)).toMatchObject({from:'2026-11-16',to:'2026-11-20'});
 await end.fill('2026-11-21');
 await expect(form.getByText('请选择工作日',{exact:true})).toBeVisible();
 expect(await end.evaluate(input=>({valid:input.validity.valid,custom:input.validity.customError}))).toEqual({valid:false,custom:true});
 await save.click();
 await expect(saved).toHaveCount(0);
 await start.fill('2026-11-18');
 await end.fill('2026-11-23');
 await expect(form.getByText('请选择工作日',{exact:true})).toHaveCount(0);
 await save.click();
 await expect(saved).toContainText('"start": "2026-11-18"');
 await expect(saved).toContainText('"end": "2026-11-23"');
 expect(await formData(form)).toMatchObject({from:'2026-11-18',to:'2026-11-23'});
});

test('范围日历周起始与主题切换保留受控日期，富日期可见且 Escape 回焦',async({page},info)=>{
 const {form,rangeTrigger}=await openPlan(page,1280,840);
 const brand=page.getByRole('checkbox',{name:'自定义组件主题',exact:true});
 const sunday=page.getByRole('checkbox',{name:'周日起始',exact:true});
 await brand.uncheck();
 await sunday.check();
 await rangeTrigger.click();
 const popup=page.getByRole('dialog',{name:'选择生效范围',exact:true});
 const calendar=popup.getByRole('grid');
 const selectedStart=calendar.getByRole('gridcell',{name:'2026-11-16',exact:true});
 const selectedEnd=calendar.getByRole('gridcell',{name:'2026-11-20',exact:true});
 await expect(selectedStart).toHaveAttribute('aria-selected','true');
 await expect(selectedEnd).toHaveAttribute('aria-selected','true');
 await expect(selectedStart).toHaveAttribute('data-endpoint','true');
 await expect(selectedEnd).toHaveAttribute('data-endpoint','true');
 const styledDay=calendar.getByRole('gridcell',{name:'2026-11-18',exact:true});
 await expect(styledDay.locator('span[aria-hidden="true"]')).toBeVisible();
 await expect(calendar.getByRole('columnheader').first()).toHaveText('Sun');
 await expect(selectedStart).toHaveAttribute('aria-selected','true');
 await expect(selectedEnd).toHaveAttribute('aria-selected','true');
 await expect(form.locator('input[name="from"]')).toHaveValue('2026-11-16');
 await expect(form.locator('input[name="to"]')).toHaveValue('2026-11-20');
 await expect.poll(()=>popup.evaluate(node=>getComputedStyle(node).opacity==='1'&&node.getAnimations().every(animation=>animation.playState!=='running'))).toBe(true);
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 await capture(page,info,'plan-calendar-popup-1280.png');
 await page.keyboard.press('Escape');
 await expect(popup).toBeHidden();
 await expect(rangeTrigger).toBeFocused();
 await brand.check();
 await rangeTrigger.click();
 const themedPopup=page.getByRole('dialog',{name:'选择生效范围',exact:true});
 const themedCalendar=themedPopup.getByRole('grid');
 const themedStart=themedCalendar.getByRole('gridcell',{name:'2026-11-16',exact:true});
 const themedEnd=themedCalendar.getByRole('gridcell',{name:'2026-11-20',exact:true});
 await expect(themedCalendar.getByRole('columnheader').first()).toHaveText('Sun');
 await expect(themedStart).toHaveAttribute('aria-selected','true');
 await expect(themedEnd).toHaveAttribute('aria-selected','true');
 await expect(themedStart).toHaveCSS('text-decoration-line','underline');
 await expect(form.locator('input[name="from"]')).toHaveValue('2026-11-16');
 await expect(form.locator('input[name="to"]')).toHaveValue('2026-11-20');
 await page.keyboard.press('Escape');
 await expect(themedPopup).toBeHidden();
 await expect(rangeTrigger).toBeFocused();
});

test('分栏方向与步长保留比例，键盘边界锁定后跳过分隔条',async({page})=>{
 await openPlan(page,1280,840);
 const handle=page.getByRole('separator',{name:'调整计划条件与预览',exact:true});
 const orientation='分栏方向';
 const step='调整步长';
 const locked=page.getByRole('checkbox',{name:'锁定分隔条',exact:true});
 const readonly=page.getByRole('checkbox',{name:'日期与附件只读',exact:true});
 await handle.focus();
 await page.keyboard.press('ArrowRight');
 await expect(handle).toHaveAttribute('aria-valuenow','55');
 await page.keyboard.press('Shift+ArrowRight');
 await expect(handle).toHaveAttribute('aria-valuenow','75');
 await page.keyboard.press('Home');
 await expect(handle).toHaveAttribute('aria-valuenow','25');
 await page.keyboard.press('End');
 await expect(handle).toHaveAttribute('aria-valuenow','75');
 await chooseOption(page,orientation,'上下排列');
 await expect(handle).toHaveAttribute('aria-orientation','horizontal');
 await expect(handle).toHaveAttribute('aria-valuenow','75');
 await handle.focus();
 await page.keyboard.press('Home');
 await page.keyboard.press('ArrowDown');
 await expect(handle).toHaveAttribute('aria-valuenow','30');
 await chooseOption(page,step,'1%');
 await handle.focus();
 await page.keyboard.press('ArrowDown');
 await expect(handle).toHaveAttribute('aria-valuenow','31');
 await chooseOption(page,orientation,'左右排列');
 await expect(handle).toHaveAttribute('aria-orientation','vertical');
 await expect(handle).toHaveAttribute('aria-valuenow','31');
 await handle.focus();
 await page.keyboard.press('ArrowRight');
 await expect(handle).toHaveAttribute('aria-valuenow','32');
 await locked.focus();
 await page.keyboard.press('Space');
 await expect(handle).toHaveAttribute('aria-disabled','true');
 await expect(handle).toHaveAttribute('tabindex','-1');
 await page.keyboard.press('Tab');
 await expect(readonly).toBeFocused();
});

test('区域树选择与展开状态在组件主题切换后保留并支持键盘',async({page})=>{
 const {tree}=await openPlan(page,1280,840);
 const branch=tree.getByRole('treeitem',{name:'业务区域',exact:true});
 const north=tree.getByRole('treeitem',{name:'华北区',exact:true});
 await expect(branch).toHaveAttribute('aria-expanded','true');
 await north.click();
 await expect(north).toHaveAttribute('aria-selected','true');
 await page.getByRole('checkbox',{name:'自定义组件主题',exact:true}).uncheck();
 await expect(branch).toHaveAttribute('aria-expanded','true');
 await expect(north).toHaveAttribute('aria-selected','true');
 await tree.focus();
 await page.keyboard.press('ArrowUp');
 await page.keyboard.press('Enter');
 await expect(tree.getByRole('treeitem',{name:'华东区',exact:true})).toHaveAttribute('aria-selected','true');
 await expect(page.getByRole('definition').filter({hasText:'华东区'})).toHaveText('华东区');
});

test('选择附件不发请求，显式上传后才显示确认并允许保存',async({page})=>{
 const {form,save,uploads}=await openPlan(page);
 const fileInput=uploadInput(page);
 const writes=[];
 page.on('request',request=>{if(request.url().includes('/example/attachments'))writes.push(request.url());});
 await fileInput.setInputFiles({name:'季度计划.txt',mimeType:'text/plain',buffer:Buffer.from('计划草稿')});
 const row=uploads.getByRole('listitem').filter({hasText:'季度计划.txt'});
 await expect(row).toContainText('待上传');
 await expect(page.getByRole('button',{name:'上传',exact:true})).toBeEnabled();
 await expect(save).toBeDisabled();
 await expect(page.getByRole('status').filter({hasText:'待上传'})).toBeVisible();
 await expect(page.getByRole('status',{name:'附件请求次数'})).toHaveText('0');
 expect(writes).toEqual([]);
 await page.getByRole('button',{name:'上传',exact:true}).click();
 await expect(row).toContainText('已上传');
 await expect(row).toContainText('已确认 季度计划.txt');
 await expect(page.getByRole('status',{name:'附件请求次数'})).toHaveText('1');
 await expect(save).toBeEnabled();
 await save.click();
 await expect(page.locator('[aria-label="已保存计划"]')).toContainText('季度计划.txt');
 expect(await formData(form)).toMatchObject({from:'2026-11-16',to:'2026-11-20'});
 expect(writes).toEqual([]);
});

test('无效 PNG 有所属反馈，移除后恢复保存且不触发上传',async({page})=>{
 const {save,uploads}=await openPlan(page);
 await uploadInput(page).setInputFiles({name:'封面.png',mimeType:'image/png',buffer:Buffer.from([137,80,78,71])});
 const row=uploads.getByRole('listitem').filter({hasText:'封面.png'});
 await expect(row).toContainText('不支持此文件类型');
 await expect(row.getByRole('status')).toContainText('不可上传');
 await expect(save).toBeDisabled();
 await expect(page.getByRole('button',{name:'上传',exact:true})).toBeDisabled();
 await expect(page.getByRole('status',{name:'附件请求次数'})).toHaveText('0');
 await row.getByRole('button',{name:'移除 封面.png',exact:true}).click();
 await expect(row).toHaveCount(0);
 await expect(save).toBeEnabled();
 await expect(page.getByRole('status',{name:'附件请求次数'})).toHaveText('0');
});

test('日期与附件只读时禁用写入控件，区域树仍保留正常选择',async({page})=>{
 const {form,rangeTrigger,tree}=await openPlan(page);
 const readonly=page.getByRole('checkbox',{name:'日期与附件只读',exact:true});
 await readonly.check();
 await expect(form.locator('input[name="from"]')).toHaveAttribute('readonly','');
 await expect(form.locator('input[name="to"]')).toHaveAttribute('readonly','');
 await expect(rangeTrigger).toBeDisabled();
 await expect(page.getByRole('button',{name:'清空生效范围',exact:true})).toBeDisabled();
 await expect(page.getByRole('button',{name:'选择文件：计划附件',exact:true})).toBeDisabled();
 await tree.getByRole('treeitem',{name:'华北区',exact:true}).click();
 await expect(tree.getByRole('treeitem',{name:'华北区',exact:true})).toHaveAttribute('aria-selected','true');
 await expect(page.getByRole('definition').filter({hasText:'华北区'})).toHaveText('华北区');
 await expect(page.getByRole('status',{name:'附件请求次数'})).toHaveText('0');
});

for(const width of [390,1280])test(`计划工作区在 ${width}px 保持两面板独立滚动且末项可达`,async({page},info)=>{
 const {save}=await openPlan(page,width,650);
 await chooseOption(page,'分栏方向','上下排列');
 const handle=page.getByRole('separator',{name:'调整计划条件与预览',exact:true});
 await handle.focus();
 await page.keyboard.press('Home');
 const first=page.locator('[data-resize-pane="first"]');
 const second=page.locator('[data-resize-pane="second"]');
 const lastControl=page.locator('[data-xui-slider-part="control"]').first();
 const fileInput=uploadInput(page);
 await fileInput.setInputFiles({name:'滚动验证.txt',mimeType:'text/plain',buffer:Buffer.from('工作区滚动验证')});
 await page.getByRole('button',{name:'上传',exact:true}).click();
 const uploadRow=page.getByRole('list',{name:'计划附件',exact:true}).getByRole('listitem').filter({hasText:'滚动验证.txt'});
 await expect(uploadRow).toContainText('已上传');
 await save.click();
 const saved=page.locator('[aria-label="已保存计划"]');
 await expect(saved).toBeVisible();
 const outer=page.locator('.xui-shell-content');
 const outerScroll=await outer.evaluate(node=>node.scrollTop);
 const firstMetrics=await lastControl.evaluate(node=>{
  const pane=node.closest('[data-resize-pane]');
  pane.scrollTop=pane.scrollHeight;
  const p=pane.getBoundingClientRect(),r=node.getBoundingClientRect();
  return {top:pane.scrollTop,client:pane.clientHeight,total:pane.scrollHeight,inside:r.top>=p.top-1&&r.bottom<=p.bottom+1};
 });
 expect(firstMetrics.total).toBeGreaterThan(firstMetrics.client);
 expect(firstMetrics.top).toBeGreaterThan(0);
 expect(firstMetrics.inside).toBe(true);
 const secondMetrics=await saved.evaluate(node=>{
  const pane=node.closest('[data-resize-pane]');
  pane.scrollTop=pane.scrollHeight;
  const p=pane.getBoundingClientRect(),r=node.getBoundingClientRect();
  return {top:pane.scrollTop,client:pane.clientHeight,total:pane.scrollHeight,inside:r.bottom>p.top&&r.bottom<=p.bottom+1};
 });
 expect(secondMetrics.total).toBeGreaterThan(secondMetrics.client);
 expect(secondMetrics.top).toBeGreaterThan(0);
 expect(secondMetrics.inside).toBe(true);
 await expect(first).toHaveCSS('overflow-y','auto');
 await expect(second).toHaveCSS('overflow-y','auto');
 await expect(outer).toHaveJSProperty('scrollTop',outerScroll);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 expect(await page.evaluate(()=>window.scrollY)).toBe(0);
});
