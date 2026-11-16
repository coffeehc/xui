import {test,expect} from '@playwright/test';
import {createFixture} from './in-memory-fixture.mjs';
const fixture=createFixture(`
import {ThemeScope,ControlSizeProvider,compileComponentTheme} from '@coffeehc/xui-react/layout';
import {Kanban,NotificationCenter} from '@coffeehc/xui-react/work-queue';
import {SortableList} from '@coffeehc/xui-react/arrange';
import {SwipeActions,SnapPaging} from '@coffeehc/xui-react/mobile-navigation';
import {ImageCompare,SignaturePad} from '@coffeehc/xui-react/creative-media';
import {FileCard} from '@coffeehc/xui-react/content-display';
import {AlertDialog} from '@coffeehc/xui-react/alert-dialog';
import {Carousel} from '@coffeehc/xui-react/carousel';
`);

test('只读开关作用于现有组件实例，所有编辑入口都保持原始宿主值',async({page})=>{
 await fixture(page,`
 window.proof={moves:[],sorts:[],actions:0,pages:[],compare:[],strokes:[],removes:0};
 const rows=[{id:'a',title:'甲',col:'todo'},{id:'b',title:'乙',col:'todo'}];
 function App(){const [locked,setLocked]=React.useState(true);return <main><button onClick={()=>setLocked(!locked)}>切换锁定</button>
 <Kanban label="任务" columns={[{id:'todo',title:'待办'},{id:'done',title:'完成'}]} items={rows} itemKey={r=>r.id} getColumnId={r=>r.col} renderItem={r=>r.title} onMove={(...args)=>window.proof.moves.push(args)} readOnly={locked}/>
 <SortableList label="顺序" items={rows} itemKey={r=>r.id} renderItem={r=>r.title} onValueChange={r=>window.proof.sorts.push(r.map(r=>r.id))} readOnly={locked}/>
 <SwipeActions label="记录" actions={[{id:'remove',label:'删除记录',onAction:()=>window.proof.actions++}]} readOnly={locked}>正文</SwipeActions>
 <SnapPaging label="分页" items={[{id:'one',label:'甲页',content:'甲'},{id:'two',label:'乙页',content:'乙'}]} value={0} onValueChange={n=>window.proof.pages.push(n)} readOnly={locked}/>
 <ImageCompare label="对比" before={{src:'/media-colors.svg',alt:'前'}} after={{src:'/media-colors.svg',alt:'后'}} value={20} onValueChange={n=>window.proof.compare.push(n)} readOnly={locked}/>
 <SignaturePad label="签名" value={[]} onValueChange={v=>window.proof.strokes.push(v)} readOnly={locked}/>
 <FileCard name="附件" onRemove={()=>window.proof.removes++} readOnly={locked}/></main>;}
 `);
 const select=page.getByRole('combobox',{name:'任务 a 移动到'});await expect(select).toBeDisabled();
 await expect(page.getByRole('button',{name:'顺序 第 1 项下移'})).toBeDisabled();
 await page.getByRole('button',{name:'记录 操作',exact:true}).click();await expect(page.getByRole('button',{name:'删除记录'})).toBeDisabled();
 const viewport=page.locator('[data-xui-snap-paging-part="viewport"]');await viewport.press('ArrowRight');
 const signature=page.locator('[data-xui-signature-pad-part="surface"]');await expect(signature).toHaveAccessibleName('签名');await signature.press('Enter');await signature.press('ArrowRight');await signature.press('Enter');
 await expect(page.getByRole('button',{name:'移除附件 附件'})).toBeDisabled();
 expect(await page.evaluate(()=>window.proof)).toEqual({moves:[],sorts:[],actions:0,pages:[],compare:[],strokes:[],removes:0});
 const node=await select.elementHandle();await page.getByRole('button',{name:'切换锁定'}).click();expect(await select.evaluate((el,original)=>el===original,node)).toBe(true);
 await select.selectOption('done');await expect(select).toHaveValue('todo');
 await page.getByRole('button',{name:'顺序 第 1 项下移'}).click();await page.getByRole('button',{name:'删除记录'}).click();
 await viewport.press('ArrowRight');await expect(viewport).toHaveJSProperty('scrollLeft',0);
 await signature.press('Enter');await signature.press('ArrowRight');await signature.press('Enter');
 await page.getByRole('button',{name:'移除附件 附件'}).click();
 expect(await page.evaluate(()=>window.proof)).toMatchObject({moves:[['a','done']],sorts:[['b','a']],actions:1,pages:[1],removes:1});expect((await page.evaluate(()=>window.proof.strokes)).length).toBe(1);
});

test('通知主题随 Portal、实时文案与只读切换保持同一消息身份',async({page},info)=>{
 await fixture(page,`
 const css=compileComponentTheme('messages',[{component:'notificationCenter',part:'title',style:{textDecoration:'underline'}}]);window.reads=[];
 function App(){const [locked,setLocked]=React.useState(true);return <ThemeScope name="messages"><style>{css}</style><ControlSizeProvider size="lg"><button onClick={()=>setLocked(!locked)}>切换只读</button><NotificationCenter label="消息" items={[{id:'a',title:'待办',description:0,time:0,href:'#todo'}]} onRead={id=>window.reads.push(id)} readOnly={locked} renderTrigger={count=><span aria-hidden="true">! {count}</span>} labels={{markRead:'Read',unread:'New'}}/></ControlSizeProvider></ThemeScope>;}
 `);
 await page.getByRole('button',{name:'消息（New 1）'}).click();
 const title=page.locator('[data-xui-notification-center-part="title"]');await expect(title).toHaveCSS('text-decoration-line','underline');
 await info.attach('notification-theme.png',{body:await page.locator('[data-xui-notification-center-part="root"]').screenshot(),contentType:'image/png'});
 await expect(title).toHaveAttribute('data-control-size','lg');await expect(title.locator('xpath=ancestor::*[@data-xui-theme][1]')).toHaveAttribute('data-xui-theme','messages');
 await expect(page.getByRole('button',{name:'Read',exact:true})).toBeDisabled();await page.getByRole('link',{name:'待办'}).click();expect(await page.evaluate(()=>window.reads)).toEqual([]);
 await page.keyboard.press('Escape');await page.getByRole('button',{name:'切换只读'}).click();await page.getByRole('button',{name:'消息（New 1）'}).click();await page.getByRole('button',{name:'Read',exact:true}).click();expect(await page.evaluate(()=>window.reads)).toEqual(['a']);
 await expect(page.getByRole('article',{name:'待办'})).toBeFocused();
});

for(const [key,heading,part] of [['review','内容审核工作台','[data-xui-comment-part="author"]'],['assets','素材发布工作台','[data-xui-audio-player-part="caption"]'],['report','经营报表工作台','[data-xui-timestamp-part="root"]']])for(const width of [390,1280]){
 test(`${key} ${width}px: 呈现切换保留原记录与组件节点`,async({page})=>{
  await page.setViewportSize({width,height:900});await page.emulateMedia({colorScheme:width===390?'dark':'light',reducedMotion:'reduce'});
  await page.goto('/foundations-v5-react/?'+key+'&presentation');await expect(page.getByRole('heading',{name:heading,exact:true})).toBeVisible();
  const component=page.locator(part).first();await expect(component).toBeVisible();const original=await component.elementHandle();
  await page.getByRole('combobox',{name:'基础组件尺寸'}).click();await page.getByRole('option',{name:'大',exact:true}).click();await page.getByRole('checkbox',{name:'基础组件主题'}).uncheck();await page.getByRole('checkbox',{name:'基础组件主题'}).check();
  expect(await component.evaluate((node,before)=>node===before,original)).toBe(true);
  if(key!=='report')await expect(component).toHaveAttribute('data-control-size','lg');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 });
}


test('确认弹层的 popup 和 backdrop 接收声明位置的主题与显式尺寸，取消只回焦',async({page})=>{
 await fixture(page,`const css=compileComponentTheme('confirm',[{component:'dialog',part:'popup',style:{textDecoration:'underline'}},{component:'dialog',part:'backdrop',style:{opacity:0.8}}]);window.confirmed=0;function App(){return <ThemeScope name="confirm"><style>{css}</style><AlertDialog.Root><AlertDialog.Trigger>移除草稿</AlertDialog.Trigger><AlertDialog.Content controlSize="lg"><AlertDialog.Title>确认移除</AlertDialog.Title><AlertDialog.Body>草稿仍保留</AlertDialog.Body><AlertDialog.Footer><AlertDialog.Close>取消</AlertDialog.Close><button onClick={()=>window.confirmed++}>执行移除</button></AlertDialog.Footer></AlertDialog.Content></AlertDialog.Root></ThemeScope>;}`);
 const trigger=page.getByRole('button',{name:'移除草稿'});await trigger.click();const dialog=page.getByRole('alertdialog',{name:'确认移除'});
 await expect(dialog).toHaveAttribute('data-xui-dialog-part','popup');await expect(dialog).toHaveAttribute('data-xui-theme','confirm');await expect(dialog).toHaveAttribute('data-control-size','lg');await expect(dialog).toHaveCSS('text-decoration-line','underline');await expect(page.locator('[data-xui-dialog-part="backdrop"]')).toHaveCSS('opacity','0.8');
 await dialog.getByRole('button',{name:'取消',exact:true}).click();await expect(trigger).toBeFocused();expect(await page.evaluate(()=>window.confirmed)).toBe(0);
});


test('轮播的 current 主题读取原 Controller 确认值，拒绝与确认沿用相同节点',async({page})=>{
 await fixture(page,`const css=compileComponentTheme('slides',[{component:'carousel',part:'indicator',state:'current',style:{textDecoration:'underline'}}]);window.requests=[];window.accept=false;function App(){const [value,setValue]=React.useState('a');return <ThemeScope name="slides"><style>{css}</style><Carousel label="资料轮播" items={[{id:'a',label:'甲'},{id:'b',label:'乙'}]} itemKey={item=>item.id} renderItem={item=><button>{item.label}</button>} value={value} onValueChange={id=>{window.requests.push(id);if(window.accept)setValue(id);}}/></ThemeScope>;}`);
 const viewport=page.locator('[data-xui-carousel-part="viewport"]'),indicators=page.locator('[data-xui-carousel-part="indicator"]');
 await expect(indicators.first()).toHaveCSS('text-decoration-line','underline');await expect(page.getByRole('button',{name:'甲',exact:true})).toBeVisible();
 const original=await viewport.elementHandle();await viewport.press('ArrowRight');await expect.poll(()=>page.evaluate(()=>window.requests)).toEqual(['b']);await expect(indicators.first()).toHaveAttribute('data-current','true');
 await page.evaluate(()=>window.accept=true);await viewport.press('ArrowRight');await expect(page.getByRole('button',{name:'乙',exact:true})).toBeVisible();await expect(indicators.nth(1)).toHaveCSS('text-decoration-line','underline');
 await expect(page.locator('[data-carousel-id="a"]')).toHaveAttribute('inert','');expect(await viewport.evaluate((node,previous)=>node===previous,original)).toBe(true);
});
