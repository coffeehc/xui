import {test,expect,chromium} from '@playwright/test';
import {chromiumLaunchOptions} from './chromium-launch-options.mjs';

async function open(page,{theme='light',width=1280,scale=1}={}){
 await page.setViewportSize({width,height:900});await page.emulateMedia({colorScheme:theme==='light'?'light':'dark',reducedMotion:'reduce'});
 await page.addInitScript(({theme,scale})=>{sessionStorage.setItem('ui.theme.mode',theme);sessionStorage.setItem('ui.interface.scale',String(scale));},{theme,scale});
 await page.goto('/data-table-react/?row-tones&size=50&no-search&internal&column-mode=sized');
 await page.waitForFunction(()=>window.dataTableDemo?.owner.getState().status==='ready');
}
const row=(page,id)=>page.locator('tbody tr').filter({has:page.locator('[data-row-id="'+id+'"]')});
const set=(page,id,state)=>page.evaluate(({id,state})=>window.dataTableDemo.setRowState(id,state),{id,state});
async function paint(row){return row.evaluate(e=>{
 const s=getComputedStyle(e),canvas=document.createElement('canvas');canvas.width=canvas.height=1;const ctx=canvas.getContext('2d');
 ctx.fillStyle=s.backgroundColor;ctx.fillRect(0,0,1,1);
 if(s.backgroundImage!=='none'){
  const input=s.backgroundImage.slice('linear-gradient('.length);let depth=0,i=0;
  for(;i<input.length;i++){if(input[i]==='(')depth++;if(input[i]===')')depth--;if(input[i]===','&&depth===0)break;}
  ctx.fillStyle=input.slice(0,i);ctx.fillRect(0,0,1,1);
 }
 const bg=[...ctx.getImageData(0,0,1,1).data].slice(0,3);ctx.clearRect(0,0,1,1);ctx.fillStyle=s.color;ctx.fillRect(0,0,1,1);const fg=[...ctx.getImageData(0,0,1,1).data].slice(0,3);
 const luminance=a=>a.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
 const [lo,hi]=[luminance(fg),luminance(bg)].sort((a,b)=>a-b);
 return {background:s.backgroundColor,image:s.backgroundImage,color:s.color,contrast:(hi+.05)/(lo+.05),bg,fg};
});}
for(const theme of ['light','dark','system'])for(const width of [1280,390])test(theme+' '+width+': semantic row states retain tone, contrast and pinned hit targets',async({page},info)=>{
 await open(page,{theme,width,scale:width===390?2:1});const first=row(page,'1');
 await expect(first).toHaveAttribute('data-tone','success');await expect(row(page,'2')).toHaveAttribute('data-tone','warning');await expect(row(page,'3')).toHaveAttribute('data-tone','error');await expect(row(page,'4')).toHaveAttribute('data-tone','default');
 await expect(first).not.toHaveAttribute('aria-selected');await expect(first).not.toHaveAttribute('tabindex');
 const nodes=await page.locator('tbody tr').all();expect(nodes.length).toBe(50);
 const reports=[];
 for(const [id,tone] of [['1','success'],['2','warning'],['3','error'],['4','default']]){
  const r=row(page,id);await r.locator('button').scrollIntoViewIfNeeded();await page.mouse.move(0,0);
  const plain=await paint(r);expect(plain.contrast).toBeGreaterThanOrEqual(4.5);
  const cell=r.locator('td').last();await cell.hover();const hover=await paint(r);expect(hover.image).not.toBe('none');expect(hover.contrast).toBeGreaterThanOrEqual(4.5);
  await set(page,id,{tone,selected:true,expanded:true});await expect(r).toHaveAttribute('data-selected','true');const selected=await paint(r);
  expect(selected.contrast).toBeGreaterThanOrEqual(4.5);
  if(tone!=='default')expect(selected.background).toBe(plain.background);
  const a=cell.getByRole('button');await a.focus();await a.press('Enter');
  expect(await page.evaluate(()=>window.dataTableDemo.getActions().at(-1))).toBe(id);
  reports.push({tone,plain,hover,selected});await set(page,id,{tone});
 }
 await first.locator('button').focus();const node=await first.elementHandle(),button=await first.locator('button').elementHandle();const snapshot=await page.evaluateHandle(()=>window.dataTableDemo.owner.getState());
 await set(page,'1',{tone:'warning'});await expect(first).toHaveAttribute('data-tone','warning');
 expect(await node.evaluate(n=>n.isConnected)).toBe(true);expect(await button.evaluate(n=>document.activeElement===n)).toBe(true);expect(await snapshot.evaluate(s=>s===window.dataTableDemo.owner.getState())).toBe(true);await snapshot.dispose();
 const port=page.locator('.xui-data-table-body');await first.locator('button').scrollIntoViewIfNeeded();const head=await page.locator('thead').boundingBox();
 await port.hover();await page.mouse.wheel(200,300);await expect.poll(()=>port.evaluate(n=>n.scrollTop)).toBeGreaterThan(100);expect(Math.abs((await page.locator('thead').boundingBox()).y-head.y)).toBeLessThan(1);
 await port.evaluate(n=>n.scrollLeft=n.scrollWidth);const fixed=row(page,'9').locator('td').last();await fixed.locator('button').scrollIntoViewIfNeeded();
 const hit=await fixed.evaluate(n=>{const a=n.querySelector('button'),r=a.getBoundingClientRect();return a.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));});expect(hit).toBe(true);
 await info.attach('row-tone-contrast.json',{body:JSON.stringify(reports),contentType:'application/json'});
 await info.attach('row-tone.png',{body:await page.screenshot(),contentType:'image/png'});
});

test('tone changes, refresh, failure and disabling retain row nodes, focus and semantics',async({page})=>{
 await open(page);const r=row(page,'1'),button=r.locator('button');await button.focus();const node=await r.elementHandle(),action=await button.elementHandle();
 await page.evaluate(()=>window.dataTableDemo.owner.refresh());await expect(page.locator('#records-table')).toHaveAttribute('aria-busy','true');await expect(r).toHaveAttribute('data-tone','success');await expect(button).toBeFocused();
 await expect.poll(()=>page.evaluate(()=>window.dataTableDemo.owner.getState().status)).toBe('ready');
 await page.evaluate(()=>window.dataTableDemo.owner.refresh(true));await expect.poll(()=>page.evaluate(()=>window.dataTableDemo.owner.getState().status)).toBe('error');await expect(r).toHaveAttribute('data-tone','success');
 expect(await node.evaluate(n=>n.isConnected)).toBe(true);expect(await action.evaluate(n=>n.isConnected&&document.activeElement===n)).toBe(true);
 await page.evaluate(()=>window.dataTableSizingDemo.update({disabled:true}));await expect(r).toHaveAttribute('data-tone','success');
 await set(page,'1',{tone:'default'});await expect(r).toHaveAttribute('data-tone','default');expect(await node.evaluate(n=>n.isConnected)).toBe(true);
});

test('host semantic Token overrides recolor ordinary and frozen cells without changing row data',async({page})=>{
 await open(page);await page.evaluate(()=>{document.documentElement.style.setProperty('--status-success-soft','rgb(220, 250, 230)');document.documentElement.style.setProperty('--status-success-foreground','rgb(0, 70, 30)');});
 const r=row(page,'1');await expect(r).toHaveCSS('background-color','rgb(220, 250, 230)');await expect(r).toHaveCSS('color','rgb(0, 70, 30)');await expect(r.locator('td').last()).toHaveCSS('background-color','rgb(220, 250, 230)');
 await expect(r).toContainText('成功');
});

test('forced colors preserve readable status text and normal table semantics',async({page})=>{
 await open(page);await page.emulateMedia({forcedColors:'active'});await expect(row(page,'1')).toContainText('成功');await expect(row(page,'1').getByRole('button')).toBeEnabled();
 expect(await page.getByRole('table').evaluate(n=>n.tagName)).toBe('TABLE');
});


for(const theme of ['light','dark','system'])test(theme+' actual browser zoom200 keeps toned actions and status readable',async({},info)=>{
 test.setTimeout(60000);const context=await chromium.launchPersistentContext('',{...chromiumLaunchOptions,headless:true,chromiumSandbox:true,viewport:null,args:['--window-size=1280,1000']});
 try{
  const page=await context.newPage();await page.emulateMedia({colorScheme:theme==='light'?'light':'dark',reducedMotion:'reduce'});await page.addInitScript(t=>sessionStorage.setItem('ui.theme.mode',t),theme);
  await page.goto('http://127.0.0.1:4173/data-table-react/?row-tones&size=50&no-search&internal&column-mode=sized');
  await page.waitForFunction(()=>window.dataTableDemo?.owner.getState().status==='ready');
  const before=await page.evaluate(()=>({dpr:devicePixelRatio,width:innerWidth})),settings=await context.newPage();await settings.goto('chrome://settings/appearance');await settings.locator('select#zoomLevel').selectOption('2');await settings.close();await page.bringToFront();
  await expect.poll(()=>page.evaluate(()=>devicePixelRatio)).toBeCloseTo(before.dpr*2,1);expect(await page.evaluate(()=>innerWidth)).toBeCloseTo(before.width/2,0);
  const r=row(page,'1'),a=r.getByRole('button');await a.focus();await a.press('Enter');await expect(a).toBeFocused();
  expect((await paint(r)).contrast).toBeGreaterThanOrEqual(4.5);
  const port=page.locator('.xui-data-table-body');await port.evaluate(n=>n.scrollLeft=n.scrollWidth);
  expect(await a.evaluate(n=>{const r=n.getBoundingClientRect();return n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));})).toBe(true);
  // Playwright's default clip uses CSS pixels even after native page zoom.
  // Capture the actual browser surface so the evidence includes the whole viewport.
  const cdp=await context.newCDPSession(page);const capture=await cdp.send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await cdp.detach();
  await info.attach('zoom200-row-tone.png',{body:Buffer.from(capture.data,'base64'),contentType:'image/png'});
 }finally{await context.close();}
});

for(const theme of ['light','dark'])test(theme+' all public palettes preserve semantic row contrast through selection',async({page},info)=>{
 await open(page,{theme});const samples=[];
 for(const preset of ['violet','ember','forest','crimson','cobalt','precision']){
  await page.evaluate(p=>window.xuiTheme.setPreset(p),preset);await expect(page.locator('html')).toHaveAttribute('data-theme-preset',preset);
  for(const [id,tone] of [['1','success'],['2','warning'],['3','error']]){
   await set(page,id,{tone,selected:true});const m=await paint(row(page,id));
   expect(m.contrast,preset+' '+tone+' text contrast').toBeGreaterThanOrEqual(4.5);samples.push({preset,tone,...m});
  }
 }
 await info.attach('palette-row-tone-contrast.json',{body:JSON.stringify(samples),contentType:'application/json'});
});

test('cursor-independent host pagination maps tone from the current record, not its visible index',async({page})=>{
 await open(page);await expect(row(page,'1')).toHaveAttribute('data-tone','success');
 await page.getByRole('button',{name:'下一页',exact:true}).click();await page.waitForFunction(()=>window.dataTableDemo.owner.getState().status==='ready');
 await expect(row(page,'51')).toHaveAttribute('data-tone','error');await expect(row(page,'52')).toHaveAttribute('data-tone','default');
 await page.getByRole('button',{name:'上一页',exact:true}).click();await page.waitForFunction(()=>window.dataTableDemo.owner.getState().status==='ready');await expect(row(page,'1')).toHaveAttribute('data-tone','success');
});
