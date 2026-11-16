import {test,expect} from '@playwright/test';
import {createFixture} from './in-memory-fixture.mjs';

const fixture=createFixture(`import {Accordion} from '@coffeehc/xui-react/accordion';
 import {ToggleGroup} from '@coffeehc/xui-react/toggle-group';
 import {Avatar,AvatarGroup} from '@coffeehc/xui-react/avatar';
 import {Card} from '@coffeehc/xui-react/display';
 import {CardGroup} from '@coffeehc/xui-react/card-group';
 import {ScrollArea} from '@coffeehc/xui-react/scroll-area';
 import {Toast} from '@coffeehc/xui-react/toast';
 import {ControlSizeProvider,ThemeScope,compileComponentTheme} from '@coffeehc/xui-react/layout';`,['style.css']);

test('Accordion 受控值只提出切换请求，尺寸作用域和展开主题落在公开部件',async({page})=>{
 await fixture(page,`const css=compileComponentTheme('accordion-probe',[
  {component:'accordion',part:'trigger',state:'expanded',style:{color:'rgb(16, 48, 80)'}},
  {component:'accordion',part:'panel',style:{outlineColor:'rgb(16, 48, 80)'}}]);
 function App(){const [value,setValue]=React.useState([]);return <ThemeScope name="accordion-probe"><style>{css}</style><ControlSizeProvider size="sm">
  <Accordion.Root aria-label="发布步骤" value={value} onValueChange={next=>{window.accordionRequests=(window.accordionRequests||0)+1;if(window.accordionAllow)setValue(next);}} controlSize="lg">
   <Accordion.Item value="review"><Accordion.Header><Accordion.Trigger>复核内容</Accordion.Trigger></Accordion.Header><Accordion.Panel>确认发布范围。</Accordion.Panel></Accordion.Item>
  </Accordion.Root></ControlSizeProvider></ThemeScope>}`);
 const root=page.locator('[data-xui-accordion-part="root"]'),trigger=page.getByRole('button',{name:'复核内容',exact:true});
 await expect(trigger).toHaveRole('button');
 await expect(root).toHaveAttribute('data-control-size','lg');await expect(trigger).toHaveAttribute('data-control-size','lg');
 await expect(trigger).toHaveAttribute('aria-expanded','false');await trigger.click();
 await expect.poll(()=>page.evaluate(()=>window.accordionRequests)).toBe(1);await expect(trigger).toHaveAttribute('aria-expanded','false');
 await page.evaluate(()=>window.accordionAllow=true);await trigger.click();await expect(trigger).toHaveAttribute('aria-expanded','true');
 await expect(page.locator('[data-xui-accordion-part="trigger"]')).toHaveCSS('color','rgb(16, 48, 80)');
 await expect(page.locator('[data-xui-accordion-part="panel"]')).toHaveCSS('outline-color','rgb(16, 48, 80)');
});

test('ToggleGroup 保留宿主选择，主题按当前选中状态作用于原生按钮',async({page})=>{
 await fixture(page,`const css=compileComponentTheme('toggle-probe',[
  {component:'toggleGroup',part:'root',style:{outlineColor:'rgb(20, 50, 80)'}},
  {component:'toggleGroup',part:'item',state:'checked',style:{color:'rgb(20, 50, 80)'}}]);
 function App(){return <ThemeScope name="toggle-probe"><style>{css}</style><ControlSizeProvider size="lg">
  <ToggleGroup.Root aria-label="可见栏目" value={['summary']} multiple onValueChange={()=>{window.toggleRequests=(window.toggleRequests||0)+1;}} controlSize="sm">
   <ToggleGroup.Item value="summary">摘要</ToggleGroup.Item><ToggleGroup.Item value="history">历史</ToggleGroup.Item>
  </ToggleGroup.Root></ControlSizeProvider></ThemeScope>}`);
 const root=page.getByRole('group',{name:'可见栏目',exact:true}),summary=page.getByRole('button',{name:'摘要',exact:true}),history=page.getByRole('button',{name:'历史',exact:true});
 await expect(root).toHaveAttribute('data-control-size','sm');await expect(root).toHaveCSS('outline-color','rgb(20, 50, 80)');
 await expect(summary).toHaveAttribute('aria-pressed','true');await expect(summary).toHaveCSS('color','rgb(20, 50, 80)');await expect(history).toHaveAttribute('data-control-size','sm');
 await history.click();await expect.poll(()=>page.evaluate(()=>window.toggleRequests)).toBe(1);await expect(history).toHaveAttribute('aria-pressed','false');
});

test('Avatar 显式尺寸优先于作用域，AvatarGroup 自定义身份内容在 Portal 中保持主题和非交互语义',async({page})=>{
 await fixture(page,`const css=compileComponentTheme('avatar-probe',[
  {component:'avatar',part:'fallback',style:{color:'rgb(30, 60, 90)'}},
  {component:'avatarGroup',part:'memberName',style:{color:'rgb(30, 60, 90)'}}]);
 const members=[{id:'a',name:'林澄',fallback:'林'},{id:'b',name:'陈可可',fallback:'陈'},{id:'c',name:'孙杉',fallback:'孙'}];
 const avatarRef=React.createRef();function App(){React.useLayoutEffect(()=>{window.avatarNode=avatarRef.current},[]);return <ThemeScope name="avatar-probe"><style>{css}</style><ControlSizeProvider size="sm">
  <Avatar.Root ref={avatarRef} id="explicit-avatar" role="img" aria-label="发布负责人" size="lg" controlSize="sm" style={_state=>({outlineColor:'rgb(31, 61, 91)'})}><Avatar.Fallback>林</Avatar.Fallback></Avatar.Root>
  <AvatarGroup label="复核成员" members={members} maxVisible={1} controlSize="lg" contentProps={{id:'member-popup'}}
   renderFallback={member=><span data-fallback-id={member.id}>{member.id}</span>}
   renderMember={member=><span data-member-id={member.id}>{member.name} · 已加入</span>}/>
 </ControlSizeProvider></ThemeScope>}`);
 const avatar=page.locator('#explicit-avatar');await expect(avatar).toHaveAttribute('data-control-size','lg');await expect(avatar).toHaveCSS('outline-color','rgb(31, 61, 91)');
 expect(await page.evaluate(()=>window.avatarNode===document.querySelector('#explicit-avatar'))).toBe(true);
 await expect(avatar.locator('[data-xui-avatar-part="fallback"]')).toHaveCSS('color','rgb(30, 60, 90)');
 const group=page.getByRole('group',{name:'复核成员',exact:true});await expect(group).toHaveAttribute('data-control-size','lg');
 await expect(group.locator('[data-xui-avatar-group-part="member"]')).toHaveCount(1);await expect(group.locator('[data-fallback-id="a"]')).toHaveText('a');
 await group.getByRole('button',{name:/复核成员/}).click();const popup=page.locator('#member-popup');await expect(popup).toBeVisible();
 await expect(popup.locator('[data-xui-avatar-group-part="memberName"]').first()).toHaveCSS('color','rgb(30, 60, 90)');
 await expect(popup.locator('[data-member-id]')).toHaveText(['陈可可 · 已加入','孙杉 · 已加入']);await expect(popup).toHaveAttribute('data-control-size','lg');
 await expect(popup.locator('button,a')).toHaveCount(0);await page.keyboard.press('Escape');await expect(group.getByRole('button',{name:/复核成员/})).toBeFocused();
});

test('Card 保留零值内容槽、原生 section 属性及各公开部件主题',async({page})=>{
 await fixture(page,`const css=compileComponentTheme('card-probe',[
  {component:'card',part:'title',style:{color:'rgb(40, 70, 100)'}},
  {component:'card',part:'meta',style:{outlineColor:'rgb(40, 70, 100)'}}]);
 const cardRef=React.createRef();function App(){React.useLayoutEffect(()=>{window.cardNode=cardRef.current},[]);return <ThemeScope name="card-probe"><style>{css}</style><ControlSizeProvider size="sm">
  <Card ref={cardRef} id="public-card" data-record="C-7" title="发布记录" description="本周部署范围。" icon={0} badge={{label:'待复核'}} actions={0} children={0} footerMeta={0} footerActions={0} controlSize="lg"/>
 </ControlSizeProvider></ThemeScope>}`);
 const card=page.locator('#public-card');await expect(card).toHaveAttribute('data-record','C-7');await expect(card).toHaveAttribute('data-control-size','lg');
 expect(await card.evaluate(node=>node.tagName)).toBe('SECTION');
 await expect(card.locator('[data-xui-card-part="title"]')).toHaveText('发布记录');await expect(card.locator('[data-xui-card-part="title"]')).toHaveCSS('color','rgb(40, 70, 100)');
 for(const part of ['icon','actions','body','meta','footerActions'])await expect(card.locator(`[data-xui-card-part="${part}"]`)).toContainText('0');
 expect(await page.evaluate(()=>window.cardNode===document.querySelector('#public-card'))).toBe(true);
});

test('CardGroup 将 ref、原生属性、样式和尺寸落在集合根部并向卡片投影',async({page})=>{
 await fixture(page,`const css=compileComponentTheme('card-group-probe',[
  {component:'cardGroup',part:'root',style:{outlineColor:'rgb(50, 80, 110)'}},
  {component:'cardGroup',part:'item',style:{borderColor:'rgb(50, 80, 110)'}}]);
 const ref=React.createRef();function App(){React.useLayoutEffect(()=>{window.groupNode=ref.current},[]);return <ThemeScope name="card-group-probe"><style>{css}</style>
 <CardGroup ref={ref} id="review-cards" style={{marginTop:'7px'}} label="待复核记录" layout="document" rows={[{id:'R-1',title:'周报'}]} rowKey={row=>row.id} controlSize="lg"
   renderCard={row=>({title:row.title,children:0,controlSize:'sm'})}/>
 </ThemeScope>}`);
 const root=page.locator('#review-cards');await expect(root).toHaveAttribute('data-control-size','lg');
 await expect(root).toHaveCSS('margin-top','7px');await expect(root).toHaveCSS('outline-color','rgb(50, 80, 110)');
 await expect(root.locator('[data-xui-card-group-part="item"]')).toHaveCSS('border-color','rgb(50, 80, 110)');
 await expect(root.getByRole('region',{name:/待复核记录/})).toBeVisible();await expect(root.locator('.xui-card')).toHaveAttribute('data-control-size','sm');
 expect(await page.evaluate(()=>window.groupNode===document.querySelector('#review-cards'))).toBe(true);
});

test('ScrollArea 子部件继承最近尺寸、支持显式覆盖并保留原生滚动语义',async({page})=>{
 await fixture(page,`const css=compileComponentTheme('scroll-probe',[
  {component:'scrollArea',part:'root',style:{outlineColor:'rgb(60, 90, 120)'}},
  {component:'scrollArea',part:'content',style:{color:'rgb(60, 90, 120)'}}]);
 function App(){return <ThemeScope name="scroll-probe"><style>{css}</style><ScrollArea.Root id="scroll-root" data-owner="host" controlSize="sm">
  <ScrollArea.Viewport aria-label="发布记录" controlSize="lg" tabIndex={-1} style={{maxBlockSize:'5rem',overflow:'auto'}}>
   <ScrollArea.Content><div style={{minBlockSize:'20rem'}}>内容末项</div></ScrollArea.Content>
  </ScrollArea.Viewport></ScrollArea.Root></ThemeScope>}`);
 const root=page.locator('#scroll-root'),viewport=page.getByRole('region',{name:'发布记录',exact:true}),content=page.locator('[data-xui-scroll-area-part="content"]');
 await expect(root).toHaveAttribute('data-owner','host');await expect(root).toHaveAttribute('data-control-size','sm');await expect(root).toHaveCSS('outline-color','rgb(60, 90, 120)');
 await expect(viewport).toHaveAttribute('tabindex','-1');await expect(viewport).toHaveAttribute('data-control-size','lg');await expect(content).toHaveAttribute('data-control-size','lg');
 await expect(content).toHaveCSS('color','rgb(60, 90, 120)');await viewport.evaluate(node=>{node.scrollTop=node.scrollHeight});await expect.poll(()=>viewport.evaluate(node=>node.scrollTop)).toBeGreaterThan(0);await expect(content).toContainText('内容末项');
});

test('Toast Portal 继承 Provider 尺寸与主题，加入和关闭时不改变页面节点或几何',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await fixture(page,`const css=compileComponentTheme('toast-probe',[
  {component:'toast',part:'viewport',style:{outlineColor:'rgb(70, 100, 130)'}},
  {component:'toast',part:'title',style:{color:'rgb(70, 100, 130)'}}]);
 function Controls(){const queue=Toast.useToastManager();return <button type="button" onClick={()=>queue.add({title:'配置已保存',description:'本地确认。',timeout:-1})}>显示通知</button>}
 function App(){React.useLayoutEffect(()=>{window.anchorNode=document.querySelector('#anchor')},[]);return <ThemeScope name="toast-probe"><style>{css}</style>
  <Toast.Provider timeout={-1} controlSize="lg"><main id="stable-page"><p id="anchor">保留页面内容</p><Controls/></main><Toast.View labels={{region:'保存通知',close:'关闭保存通知'}}/></Toast.Provider>
 </ThemeScope>}`);
 const before=await page.locator('#anchor').boundingBox(),height=await page.evaluate(()=>document.documentElement.scrollHeight);
 await page.getByRole('button',{name:'显示通知',exact:true}).click();const viewport=page.getByRole('region',{name:'保存通知',exact:true}),notice=page.getByRole('status',{name:/配置已保存/});
 await expect(viewport).toHaveAttribute('data-control-size','lg');await expect(viewport).toHaveCSS('outline-color','rgb(70, 100, 130)');
 await expect(notice).toHaveAttribute('data-control-size','lg');await expect(notice).toHaveAttribute('role','status');await expect(notice.locator('[data-xui-toast-part="title"]')).toHaveCSS('color','rgb(70, 100, 130)');
 expect(await page.locator('#anchor').boundingBox()).toEqual(before);expect(await page.evaluate(()=>document.documentElement.scrollHeight)).toBe(height);
 await page.getByRole('button',{name:'关闭保存通知',exact:true}).click();await expect(notice).toHaveCount(0);
 expect(await page.locator('#anchor').boundingBox()).toEqual(before);expect(await page.evaluate(()=>document.documentElement.scrollHeight)).toBe(height);
 expect(await page.evaluate(()=>window.anchorNode===document.querySelector('#anchor'))).toBe(true);
});
