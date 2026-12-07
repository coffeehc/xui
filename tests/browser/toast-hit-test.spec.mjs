import {test,expect} from '@playwright/test';

const roots=page=>page.locator('.xui-toast');
const viewport=page=>page.locator('.xui-toast-viewport');
async function open(page,{standard=true,theme='light',width=1280,height=900,scale=1,custom=false}={}){
 await page.setViewportSize({width,height});await page.emulateMedia({colorScheme:theme==='light'?'light':'dark',reducedMotion:'no-preference'});
 await page.addInitScript(({theme,scale})=>{sessionStorage.setItem('ui.theme.mode',theme);sessionStorage.setItem('ui.interface.scale',String(scale));},{theme,scale});
 await page.goto('/toast-react/');await expect(page.getByRole('heading',{name:'通知',exact:true})).toBeVisible();
 await page.evaluate(()=>window.toastDemo.a.clear());await expect(roots(page)).toHaveCount(0);
 if(standard)await page.getByRole('button',{name:'切换标准通知',exact:true}).click();
 if(custom)await page.evaluate(()=>window.toastDemo.setViewportProps({style:{insetBlockStart:'var(--control-height-lg)',insetInlineEnd:0}}));
 // A real background control fills the otherwise empty test document. This
 // changes no xui node or rule; actual clicks distinguish the hit-test owner.
 await page.evaluate(()=>{const b=document.createElement('button');b.id='behind-notices';b.textContent='Background refresh';Object.assign(b.style,{position:'fixed',inset:'0',width:'100%',height:'100%',zIndex:'0'});window.backgroundClicks=0;b.addEventListener('click',()=>window.backgroundClicks++);document.body.append(b);});
 await page.evaluate(()=>{window.toastDemo.add({id:'first',title:'资产已同步',description:'需要核对的资产对齐提示。',timeout:-1});window.toastDemo.add({id:'second',title:'刷新完成',timeout:-1});});
 await expect(roots(page).first()).not.toHaveAttribute('data-starting-style','');
}
async function hit(page,point){return page.evaluate(({x,y})=>{const n=document.elementFromPoint(x,y);return{id:n?.id,toast:!!n?.closest('.xui-toast'),viewport:!!n?.closest('.xui-toast-viewport')};},point);}
async function clickBackground(page,point){
 const target=await hit(page,point);expect(target).toEqual({id:'behind-notices',toast:false,viewport:false});
 const before=await page.evaluate(()=>window.backgroundClicks);await page.mouse.click(point.x,point.y);
 const after=await page.evaluate(()=>window.backgroundClicks);expect(after).toBe(before+1);return{point,target,before,after};
}
async function emptyPoints(page){
 await roots(page).first().focus();await expect(roots(page).filter({visible:true})).toHaveCount(2);
 return viewport(page).evaluate(n=>{const v=n.getBoundingClientRect(),r=[...n.querySelectorAll('.xui-toast')].filter(x=>getComputedStyle(x).display!=='none').map(x=>x.getBoundingClientRect()),p=parseFloat(getComputedStyle(n).paddingTop);return {padding:{x:v.x+v.width/2,y:v.y+p/2},gap:{x:v.x+v.width/2,y:(r[0].bottom+r[1].top)/2}};});
}
for(const standard of [true,false])test('default '+(standard?'View':'parts')+': padding, item gap and ending toast pass real clicks to background',async({page},info)=>{
 await open(page,{standard});
 const samples=[];let points=await emptyPoints(page);samples.push(await clickBackground(page,points.padding));
 points=await emptyPoints(page);samples.push(await clickBackground(page,points.gap));
 const ending=roots(page).filter({hasText:'资产已同步'});await ending.focus();const box=await ending.boundingBox();
 await page.clock.install();await page.clock.pauseAt(Date.now());
 await page.evaluate(()=>window.toastDemo.a.close('first'));await expect(ending).toHaveAttribute('data-ending-style','');await expect(ending).toHaveAttribute('inert','');
 await ending.evaluate(n=>n.getAnimations().forEach(animation=>animation.finish()));await expect(ending).toHaveCSS('opacity','0');
 samples.push(await clickBackground(page,{x:box.x+box.width/2,y:box.y+box.height/2}));await expect(ending).toHaveAttribute('data-ending-style','');
 await info.attach('pointer-boundary.json',{body:JSON.stringify({standard,samples,endingInert:await ending.getAttribute('inert'),endingOpacity:await ending.evaluate(n=>getComputedStyle(n).opacity)}),contentType:'application/json'});
 await info.attach('ending-hit.png',{body:await page.screenshot(),contentType:'image/png'});
});

for(const theme of ['light','dark','system'])for(const width of [1280,390])test(theme+' '+width+' custom public viewport: live controls stay interactive, gaps and cleared region pass through',async({page},info)=>{
 await open(page,{theme,width,scale:width===390?2:1,custom:true});const points=await emptyPoints(page);await clickBackground(page,points.gap);
 const first=roots(page).first();await first.focus();await expect(first).toBeFocused();await expect(viewport(page)).toHaveAttribute('data-expanded','');
 const before=await page.evaluate(()=>window.backgroundClicks);const close=first.getByRole('button',{name:'关闭通知',exact:true});await close.click();expect(await page.evaluate(()=>window.backgroundClicks)).toBe(before);
 await expect(roots(page)).toHaveCount(1);const box=await viewport(page).boundingBox();
 await page.evaluate(()=>window.toastDemo.a.clear());await expect(roots(page)).toHaveCount(0);await clickBackground(page,{x:box.x+box.width/2,y:box.y+box.height/2});
 await info.attach('click-through.png',{body:await page.screenshot(),contentType:'image/png'});
});

test('background pointer does not pause timers while hovering a visible notification still does',async({page})=>{
 await open(page);await page.evaluate(()=>window.toastDemo.a.clear());await page.mouse.move(0,0);await page.clock.install();await page.clock.pauseAt(Date.now());
 await page.evaluate(()=>window.toastDemo.add({id:'timer',title:'计时通知',timeout:400}));await page.clock.runFor(30);await expect(roots(page)).not.toHaveAttribute('data-starting-style','');
 const v=await viewport(page).boundingBox();await page.mouse.move(v.x+v.width/2,v.y+2);await page.clock.runFor(450);await expect(roots(page)).toHaveAttribute('data-ending-style','');await page.clock.runFor(1100);await expect(roots(page)).toHaveCount(0);
 await page.evaluate(()=>window.toastDemo.add({id:'hover',title:'悬停暂停',timeout:400}));await page.clock.runFor(30);await roots(page).hover();await page.clock.runFor(700);await expect(roots(page)).toHaveCount(1);
 await page.mouse.move(0,0);await page.clock.runFor(450);await expect(roots(page)).toHaveAttribute('data-ending-style','');await page.clock.runFor(1100);await expect(roots(page)).toHaveCount(0);
});

test('1737px monitoring-page geometry: custom viewport leaves gap actions reachable',async({page})=>{
 await open(page,{width:1737,height:1080,custom:true});const points=await emptyPoints(page);await clickBackground(page,points.padding);
 const next=await emptyPoints(page);await clickBackground(page,next.gap);
});

test('native touch swipe still closes the visible notification once without activating the page',async({page},info)=>{
 await open(page,{width:390});await page.evaluate(()=>{window.toastDemo.a.clear();window.toastDemo.add({id:'touch',title:'触摸通知',timeout:-1,onClose:()=>window.toastDemo.events.push('touch-close')});});
 await expect(roots(page)).not.toHaveAttribute('data-starting-style','');const r=await page.getByText('触摸通知',{exact:true}).boundingBox(),x=r.x+r.width*.35,y=r.y+r.height/2;
 expect((await hit(page,{x,y})).toast).toBe(true);const cdp=await page.context().newCDPSession(page);
 await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
 for(const shift of [20,45,80,120])await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+shift,y}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
 await expect.poll(()=>page.evaluate(()=>window.toastDemo.events.filter(x=>x==='touch-close').length)).toBe(1);
 expect(await page.evaluate(()=>window.backgroundClicks)).toBe(0);
 await info.attach('native-touch.json',{body:JSON.stringify({start:{x,y},closeCount:1,backgroundClicks:0}),contentType:'application/json'});
});

test('hover-expanded older notifications remain reachable across click-through gaps',async({page})=>{
 await open(page);await page.evaluate(()=>{for(let i=3;i<=5;i++)window.toastDemo.add({id:'extra-'+i,title:'更多通知 '+i,timeout:-1});});
 await roots(page).first().hover();await expect(roots(page).filter({visible:true})).toHaveCount(5);
 const point=await viewport(page).evaluate(n=>{const rows=[...n.querySelectorAll('.xui-toast')].map(r=>r.getBoundingClientRect());return{x:rows[0].x+rows[0].width/2,y:(rows[0].bottom+rows[1].top)/2};});
 await page.mouse.move(point.x,point.y);await expect(viewport(page)).toHaveAttribute('data-expanded','');await expect(roots(page).filter({visible:true})).toHaveCount(5);
 await clickBackground(page,point);await expect(roots(page).filter({visible:true})).toHaveCount(5);
 const older=roots(page).filter({hasText:'资产已同步'});await older.getByRole('button',{name:'关闭通知',exact:true}).click();await expect(older).toHaveCount(0);
 await page.locator('#behind-notices').focus();await page.mouse.move(0,0);await expect(viewport(page)).not.toHaveAttribute('data-expanded');
});
