import {test,expect} from '@playwright/test';
import {createFixture} from './in-memory-fixture.mjs';
const fixture=createFixture(`import {DataTable} from '@coffeehc/xui-react/data-table';
 import {ContextMenu} from '@coffeehc/xui-react/context-menu';
 import {CheckboxGroup} from '@coffeehc/xui-react/choice-group';
 import {TableActions} from '@coffeehc/xui-react/table';
 import {Menu} from '@coffeehc/xui-react/menu';import {List} from '@coffeehc/xui-react/lists';
 import {Item} from '@coffeehc/xui-react/display';import {Button} from '@coffeehc/xui-react/button';
 import {ThemeScope,compileComponentTheme} from '@coffeehc/xui-react/layout';`,['critical.css','floating.css','workspace-tools.css','table-resize.css']);

test('排序仅提出三态变更；宿主拒绝时表头和行序不变，禁用时不触发',async({page})=>{
 await fixture(page,`window.accept=false;function App(){const [sort,setSort]=React.useState(null),[disabled,setDisabled]=React.useState(false);return <><DataTable label="记录" rows={[{id:0,name:'乙'},{id:2,name:'甲'}]} columns={[{id:'name',header:'名称',sortable:true,cell:row=>row.name}]} rowKey={row=>row.id} disabled={disabled} sorting={{value:sort,onValueChange:next=>{window.requested=next;if(window.accept)setSort(next);}}}/><Button onClick={()=>setDisabled(true)}>禁用</Button></>}`);
 const header=page.getByRole('columnheader',{name:'名称'}),sort=page.getByRole('button',{name:'名称',exact:true});
 await sort.click();await expect(header).toHaveAttribute('aria-sort','none');expect(await page.evaluate(()=>window.requested)).toEqual({columnId:'name',direction:'ascending'});
 await page.evaluate(()=>window.accept=true);await sort.click();await expect(header).toHaveAttribute('aria-sort','ascending');
 await expect(page.locator('tbody tr').first()).toContainText('乙');await sort.click();await expect(header).toHaveAttribute('aria-sort','descending');
 await sort.click();await expect(header).toHaveAttribute('aria-sort','none');await page.getByRole('button',{name:'禁用',exact:true}).click();await expect(sort).toBeDisabled();
});

test('选择跨页保留数字零和未知身份，全选跳过不可选行，拒绝变更不产生本地选择',async({page})=>{
 await fixture(page,`window.accept=false;function App(){const [value,setValue]=React.useState(['old']),[page,setPage]=React.useState(0);return <><DataTable label="记录" rows={page?[{id:2},{id:3}]:[{id:0},{id:1}]} columns={[{id:'id',header:'编号',cell:row=>row.id}]} rowKey={row=>row.id} selection={{value,rowLabel:row=>'选择 '+row.id,selectAllLabel:'当前页',isRowSelectable:row=>row.id!==1,onValueChange:(next,details)=>{window.selection=next;window.details=details;if(window.accept)setValue(next);}}}/><Button onClick={()=>setPage(value=>1-value)}>切页</Button><output>{JSON.stringify(value)}</output></>}`);
 const all=page.getByRole('checkbox',{name:'当前页',exact:true});await all.click();await expect(all).not.toBeChecked();await expect(page.getByRole('checkbox',{name:'选择 0',exact:true})).not.toBeChecked();
 await page.evaluate(()=>window.accept=true);await all.check();await expect(all).toBeChecked();await expect(page.getByRole('checkbox',{name:'选择 1',exact:true})).toBeDisabled();
 expect(await page.evaluate(()=>window.selection)).toEqual(['old',0]);
 await page.getByRole('button',{name:'切页'}).click();await page.getByRole('checkbox',{name:'选择 2',exact:true}).check();await expect(all).toHaveJSProperty('indeterminate',true);
 await all.check();expect(await page.evaluate(()=>window.selection)).toEqual(['old',0,2,3]);await all.uncheck();expect(await page.evaluate(()=>window.selection)).toEqual(['old',0]);
 await page.getByRole('button',{name:'切页'}).click();await expect(page.getByRole('checkbox',{name:'选择 0',exact:true})).toBeChecked();
});

test('列显隐与顺序保留稳定记录节点，正文与表头可分别对齐并截断长文本',async({page})=>{
 await page.setViewportSize({width:390,height:800});
 await fixture(page,`function App(){const [order,setOrder]=React.useState([]),[show,setShow]=React.useState(true);return <><DataTable label="记录" rows={[{id:'a'}]} rowKey={row=>row.id} columnOrder={order} columnVisibility={{other:show}} columns={[{id:'name',header:'名称',align:'end',headerAlign:'center',overflow:'ellipsis',width:160,cell:()=> <input aria-label="草稿" defaultValue="保留"/>},{id:'other',header:'其他',width:180,cell:()=> '长中文'.repeat(40)}]}/><Button onClick={()=>{setOrder(['other','name']);setShow(false);}}>调整列</Button></>}`);
 const draft=page.getByRole('textbox',{name:'草稿'});await draft.fill('未保存');await draft.evaluate(node=>window.original=node);
 await page.getByRole('button',{name:'调整列'}).click();expect(await draft.evaluate(node=>node===window.original)).toBe(true);await expect(draft).toHaveValue('未保存');
 await expect(page.getByRole('columnheader',{name:'其他'})).toHaveCount(0);await expect(page.getByRole('columnheader',{name:'名称'})).toHaveCSS('text-align','center');await expect(page.locator('tbody td')).toHaveCSS('text-align','end');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('配置式勾选与单选遵循宿主确认，读屏名称与说明独立且快捷键只作提示',async({page})=>{
 await fixture(page,`window.accept=false;function App(){const [checked,setChecked]=React.useState(false),[value,setValue]=React.useState('a');return <Menu.View trigger={<Button>显示设置</Button>} config={{items:[{kind:'checkbox',id:'id with space',label:'显示编号',description:'技术标识说明',shortcut:'⌘ K',actionId:'toggle',checked},{kind:'radio-group',id:'order',label:'顺序',value,items:[{kind:'radio',id:'a',label:'名称在前',value:'a',actionId:'order'},{kind:'radio',id:'b',label:'状态在前',value:'b',actionId:'order'}]}]}} onAction={event=>{window.change={checked:event.checked,value:event.value};if(window.accept){if(event.actionId==='toggle')setChecked(event.checked);else setValue(event.value);}}}/>}`);
 await page.getByRole('button',{name:'显示设置'}).click();const checkbox=page.getByRole('menuitemcheckbox',{name:'显示编号',exact:true});
 await expect(checkbox).toHaveAccessibleDescription('技术标识说明');await expect(checkbox).toContainText('⌘ K');await checkbox.click();await expect(checkbox).toHaveAttribute('aria-checked','false');
 await page.evaluate(()=>window.accept=true);await checkbox.click();await expect(checkbox).toHaveAttribute('aria-checked','true');await expect(page.getByRole('menu')).toBeVisible();
 const radio=page.getByRole('menuitemradio',{name:'状态在前',exact:true});await radio.click();await expect(radio).toHaveAttribute('aria-checked','true');await expect(page.getByRole('menuitemradio',{name:'名称在前',exact:true})).toHaveAttribute('aria-checked','false');
 await page.keyboard.press('Escape');await expect(page.getByRole('button',{name:'显示设置'})).toBeFocused();
});

test('菜单的标签、说明和提示通过同一主题作用域进入 Portal',async({page})=>{
 await fixture(page,`const css=compileComponentTheme('records',[{component:'menu',part:'description',style:{color:'rgb(100, 110, 120)'}},{component:'menu',part:'shortcut',style:{fontWeight:600}}]);function App(){return <ThemeScope name="records"><style>{css}</style><Menu.View trigger={<Button>菜单</Button>} config={{items:[{id:'item',kind:'item',label:'查看详情',description:'记录详情',shortcut:'Enter',actionId:'open'}]}}/></ThemeScope>}`);
 await page.getByRole('button',{name:'菜单',exact:true}).click();await expect(page.getByText('记录详情',{exact:true})).toHaveCSS('color','rgb(100, 110, 120)');await expect(page.getByText('Enter',{exact:true})).toHaveCSS('font-weight','600');
});

test('列表禁用正式操作和链接，嵌套可用条目不继承外层禁用',async({page})=>{
 await fixture(page,`function App(){return <List.Root aria-label="记录"><List.Item disabled selected expanded><Item title={<List.Action onClick={()=>window.clicked=true}>禁用操作</List.Action>} actions={<List.Link href="#changed" onClick={()=>window.clicked=true}>禁用链接</List.Link>}/><List.Root><List.Item><List.Action onClick={()=>window.nested=true}>嵌套操作</List.Action></List.Item></List.Root></List.Item></List.Root>}`);
 await expect(page.getByRole('button',{name:'禁用操作'})).toBeDisabled();const link=page.getByText('禁用链接',{exact:true});await expect(link).toHaveAttribute('aria-disabled','true');await expect(link).not.toHaveAttribute('href');
 await link.evaluate(node=>{node.click();node.dispatchEvent(new MouseEvent('auxclick',{bubbles:true,cancelable:true,button:1}));});expect(await page.evaluate(()=>window.clicked)).toBeUndefined();
 await page.getByRole('button',{name:'嵌套操作'}).click();expect(await page.evaluate(()=>window.nested)).toBe(true);
});

test('截断与不换行各守当前列宽，RTL 对齐使用逻辑方向并保留全文',async({page})=>{
 await page.setViewportSize({width:390,height:800});
 await fixture(page,`function App(){return <div dir="rtl"><DataTable label="记录" rows={[{id:'a'}]} rowKey={row=>row.id} columns={[{id:'name',header:'名称',width:160,align:'end',overflow:'ellipsis',cell:()=> '这是需要通过详情读取的完整长中文内容'.repeat(8)},{id:'id',header:'编号',width:180,overflow:'nowrap',cell:()=> 'CFG-Long-Identifier'}]}/></div>}`);
 const text=page.locator('.xui-table-cell-ellipsis');await expect(text).toHaveCSS('text-overflow','ellipsis');await expect(text).toHaveCSS('white-space','nowrap');
 expect(await text.evaluate(node=>node.scrollWidth>node.clientWidth)).toBe(true);await expect(text).toContainText('这是需要通过详情读取的完整长中文内容');
 await expect(page.locator('td').first()).toHaveCSS('text-align','end');await expect(page.locator('td').last()).toHaveCSS('white-space','nowrap');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('选择列与交互列宽组合时保持窄轨道，列宽键盘操作只改变数据列',async({page})=>{
 await page.setViewportSize({width:390,height:800});
 await fixture(page,`function App(){return <DataTable label="记录" rows={[{id:0}]} rowKey={row=>row.id} columnSizing={{}} columns={[{id:'name',header:'名称',width:320,cell:()=> '甲'},{id:'id',header:'编号',width:320,cell:row=>row.id}]} selection={{value:[],onValueChange:()=>{},selectAllLabel:'本页',rowLabel:row=>'选择 '+row.id}}/>}`);
 const header=page.locator('th').first();expect((await header.boundingBox()).width).toBeLessThan(80);
 const handle=page.getByRole('separator',{name:'Resize 名称'});await handle.focus();const before=Number(await handle.getAttribute('aria-valuenow'));await page.keyboard.press('ArrowRight');
 await expect.poll(async()=>Number(await handle.getAttribute('aria-valuenow'))).toBeGreaterThan(before);
 expect((await header.boundingBox()).width).toBeLessThan(80);
});

test('带图标的行操作按真实宽度收纳，菜单说明与提示不污染操作名称',async({page})=>{
 await fixture(page,`function App(){return <div style={{width:120}}><TableActions overflow={{label:'更多',strategy:'fit'}} items={[{id:'open',label:'查看记录详情',icon:<svg viewBox="0 0 20 20"><path d="M2 2h16v16H2z"/></svg>,description:'保留记录上下文',shortcut:'详情',placement:'auto',onAction:()=>window.opened=true},{id:'other',label:'执行其他操作',placement:'auto',onAction:()=>{}}]}/></div>}`);
 await page.getByRole('button',{name:'更多',exact:true}).click();const item=page.getByRole('menuitem',{name:'查看记录详情',exact:true});await expect(item).toHaveAccessibleDescription('保留记录上下文');await expect(item).toContainText('详情');await item.click();expect(await page.evaluate(()=>window.opened)).toBe(true);
});

test('宿主拒绝当前页全选时保留原生半选状态，普通多选组遵循同一约定',async({page})=>{
 await fixture(page,`function App(){return <><DataTable label="记录" rows={[{id:0},{id:2}]} rowKey={row=>row.id} columns={[{id:'id',header:'编号',cell:row=>row.id}]} selection={{value:[0],onValueChange:()=>{},selectAllLabel:'本页全选',rowLabel:row=>'选择 '+row.id}}/><CheckboxGroup legend="普通选择" options={[{key:'a',label:'甲'},{key:'b',label:'乙'}]} value={['a']} onValueChange={()=>{}} selectAll="组选项全选"/></>}`);
 for(const name of ['本页全选','组选项全选']){const input=page.getByRole('checkbox',{name,exact:true});await expect(input).toHaveJSProperty('indeterminate',true);await input.click();await expect(input).toHaveJSProperty('indeterminate',true);await expect(input).not.toBeChecked();}
});

test('上下文菜单长按打开键只通知一次，关闭后仍可重新打开',async({page})=>{
 await fixture(page,`window.changes=[];function App(){return <ContextMenu.Root onOpenChange={next=>window.changes.push(next)}><ContextMenu.Trigger render={<button/>}>记录菜单</ContextMenu.Trigger><ContextMenu.Content><ContextMenu.Item>查看记录</ContextMenu.Item></ContextMenu.Content></ContextMenu.Root>}`);
 const trigger=page.getByRole('button',{name:'记录菜单',exact:true});await trigger.focus();await page.keyboard.down('ContextMenu');await page.keyboard.down('ContextMenu');await page.keyboard.down('ContextMenu');await page.keyboard.up('ContextMenu');
 await expect(page.getByRole('menu')).toBeVisible();await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));expect(await page.evaluate(()=>window.changes)).toEqual([true]);
 await page.keyboard.press('Escape');await expect(trigger).toBeFocused();await trigger.press('Shift+F10');await expect(page.getByRole('menuitem',{name:'查看记录',exact:true})).toBeVisible();expect(await page.evaluate(()=>window.changes)).toEqual([true,false,true]);
});
