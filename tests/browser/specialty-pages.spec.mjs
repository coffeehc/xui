import {test,expect,chromium} from '@playwright/test';
import {chromiumLaunchOptions} from './chromium-launch-options.mjs';
const pages={visualization:'图表记录分析',writing:'记录正文编辑',lab:'记录协作与诊断'};
for(const mode of ['light','dark'])for(const narrow of [false,true])for(const [key,title]of Object.entries(pages)){
 test(`正式专项页 ${key} ${mode} ${narrow?'窄屏200%文字':'桌面'}`,async({page,browserName})=>{
  const errors=[],requested=[];page.on('pageerror',error=>errors.push(error.message));page.on('request',request=>{const path=new URL(request.url()).pathname;if(path.includes('/foundations-v5-react/pages/'))requested.push(path);});
  await page.setViewportSize({width:narrow?390:1280,height:900});await page.goto(`/foundations-v5-react/?${key}`);await expect(page.getByRole('heading',{name:title,exact:true})).toBeVisible();
  await page.evaluate(({mode,narrow})=>{document.documentElement.dataset.theme=mode;document.documentElement.style.setProperty('--font-scale',narrow?'2':'1');}, {mode,narrow});
  if(key==='writing'){
   const input=page.getByRole('textbox',{name:'正文',exact:true});await input.click();await input.press('ControlOrMeta+End');await page.keyboard.insertText(' 验证记录');await expect(input).toContainText('验证记录');await page.getByRole('button',{name:'保存正文',exact:true}).click();await expect(page.getByText('保存失败，草稿已保留',{exact:true})).toBeVisible();await expect(input).toContainText('验证记录');await expect(page.getByRole('article',{name:'已保存正文',exact:true})).not.toContainText('验证记录');
   await page.getByRole('checkbox',{name:'模拟保存失败',exact:true}).uncheck();await page.getByRole('button',{name:'保存正文',exact:true}).click();await expect(page.getByRole('article',{name:'已保存正文',exact:true})).toContainText('验证记录');await page.getByRole('button',{name:'导出 Markdown',exact:true}).click();await expect(page.getByLabel('Markdown 导出')).toContainText('验证记录');await page.getByRole('checkbox',{name:'只读',exact:true}).check();await expect(input).toHaveAttribute('contenteditable','false');
  }else if(key==='lab'){
   await expect(page.getByRole('textbox',{name:'记录配置',exact:true})).toContainText('enabled');
   const reply=page.getByRole('textbox',{name:'回复',exact:true});await reply.fill('保留评论草稿');await page.getByRole('button',{name:'发送',exact:true}).click();await expect(reply).toHaveValue('保留评论草稿');await expect(page.getByText('发送失败，内容已保留',{exact:true})).toBeVisible();await page.getByRole('checkbox',{name:'模拟评论失败',exact:true}).uncheck();await page.getByRole('button',{name:'发送',exact:true}).click();await expect(reply).toHaveValue('');await expect(page.getByText('保留评论草稿',{exact:true})).toBeVisible();await page.getByRole('button',{name:'追加日志',exact:true}).click();await expect(page.locator('[data-log-id="1"]')).toBeVisible();
  }else{
   const first=page.locator('.xui-chart').first();await expect(first.locator('[data-xui-chart-part=bar]')).toHaveCount(3);await first.locator('[data-xui-chart-part=dataToggle]').click();await expect(first.getByRole('table')).toBeVisible();await expect(page.locator('.xui-chart-candle')).toHaveCount(2);await expect(page.locator('.xui-chart-plot[data-motion=enter],.xui-chart-plot[data-motion=update]')).toHaveCount(0);for(const tick of await page.locator('.xui-chart-tick').allTextContents())expect(tick).not.toMatch(/\.\d{10}/);
  }
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth)).toBeLessThanOrEqual(1);expect([...new Set(requested)]).toEqual([`/foundations-v5-react/pages/${key}.js`]);expect(errors).toEqual([]);if(mode==='dark'&&!narrow)await page.screenshot({path:`.artifacts/specialty-${browserName}-${key}.png`,fullPage:true});
 });
}

for(const [key,title]of Object.entries(pages))test(`正式专项页 ${key} 真正浏览器200%缩放`,async({browserName},info)=>{
 test.skip(browserName!=='chromium','真正浏览器缩放使用 Chrome 设置；跨引擎文字放大由前面的用例覆盖。');
 test.setTimeout(60000);const context=await chromium.launchPersistentContext('',{...chromiumLaunchOptions,headless:true,chromiumSandbox:true,viewport:null,args:['--window-size=1280,900']});
 try{
  const page=await context.newPage();await page.goto(`http://127.0.0.1:4173/foundations-v5-react/?${key}`);await expect(page.getByRole('heading',{name:title,exact:true})).toBeVisible();const before=await page.evaluate(()=>({dpr:devicePixelRatio,font:getComputedStyle(document.documentElement).fontSize}));
  const settings=await context.newPage();await settings.goto('chrome://settings/appearance');await settings.locator('select#zoomLevel').selectOption('2');await settings.close();await page.bringToFront();await expect.poll(()=>page.evaluate(()=>devicePixelRatio)).toBeCloseTo(before.dpr*2,1);
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);expect(await page.evaluate(()=>getComputedStyle(document.documentElement).fontSize)).toBe(before.font);
  if(key==='writing'){const input=page.getByRole('textbox',{name:'正文',exact:true});await input.click();await input.press('ControlOrMeta+End');await page.keyboard.insertText(' 缩放验收');await expect(input).toContainText('缩放验收');}
  if(key==='lab'){const input=page.getByRole('textbox',{name:'记录配置',exact:true});await input.click();await input.press('End');await page.keyboard.insertText(' ');await expect(input).toContainText('enabled');}
  if(key==='visualization'){const plot=page.locator('.xui-chart-plot').first();await plot.focus();await plot.press('End');await expect(page.locator('.xui-chart-inspection').first()).toContainText('第三期');}
  await info.attach('zoom.json',{body:JSON.stringify({before,after:await page.evaluate(()=>({dpr:devicePixelRatio,width:innerWidth,font:getComputedStyle(document.documentElement).fontSize}))}),contentType:'application/json'});
 }finally{await context.close();}
});
