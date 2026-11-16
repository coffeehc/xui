import {test,expect} from '@playwright/test';
import {createFixture} from './in-memory-fixture.mjs';
const fixture=createFixture(`import {DateRangeInput} from '@coffeehc/xui-react/date-fields';
 import {Calendar} from '@coffeehc/xui-react/calendar';import {Resizable} from '@coffeehc/xui-react/panels';
 import {TreeList} from '@coffeehc/xui-react/tree-list';import {Upload} from '@coffeehc/xui-react/upload';
 import {createUploadController} from '@coffeehc/xui-runtime/upload';import {Button} from '@coffeehc/xui-react/button';
 import {ThemeScope,compileComponentTheme} from '@coffeehc/xui-react/layout';`,['critical.css','floating.css','workspace-tools.css','collections.css']);

test('日期范围的手动输入与日历共用禁用端点，空校验文案不会绕过提交',async({page})=>{
 await fixture(page,`function App(){const [value,setValue]=React.useState({start:'2026-11-16',end:'2026-11-20'});return <form onSubmit={event=>{event.preventDefault();window.saved=true;}}><DateRangeInput label="期间" startName="from" endName="to" value={value} onValueChange={setValue} today="2026-11-16" isDateDisabled={date=>date==='2026-11-17'} labels={{unavailable:''}}/><Button type="submit">保存</Button></form>}`);
 const start=page.getByLabel('开始日期');await start.fill('2026-11-17');await expect(page.getByText('此日期不可选择',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'保存',exact:true}).click();expect(await page.evaluate(()=>window.saved)).toBeUndefined();expect(await start.evaluate(node=>node.validity.customError)).toBe(true);
 await page.getByRole('button',{name:'选择日期范围',exact:true}).click();await expect(page.getByRole('gridcell',{name:'2026-11-17',exact:true})).toHaveAttribute('aria-disabled','true');
 await page.keyboard.press('Escape');await start.fill('2026-11-18');await expect(page.getByText('此日期不可选择',{exact:true})).toHaveCount(0);await page.getByRole('button',{name:'保存',exact:true}).click();expect(await page.evaluate(()=>window.saved)).toBe(true);
});

test('只读无效范围仍阻止提交并保留 FormData，禁用后排除且优先首错',async({page})=>{
 await fixture(page,`function App(){const [disabled,setDisabled]=React.useState(false);return <><form aria-label="范围"><DateRangeInput label="期间" startName="from" endName="to" value={{start:'2026-11-20',end:'2026-11-16'}} onValueChange={()=>{}} readOnly disabled={disabled} labels={{reversed:'Reversed'}}/><DateRangeInput label="空范围" startName="empty-from" endName="empty-to" value={{start:null,end:null}} onValueChange={()=>{}} required readOnly disabled={disabled}/></form><Button onClick={()=>setDisabled(true)}>禁用</Button></>}`);
 const form=page.getByRole('form',{name:'范围'});expect(await form.evaluate(node=>node.checkValidity())).toBe(false);await expect(page.getByLabel('开始日期').first()).toBeFocused();
 expect(await form.evaluate(node=>Object.fromEntries(new FormData(node)))).toEqual({from:'2026-11-20',to:'2026-11-16','empty-from':'','empty-to':''});
 await page.getByRole('button',{name:'禁用',exact:true}).click();expect(await form.evaluate(node=>node.checkValidity())).toBe(true);expect(await form.evaluate(node=>Object.fromEntries(new FormData(node)))).toEqual({});
});

test('宿主拒绝日期变更时保留原值，周起始及富日期内容只改变呈现',async({page})=>{
 await fixture(page,`function App(){const [sunday,setSunday]=React.useState(false);return <><DateRangeInput label="期间" startName="from" endName="to" value={{start:'2026-11-16',end:'2026-11-20'}} onValueChange={next=>window.requested=next} today="2026-11-16" weekStartsOn={sunday?0:1} locale="en-US" calendarProps={{renderDay:day=><span>日期{day.date.slice(-2)}</span>}}/><Button onClick={()=>setSunday(true)}>周日起始</Button></>}`);
 await page.getByLabel('开始日期').fill('2026-11-18');await expect(page.getByLabel('开始日期')).toHaveValue('2026-11-16');
 await page.getByRole('button',{name:'选择日期范围',exact:true}).click();await expect(page.getByRole('columnheader').first()).toHaveText('Mon');
 const day=page.getByRole('gridcell',{name:'2026-11-18',exact:true});await expect(day).toHaveText('日期18');await day.click();await expect(page.getByLabel('开始日期')).toHaveValue('2026-11-16');
 await page.keyboard.press('Escape');await page.getByRole('button',{name:'周日起始'}).click();await page.getByRole('button',{name:'选择日期范围',exact:true}).click();await expect(page.getByRole('columnheader').first()).toHaveText('Sun');
});

test('日历 Popup 沿声明作用域匹配大小、端点与外月，主题切换保留输入节点',async({page})=>{
 await fixture(page,`const css=compileComponentTheme('plan',[{component:'calendar',part:'day',state:'endpoint',size:'sm',style:{fontWeight:600}},{component:'calendar',part:'day',state:'outside',style:{fontStyle:'italic'}}]);function App(){const [brand,setBrand]=React.useState(true);return <ThemeScope name={brand?'plan':'default'}><style>{css}</style><DateRangeInput label="期间" startName="from" endName="to" value={{start:'2026-11-16',end:'2026-11-20'}} onValueChange={()=>{}} today="2026-11-16" controlSize="sm"/><Button onClick={()=>setBrand(value=>!value)}>切换主题</Button></ThemeScope>}`);
 const input=page.getByLabel('开始日期');await input.evaluate(node=>window.original=node);await page.getByRole('button',{name:'选择日期范围',exact:true}).click();
 const day=page.getByRole('gridcell',{name:'2026-11-16',exact:true});await expect(day).toHaveCSS('font-weight','600');await expect(page.locator('[data-xui-calendar-part="day"][data-outside="true"]').first()).toHaveCSS('font-style','italic');
 await page.keyboard.press('Escape');await page.getByRole('button',{name:'切换主题'}).click();expect(await input.evaluate(node=>node===window.original)).toBe(true);await expect(input).toHaveValue('2026-11-16');
});

test('纵向步长与 RTL 横向键盘请求遵循受控拒绝，禁用把手退出 Tab',async({page})=>{
 await fixture(page,`window.accept=false;function App(){const [value,setValue]=React.useState(50),[vertical,setVertical]=React.useState(true),[disabled,setDisabled]=React.useState(false);return <div dir="rtl"><Resizable label="面板" value={value} onValueChange={next=>{window.next=next;if(window.accept)setValue(next);}} orientation={vertical?'vertical':'horizontal'} disabled={disabled} step={5} first="A" second="B" style={{height:300}}/><Button onClick={()=>setVertical(false)}>横向</Button><Button onClick={()=>setDisabled(true)}>锁定</Button></div>}`);
 const handle=page.getByRole('separator',{name:'面板'});await expect(handle).toHaveAttribute('aria-orientation','horizontal');await handle.focus();await page.keyboard.press('ArrowDown');expect(await page.evaluate(()=>window.next)).toBe(55);await expect(handle).toHaveAttribute('aria-valuenow','50');
 await page.evaluate(()=>window.accept=true);await page.keyboard.press('ArrowDown');await expect(handle).toHaveAttribute('aria-valuenow','55');await page.getByRole('button',{name:'横向'}).click();await expect(handle).toHaveAttribute('aria-orientation','vertical');await handle.focus();await page.keyboard.press('ArrowLeft');await expect(handle).toHaveAttribute('aria-valuenow','60');
 await page.getByRole('button',{name:'锁定'}).click();await expect(handle).toHaveAttribute('aria-disabled','true');await expect(handle).toHaveAttribute('tabindex','-1');
});

async function dragStart(page){const handle=page.getByRole('separator',{name:'面板'});const box=await handle.boundingBox();await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.mouse.move(box.x+box.width/2,box.y+box.height/2+70,{steps:4});return handle;}
const resizeBody=`function App(){const [disabled,setDisabled]=React.useState(false),[value,setValue]=React.useState(50),[shown,setShown]=React.useState(true);window.disable=()=>setDisabled(true);window.external=()=>setValue(70);window.unmount=()=>setShown(false);return <>{shown&&<Resizable label="面板" orientation="vertical" value={value} onValueChange={next=>{window.calls=(window.calls??0)+1;setValue(next);}} disabled={disabled} min={20} max={80} first="A" second="B" style={{height:400}}/>}</>}`;
test('拖动 Escape 与 pointercancel 恢复原比例，并释放后续移动',async({page})=>{
 await fixture(page,resizeBody);let handle=await dragStart(page);await expect.poll(async()=>Number(await handle.getAttribute('aria-valuenow'))).toBeGreaterThan(50);await page.keyboard.press('Escape');await expect(handle).toHaveAttribute('aria-valuenow','50');await page.mouse.up();
 handle=await dragStart(page);await page.evaluate(()=>window.dispatchEvent(new PointerEvent('pointercancel',{pointerId:1})));await expect(handle).toHaveAttribute('aria-valuenow','50');await page.mouse.up();
});
test('拖动中禁用或外部替换比例停止手势，卸载后不再通知',async({page})=>{
 await fixture(page,resizeBody);let handle=await dragStart(page);await page.evaluate(()=>window.disable());await expect(handle).toHaveAttribute('aria-disabled','true');const held=await handle.getAttribute('aria-valuenow');await page.mouse.move(200,350);await page.mouse.up();await expect(handle).toHaveAttribute('aria-valuenow',held);
 await fixture(page,resizeBody);handle=await dragStart(page);await page.evaluate(()=>window.external());await expect(handle).toHaveAttribute('aria-valuenow','70');await page.mouse.move(200,350);await page.mouse.up();await expect(handle).toHaveAttribute('aria-valuenow','70');
 await fixture(page,resizeBody);await dragStart(page);await page.evaluate(()=>window.unmount());await expect(page.getByRole('separator',{name:'面板'})).toHaveCount(0);const count=await page.evaluate(()=>window.calls);await page.mouse.move(200,370);await page.mouse.up();expect(await page.evaluate(()=>window.calls)).toBe(count);
});

test('树的选中和展开主题只命中本节点，方向键不会冒充选择',async({page})=>{
 await fixture(page,`const css=compileComponentTheme('tree',[{component:'treeList',part:'row',state:'selected',style:{fontWeight:600}},{component:'treeList',part:'toggle',state:'expanded',style:{color:'rgb(100, 110, 120)'}}]);function App(){const [value,setValue]=React.useState('a'),[expanded,setExpanded]=React.useState(['a']);return <ThemeScope name="tree"><style>{css}</style><TreeList label="目录" items={[{id:'a',label:'甲',children:[{id:'b',label:'乙'}]}]} selectedId={value} onSelect={setValue} expandedIds={expanded} onExpandedChange={setExpanded}/></ThemeScope>}`);
 const tree=page.getByRole('tree',{name:'目录'});await tree.focus();await page.keyboard.press('ArrowDown');await expect(page.getByRole('treeitem',{name:'甲',exact:true})).toHaveAttribute('aria-selected','true');await page.keyboard.press('Enter');await expect(page.getByRole('treeitem',{name:'乙',exact:true})).toHaveAttribute('aria-selected','true');
 await expect(page.locator('[data-xui-tree-part="row"][data-selected="true"]')).toHaveCSS('font-weight','600');await expect(page.locator('[data-xui-tree-part="toggle"][data-expanded="true"]')).toHaveCSS('color','rgb(100, 110, 120)');
});

test('上传主题覆盖无效反馈和只读状态，选择不触发写入且保留旧槽',async({page})=>{
 await fixture(page,`const css=compileComponentTheme('files',[{component:'upload',part:'file',state:'invalid',style:{fontWeight:600}},{component:'upload',part:'root',state:'readOnly',style:{opacity:0.5}}]);function App(){const [locked,setLocked]=React.useState(false);const owner=React.useMemo(()=>createUploadController({path:'/mock',accept:'.txt',multiple:true,service:{request(){window.requests=(window.requests??0)+1;return new Promise(()=>{});}}}),[]);React.useEffect(()=>()=>owner.destroy(),[owner]);return <ThemeScope name="files"><style>{css}</style><Upload label="附件" controller={owner} readOnly={locked}/><Button onClick={()=>setLocked(true)}>只读</Button></ThemeScope>}`);
 await page.locator('input[type=file]').setInputFiles({name:'bad.png',mimeType:'image/png',buffer:Buffer.from('bad')});await expect(page.getByText('不支持此文件类型',{exact:true})).toBeVisible();await expect(page.locator('[data-xui-upload-part="file"]')).toHaveCSS('font-weight','600');expect(await page.evaluate(()=>window.requests)).toBeUndefined();
 await expect(page.locator('[data-xui-upload-part="feedback"]')).toBeVisible();await expect(page.locator('[data-slot="fileActions"]')).toBeVisible();await page.getByRole('button',{name:'只读',exact:true}).click();await expect(page.locator('[data-xui-upload-part="root"]')).toHaveCSS('opacity','0.5');await expect(page.getByRole('button',{name:'移除 bad.png',exact:true})).toBeDisabled();
});

test('非受控分栏保留本地比例与原生 ref，方向变化沿用同一根节点',async({page})=>{
 await fixture(page,`function App(){const [vertical,setVertical]=React.useState(false);return <><Resizable ref={node=>{window.panel=node;}} label="面板" defaultValue={40} step={3} orientation={vertical?'vertical':'horizontal'} first="A" second="B" style={{height:300}}/><Button onClick={()=>setVertical(true)}>上下</Button></>}`);
 const handle=page.getByRole('separator',{name:'面板'});await page.evaluate(()=>window.firstPanel=window.panel);await handle.focus();await page.keyboard.press('ArrowRight');await expect(handle).toHaveAttribute('aria-valuenow','43');
 await page.getByRole('button',{name:'上下'}).click();await expect(handle).toHaveAttribute('aria-valuenow','43');await expect(handle).toHaveAttribute('aria-orientation','horizontal');expect(await page.evaluate(()=>window.panel===window.firstPanel)).toBe(true);
 await handle.focus();await page.keyboard.press('ArrowDown');await expect(handle).toHaveAttribute('aria-valuenow','46');
});
