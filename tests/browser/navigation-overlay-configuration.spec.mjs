import {test,expect} from '@playwright/test';
import {createFixture} from './in-memory-fixture.mjs';

const fixture=createFixture(`
  import {Disclosure,Breadcrumbs} from '@coffeehc/xui-react/navigation';
  import {Outline,TopNav} from '@coffeehc/xui-react/document-nav';
  import {Popover} from '@coffeehc/xui-react/popover';
  import {Tooltip} from '@coffeehc/xui-react/tooltip';
  import {HoverCard,InfoTip} from '@coffeehc/xui-react/preview';
  import {ThemeScope,compileComponentTheme} from '@coffeehc/xui-react/layout';
  import {Button} from '@coffeehc/xui-react/button';
`,['critical.css','floating.css','collections.css','workspace-tools.css']);

test('Disclosure 键盘切换保留受控内容，宿主外部焦点不被折叠抢走',async({page})=>{
 await fixture(page,`const css=compileComponentTheme('guide',[{component:'disclosure',part:'trigger',size:'lg',style:{fontWeight:700}},{component:'disclosure',part:'indicator',state:'expanded',style:{color:'rgb(21, 96, 150)'}}]);function App(){const [open,setOpen]=React.useState(false);window.setGuideOpen=setOpen;return <><ThemeScope name="guide"><style>{css}</style><Disclosure title="发布说明" open={open} onOpenChange={setOpen} controlSize="lg"><input aria-label="保留的发布草稿" defaultValue="候选版本"/></Disclosure></ThemeScope><button type="button" onClick={()=>setOpen(false)}>宿主关闭说明</button></>}`);
 const trigger=page.getByRole('button',{name:'发布说明',exact:true}),draft=page.getByRole('textbox',{name:'保留的发布草稿'});
 await expect(trigger).toHaveAttribute('data-xui-disclosure-part','trigger');await expect(trigger).toHaveAttribute('data-control-size','lg');await expect(trigger).toHaveCSS('font-weight','700');
 await trigger.focus();await page.keyboard.press('Enter');await expect(trigger).toHaveAttribute('aria-expanded','true');await expect(draft).toHaveValue('候选版本');
 const indicator=page.locator('[data-xui-disclosure-part="indicator"]');await expect(indicator).toHaveAttribute('data-expanded','true');await expect(indicator).toHaveCSS('color','rgb(21, 96, 150)');
 await page.keyboard.press('Tab');await expect(draft).toBeFocused();await draft.fill('保留草稿');
 const host=page.getByRole('button',{name:'宿主关闭说明',exact:true});await host.focus();await page.evaluate(()=>window.setGuideOpen(false));await expect(trigger).toHaveAttribute('aria-expanded','false');await expect(host).toBeFocused();
 await trigger.focus();await page.keyboard.press('Space');await expect(trigger).toHaveAttribute('aria-expanded','true');await expect(draft).toHaveValue('保留草稿');
 const content=page.locator('[data-xui-disclosure-part="content"]');await expect(content).toBeVisible();await expect(page.locator('[data-xui-disclosure-part="label"]')).toHaveText('发布说明');
});

test('Breadcrumbs 溢出菜单继承大小主题，普通导航触发回调而修饰导航保持原生意图',async({page})=>{
 await fixture(page,`const css=compileComponentTheme('path',[{component:'breadcrumbs',part:'overflowTrigger',size:'lg',style:{fontWeight:700}},{component:'breadcrumbs',part:'current',state:'current',style:{color:'rgb(114, 39, 120)'}}]);const items=[{id:'home',label:'工作台',href:'#workbench'},{id:'group',label:'团队',href:'#team'},{id:'project',label:'项目',href:'#project'},{id:'current',label:'发布记录'}];function App(){return <ThemeScope name="path"><style>{css}</style><Breadcrumbs items={items} maxItems={3} controlSize="lg" overflowLabel="查看上级路径" onNavigate={(item,event)=>{window.navigations??=[];window.navigations.push({id:item.id,button:event.button,ctrl:event.ctrlKey,meta:event.metaKey,shift:event.shiftKey});}}/></ThemeScope>}`);
 const nav=page.getByRole('navigation',{name:'Breadcrumbs'});await expect(nav).toHaveAttribute('data-xui-breadcrumbs-part','root');await expect(nav).toHaveAttribute('data-control-size','lg');
 await expect(nav.locator('[data-xui-breadcrumbs-part="current"]')).toHaveCSS('color','rgb(114, 39, 120)');
 const overflow=page.getByRole('button',{name:'查看上级路径',exact:true});await expect(overflow).toHaveAttribute('data-xui-breadcrumbs-part','overflowTrigger');await expect(overflow).toHaveAttribute('data-control-size','lg');await expect(overflow).toHaveCSS('font-weight','700');
 await overflow.click();const menu=page.getByRole('menu');await expect(menu).toBeVisible();const team=menu.getByRole('menuitem',{name:'团队',exact:true});await team.click();expect(await page.evaluate(()=>window.navigations)).toEqual([{id:'group',button:0,ctrl:false,meta:false,shift:false}]);await page.keyboard.press('Escape');await expect(menu).toBeHidden();await expect(overflow).toBeFocused();
 const home=nav.getByRole('link',{name:'工作台',exact:true});await home.dispatchEvent('click',{button:0,ctrlKey:true});await home.dispatchEvent('click',{button:0,metaKey:true});await home.dispatchEvent('click',{button:0,shiftKey:true});await home.dispatchEvent('auxclick',{button:1});expect(await page.evaluate(()=>window.navigations)).toHaveLength(1);
 await home.click();expect(await page.evaluate(()=>window.navigations.at(-1))).toEqual({id:'home',button:0,ctrl:false,meta:false,shift:false});
});

test('Outline 随容器滚动更新 current 标记并把主题限定在当前链接',async({page})=>{
 await fixture(page,`const entries=[{id:'overview',label:'总览'},{id:'changes',label:'变更记录'},{id:'approval',label:'审批结果'}];const css=compileComponentTheme('contents',[{component:'outline',part:'link',state:'current',style:{fontWeight:700,color:'rgb(14, 99, 96)'}}]);function App(){const [scrollRoot,setScrollRoot]=React.useState(null);return <><ThemeScope name="contents"><style>{css}</style><Outline label="发布文档目录" items={entries} scrollRoot={scrollRoot} controlSize="sm"/></ThemeScope><div ref={setScrollRoot} aria-label="发布文档正文" style={{blockSize:'180px',overflowY:'auto'}}>{entries.map(entry=><section key={entry.id} style={{blockSize:'180px'}}><h2 id={entry.id}>{entry.label}</h2></section>)}</div></>}`);
 const nav=page.getByRole('navigation',{name:'发布文档目录',exact:true}),link=(label)=>nav.getByRole('link',{name:label,exact:true});
 await expect(nav).toHaveAttribute('data-xui-outline-part','root');await expect(nav).toHaveAttribute('data-control-size','sm');await expect(link('总览')).toHaveAttribute('aria-current','location');
 await expect(link('总览')).toHaveAttribute('data-current','true');await expect(link('总览')).toHaveCSS('font-weight','700');
 const scroller=page.getByLabel('发布文档正文');await scroller.evaluate(node=>{node.scrollTop=220;node.dispatchEvent(new Event('scroll',{bubbles:true}));});await expect(link('变更记录')).toHaveAttribute('aria-current','location');await expect(link('总览')).not.toHaveAttribute('aria-current','location');
 await scroller.evaluate(node=>{node.scrollTop=node.scrollHeight;node.dispatchEvent(new Event('scroll',{bubbles:true}));});await expect(link('审批结果')).toHaveAttribute('aria-current','location');
});

test('TopNav 键盘开合保留触发焦点，弹层沿用入口主题和控件大小',async({page})=>{
 await fixture(page,`const css=compileComponentTheme('primary-nav',[{component:'topNav',part:'trigger',size:'sm',style:{fontWeight:700}},{component:'topNav',part:'popup',size:'sm',style:{color:'rgb(32, 72, 116)'}}]);const sections=[{id:'release',label:'发布管理',columns:[{label:'发布流程',links:[{id:'plan',label:'计划列表',href:'#plans'},{id:'history',label:'发布历史',href:'#history'}]}]}];function App(){return <ThemeScope name="primary-nav"><style>{css}</style><TopNav label="主导航" sections={sections} controlSize="sm"/></ThemeScope>}`);
 const trigger=page.getByRole('button',{name:'发布管理',exact:true});await expect(trigger).toHaveAttribute('data-xui-top-nav-part','trigger');await expect(trigger).toHaveAttribute('data-control-size','sm');await expect(trigger).toHaveCSS('font-weight','700');
 await trigger.focus();await page.keyboard.press('Enter');const link=page.getByRole('link',{name:'计划列表',exact:true});await expect(link).toBeVisible();
 const popup=page.locator('[data-xui-top-nav-part="popup"]');await expect(popup).toHaveAttribute('data-control-size','sm');await expect(popup).toHaveAttribute('data-xui-theme','primary-nav');await expect(popup).toHaveCSS('color','rgb(32, 72, 116)');
 await page.keyboard.press('Escape');await expect(link).toBeHidden();await expect(trigger).toBeFocused();
});

test('Popover 将局部主题和大小投影到指定 portal，内嵌主题不串色且 Escape 回焦',async({page})=>{
 await fixture(page,`const css=compileComponentTheme('outer-scope',[{component:'popover',part:'popup',size:'lg',style:{color:'rgb(160, 35, 40)'}}])+compileComponentTheme('inner-scope',[{component:'popover',part:'popup',size:'sm',style:{color:'rgb(25, 80, 150)'}}]);function App(){const target=React.useRef(null);return <><div id="overlay-target" ref={target}/><style>{css}</style><ThemeScope name="outer-scope"><Popover.Root controlSize="lg"><Popover.Trigger>外层发布信息</Popover.Trigger><Popover.Content portalProps={{container:target}}><Popover.Title>外层说明</Popover.Title><Popover.Description>外层主题内容</Popover.Description><button type="button">确认外层</button></Popover.Content></Popover.Root><ThemeScope name="inner-scope"><Popover.Root controlSize="sm"><Popover.Trigger>内部发布信息</Popover.Trigger><Popover.Content portalProps={{container:target}}><Popover.Title>内部说明</Popover.Title><Popover.Description>内部主题内容</Popover.Description></Popover.Content></Popover.Root></ThemeScope></ThemeScope></>}`);
 const outerTrigger=page.getByRole('button',{name:'外层发布信息',exact:true});await outerTrigger.click();const outer=page.getByRole('dialog',{name:'外层说明',exact:true});await expect(outer).toBeVisible();
 await expect(outer).toHaveAttribute('data-xui-popover-part','popup');await expect(outer).toHaveAttribute('data-control-size','lg');await expect(outer).toHaveAttribute('data-xui-theme','outer-scope');await expect(outer).toHaveCSS('color','rgb(160, 35, 40)');
 const description=outer.getByText('外层主题内容',{exact:true}),descriptionId=await description.getAttribute('id');expect(descriptionId).toBeTruthy();expect((await outer.getAttribute('aria-describedby')||'').split(/\s+/)).toContain(descriptionId);await page.keyboard.press('Escape');await expect(outer).toBeHidden();await expect(outerTrigger).toBeFocused();
 const innerTrigger=page.getByRole('button',{name:'内部发布信息',exact:true});await innerTrigger.click();const inner=page.getByRole('dialog',{name:'内部说明',exact:true});await expect(inner).toBeVisible();await expect(inner).toHaveAttribute('data-control-size','sm');await expect(inner).toHaveAttribute('data-xui-theme','inner-scope');await expect(inner).toHaveCSS('color','rgb(25, 80, 150)');
 await expect(page.locator('#overlay-target [data-xui-popover-part="popup"]')).toHaveCount(2);await expect(page.locator('#overlay-target [data-xui-popover-part="title"]')).toHaveCount(2);
});

test('Tooltip 的说明关联与 Escape 关闭跨 portal 保持触发器焦点',async({page})=>{
 await fixture(page,`const css=compileComponentTheme('help',[{component:'tooltip',part:'trigger',size:'lg',style:{fontWeight:700}},{component:'tooltip',part:'popup',size:'lg',style:{color:'rgb(45, 84, 130)'}}]);function App(){const target=React.useRef(null);return <ThemeScope name="help"><style>{css}</style><div id="help-target" ref={target}/><Tooltip.Root controlSize="lg"><Tooltip.Trigger delay={0} render={<button type="button">发布说明</button>}/><Tooltip.Content portalProps={{container:target}}>发布说明会在保存后生效。</Tooltip.Content></Tooltip.Root></ThemeScope>}`);
 const trigger=page.getByRole('button',{name:'发布说明',exact:true});await expect(trigger).toHaveAttribute('data-xui-tooltip-part','trigger');await expect(trigger).toHaveAttribute('data-control-size','lg');await expect(trigger).toHaveCSS('font-weight','700');
 const describedBy=(await trigger.getAttribute('aria-describedby')||'').split(/\s+/);expect(describedBy.length).toBeGreaterThan(0);await trigger.focus();const tip=page.getByRole('tooltip');await expect(tip).toBeVisible();await expect(tip).toHaveText('发布说明会在保存后生效。');
 expect(describedBy).toContain(await tip.getAttribute('id'));await expect(tip).toHaveAttribute('data-xui-tooltip-part','popup');await expect(tip).toHaveAttribute('data-xui-theme','help');await expect(tip).toHaveAttribute('data-control-size','lg');await expect(tip).toHaveCSS('color','rgb(45, 84, 130)');
 await page.keyboard.press('Escape');await expect(tip).toBeHidden();await expect(trigger).toBeFocused();
});

test('HoverCard 悬停预览跟随嵌套主题与控件大小投影',async({page})=>{
 await fixture(page,`const css=compileComponentTheme('docs',[{component:'hoverCard',part:'trigger',size:'sm',style:{fontWeight:700}},{component:'hoverCard',part:'popup',size:'sm',style:{color:'rgb(65, 95, 45)'}}]);function App(){const target=React.useRef(null);return <ThemeScope name="docs"><style>{css}</style><div id="preview-target" ref={target}/><HoverCard.Root controlSize="sm"><HoverCard.Trigger href="#deploy" delay={0}>部署规范</HoverCard.Trigger><HoverCard.Content portalProps={{container:target}}><strong>部署规范摘要</strong><p>此页采用本地主题和预览内容。</p></HoverCard.Content></HoverCard.Root></ThemeScope>}`);
 const trigger=page.getByRole('link',{name:'部署规范',exact:true});await expect(trigger).toHaveAttribute('data-xui-hover-card-part','trigger');await expect(trigger).toHaveAttribute('data-control-size','sm');await expect(trigger).toHaveCSS('font-weight','700');
 await trigger.hover();const preview=page.getByText('部署规范摘要',{exact:true});await expect(preview).toBeVisible();const popup=page.locator('#preview-target [data-xui-hover-card-part="popup"]');await expect(popup).toHaveAttribute('data-xui-theme','docs');await expect(popup).toHaveAttribute('data-control-size','sm');await expect(popup).toHaveCSS('color','rgb(65, 95, 45)');
 await page.mouse.move(0,0);await expect(preview).toBeHidden();await expect(trigger).toBeVisible();
});

test('InfoTip 只透传呈现属性，自定义图标、内容和悬停说明可访问',async({page})=>{
 await fixture(page,`const css=compileComponentTheme('help-tip',[{component:'infoTip',part:'trigger',size:'lg',style:{fontWeight:700}},{component:'infoTip',part:'icon',size:'lg',style:{color:'rgb(125, 80, 15)'}},{component:'infoTip',part:'content',size:'lg',style:{color:'rgb(38, 70, 110)'}}]);function App(){const target=React.useRef(null);return <ThemeScope name="help-tip"><style>{css}</style><div id="info-target" ref={target}/><InfoTip label="配置有效期" controlSize="lg" openOnHover triggerProps={{className:'help-tip-trigger',title:'查看有效期说明','data-testid':'info-trigger'}} contentProps={{portalProps:{container:target},'data-testid':'info-content'}} icon={<span aria-hidden="true">i</span>}>有效期从审批完成时开始计算。</InfoTip></ThemeScope>}`);
 const trigger=page.getByTestId('info-trigger');await expect(trigger).toHaveAccessibleName('配置有效期');await expect(trigger).toHaveAttribute('title','查看有效期说明');await expect(trigger).toHaveAttribute('data-xui-info-tip-part','trigger');await expect(trigger).toHaveAttribute('data-control-size','lg');await expect(trigger).toHaveCSS('font-weight','700');
 const icon=trigger.locator('[data-xui-info-tip-part="icon"]');await expect(icon).toHaveText('i');await expect(icon).toHaveCSS('color','rgb(125, 80, 15)');
 await trigger.hover();const content=page.getByTestId('info-content');await expect(content).toBeVisible();await expect(content).toContainText('有效期从审批完成时开始计算。');await expect(content).toHaveAttribute('data-xui-info-tip-part','content');await expect(content).toHaveAttribute('data-xui-theme','help-tip');await expect(content).toHaveAttribute('data-control-size','lg');await expect(content).toHaveCSS('color','rgb(38, 70, 110)');
});
