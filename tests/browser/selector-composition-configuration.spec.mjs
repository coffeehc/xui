import {test,expect} from '@playwright/test';
import {createFixture} from './in-memory-fixture.mjs';
const fixture=createFixture(`import {Select} from '@coffeehc/xui-react/select';
 import {Combobox} from '@coffeehc/xui-react/combobox';
 import {GroupedCombobox} from '@coffeehc/xui-react/grouped-combobox';
 import {CommandPicker} from '@coffeehc/xui-react/command';
 import {ComplexSelector} from '@coffeehc/xui-react/selector';
 import {ThemeScope,ControlSizeProvider,compileComponentTheme} from '@coffeehc/xui-react/layout';`);

test('Select 部件、原生提交、受控拒绝与指定 Portal 共用局部主题尺寸',async({page})=>{
 await fixture(page,`const items=[{value:'a',label:'林澄'},{value:'b',label:'陈可'}],css=compileComponentTheme('selector',[
 {component:'select',part:'control',size:'lg',style:{outlineColor:'rgb(16, 48, 80)'}},
 {component:'select',part:'popup',style:{borderColor:'rgb(16, 48, 80)'}},
 {component:'select',part:'item',state:'selected',style:{color:'rgb(16, 48, 80)'}}]);
 function App(){const [value,setValue]=React.useState('a'),target=React.useRef(null);return <ThemeScope name="selector"><style>{css}</style><div ref={target} id="selector-target"/><ControlSizeProvider size="sm"><form><Select.Root items={items} value={value} onValueChange={next=>{window.requests=(window.requests||0)+1;if(window.accept)setValue(next);}} name="owner" controlSize="lg"><Select.Trigger aria-label="负责人"><Select.Value/><Select.Icon aria-hidden>⌄</Select.Icon></Select.Trigger><Select.Content portalProps={{container:target}}><Select.Group><Select.GroupLabel>成员</Select.GroupLabel><Select.List>{items.map(item=><Select.Item key={item.value} value={item.value}><Select.ItemText>{item.label}</Select.ItemText><Select.ItemIndicator aria-hidden>✓</Select.ItemIndicator></Select.Item>)}</Select.List></Select.Group></Select.Content></Select.Root></form></ControlSizeProvider></ThemeScope>}`);
 const trigger=page.getByRole('combobox',{name:'负责人',exact:true});await expect(trigger).toHaveAttribute('data-control-size','lg');await expect(trigger).toHaveCSS('outline-color','rgb(16, 48, 80)');
 await trigger.click();const popup=page.locator('#selector-target [data-xui-component="select"][data-xui-part="popup"]');await expect(popup).toBeVisible();await expect(popup).toHaveAttribute('data-xui-theme','selector');await expect(popup).toHaveAttribute('data-control-size','lg');await expect(popup).toHaveCSS('border-color','rgb(16, 48, 80)');
 await expect(popup.getByRole('option',{name:'林澄',exact:true})).toHaveCSS('color','rgb(16, 48, 80)');
 await popup.getByRole('option',{name:'陈可',exact:true}).click();await expect.poll(()=>page.evaluate(()=>window.requests)).toBe(1);expect(await page.locator('form').evaluate(node=>new FormData(node).get('owner'))).toBe('a');await expect(trigger).toHaveText(/林澄/);
 await page.evaluate(()=>window.accept=true);await trigger.click();await page.getByRole('option',{name:'陈可',exact:true}).click();expect(await page.locator('form').evaluate(node=>new FormData(node).get('owner'))).toBe('b');await expect(trigger).toBeFocused();
});

test('Combobox 输入显式尺寸与根尺寸分工，候选高亮及确认值不因拒绝而漂移',async({page})=>{
 await fixture(page,`const items=['a','b'],name=value=>value==='a'?'林澄':'陈可',css=compileComponentTheme('combo',[
 {component:'combobox',part:'item',state:'active',style:{color:'rgb(30, 70, 110)'}},
 {component:'combobox',part:'item',state:'selected',style:{fontWeight:'700'}}]);
 function App(){return <ThemeScope name="combo"><style>{css}</style><form><Combobox.Root items={items} value="a" itemToStringLabel={name} name="member" controlSize="lg" onValueChange={value=>{window.requested=value}}><Combobox.Input aria-label="成员" controlSize="sm"/><Combobox.Content><Combobox.Empty>无匹配</Combobox.Empty><Combobox.List>{item=><Combobox.Item value={item} key={item}>{name(item)}<Combobox.ItemIndicator aria-hidden>✓</Combobox.ItemIndicator></Combobox.Item>}</Combobox.List></Combobox.Content></Combobox.Root></form></ThemeScope>}`);
 const input=page.getByRole('combobox',{name:'成员',exact:true});await expect(input).toHaveAttribute('data-control-size','sm');await input.click();await input.press('ArrowDown');
 const popup=page.locator('[data-xui-combobox-part="popup"]');await expect(popup).toHaveAttribute('data-control-size','lg');await expect(popup).toHaveAttribute('data-xui-theme','combo');
 const active=popup.locator('[data-highlighted]');await expect(active).toHaveCount(1);await expect(active).toHaveCSS('color','rgb(30, 70, 110)');
 await popup.getByRole('option',{name:'陈可',exact:true}).click();expect(await page.evaluate(()=>window.requested)).toBe('b');expect(await page.locator('form').evaluate(node=>new FormData(node).get('member'))).toBe('a');
});

test('分组自定义内容保留规范名称，分组折叠不选择候选，禁用身份仍受保护',async({page})=>{
 await fixture(page,`function App(){const [open,setOpen]=React.useState(true),[value,setValue]=React.useState(null),[query,setQuery]=React.useState('');return <GroupedCombobox label="分组成员" groups={[{id:'g',label:'复核组',open,items:[{id:'a',label:'林澄'},{id:'locked',label:'历史成员',disabled:true}]}]} value={value} inputValue={query} onInputValueChange={setQuery} onValueChange={next=>{window.selected=next;setValue(next);}} onGroupOpenChange={(_id,next)=>setOpen(next)} controlSize="lg" renderItem={item=><strong>{item.label} / 候选</strong>} renderGroupLabel={group=><em>{group.label}</em>}/>}`);
 const input=page.getByRole('combobox',{name:'分组成员',exact:true});await expect(input).toHaveAttribute('data-control-size','lg');await expect(page.getByRole('option',{name:'林澄',exact:true})).toContainText('林澄 / 候选');
 await input.fill('原始查询');await input.press('ArrowDown');const toggle=page.getByRole('button',{name:'复核组',exact:true});await toggle.focus();await toggle.press('Enter');await expect(toggle).toHaveAttribute('aria-expanded','false');expect(await page.evaluate(()=>window.selected)).toBeUndefined();await expect(input).toHaveValue('原始查询');
 await toggle.press('Enter');await page.getByRole('option',{name:'林澄',exact:true}).click();expect(await page.evaluate(()=>window.selected)).toBe('a');await expect(input).toHaveValue('原始查询');await expect(page.getByRole('option',{name:'历史成员',exact:true})).toHaveAttribute('aria-disabled','true');
});

test('命令选择支持宿主过滤和未知身份，IME 与只读不触发动作',async({page})=>{
 await fixture(page,`function App(){const [readOnly,setReadOnly]=React.useState(false);return <><button onClick={()=>setReadOnly(true)}>锁定命令</button><CommandPicker label="快捷动作" mode="action" items={[{id:'a',label:'分配',keywords:'assign'}]} filterItem={null} onAction={id=>window.action=id} readOnly={readOnly} renderItem={item=><strong>{item.label}操作</strong>}/><CommandPicker label="已选人员" mode="multiple" items={[]} value={['legacy']} onValueChange={next=>window.change=next} readOnly selectedLabel="保留身份" renderSelected={id=><strong>{id}</strong>}/></>}`);
 const input=page.getByRole('combobox',{name:'快捷动作',exact:true});await input.fill('无匹配原文');await expect(page.getByRole('option',{name:'分配',exact:true})).toBeVisible();await input.press('ArrowDown');
 await input.evaluate(node=>node.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',isComposing:true,bubbles:true,cancelable:true})));expect(await page.evaluate(()=>window.action)).toBeUndefined();
 await page.getByRole('button',{name:'锁定命令',exact:true}).click();await input.press('Enter');expect(await page.evaluate(()=>window.action)).toBeUndefined();await expect(input).toHaveAttribute('readonly','');
 await expect(page.getByRole('button',{name:'移除 legacy',exact:true})).toBeDisabled();await expect(page.getByLabel('保留身份')).toContainText('legacy');
});

test('只读选择器保留表单值，必填空组合选择器阻止提交，禁用后排除提交',async({page})=>{
 await fixture(page,`function App(){const [disabled,setDisabled]=React.useState(false);return <><button onClick={()=>setDisabled(!disabled)}>切换禁用</button><form id="record"><Select.Root value="a" name="select" readOnly disabled={disabled}><Select.Trigger aria-label="固定选项"><Select.Value/></Select.Trigger></Select.Root><Combobox.Root value="a" name="combo" readOnly disabled={disabled}><Combobox.Input aria-label="固定成员"/></Combobox.Root></form><ComplexSelector label="组合负责人" value={null} name="complex" form="record" displayValue="未选" onValueChange={()=>window.changed=true} readOnly required disabled={disabled}>{()=>null}</ComplexSelector></>}`);
 const form=page.locator('form');expect(await form.evaluate(node=>Object.fromEntries(new FormData(node)))).toEqual({select:'a',combo:'a',complex:''});expect(await form.evaluate(node=>node.checkValidity())).toBe(false);
 await expect(page.getByRole('button',{name:'组合负责人',exact:true})).toBeDisabled();expect(await page.evaluate(()=>window.changed)).toBeUndefined();
 await page.getByRole('button',{name:'切换禁用'}).click();expect(await form.evaluate(node=>Object.fromEntries(new FormData(node)))).toEqual({});expect(await form.evaluate(node=>node.checkValidity())).toBe(true);
});

for(const width of [390,1280])test(`同一记录在 ${width}px 完成选择、主题尺寸切换和分配通知`,async({page},info)=>{
 const errors=[];page.on('pageerror',error=>errors.push(error.message));await page.setViewportSize({width,height:900});await page.emulateMedia({colorScheme:width===390?'dark':'light',reducedMotion:'reduce'});await page.addInitScript(()=>sessionStorage.setItem('ui.theme.mode','system'));
 await page.goto('/foundations-v5-react/?forms');await page.getByRole('button',{name:'查询记录',exact:true}).click();await page.getByRole('button',{name:'日报规则',exact:true}).click();await page.getByRole('button',{name:'编辑配置',exact:true}).click();
 const assignment=page.locator('[data-xui-card-part="root"]').filter({has:page.getByRole('heading',{name:'复核分配',exact:true})}),name=page.getByRole('textbox',{name:'记录名称',exact:true});
 await expect(assignment).toBeVisible();await name.fill('分配验收记录');const owner=assignment.getByRole('combobox',{name:'首席复核人',exact:true});await owner.click();const popup=page.locator('[data-xui-component="select"][data-xui-part="popup"]');await expect(popup).toBeVisible();await popup.getByRole('option',{name:'陈可',exact:true}).click();await expect(assignment).toContainText('首席复核人：陈可');
 await assignment.getByRole('button',{name:'分配尺寸 宽松',exact:true}).click();await expect(owner).toHaveAttribute('data-control-size','lg');await assignment.getByRole('checkbox',{name:'分配主题',exact:true}).uncheck();await assignment.getByRole('checkbox',{name:'只读分配',exact:true}).check();await expect(owner).toHaveAttribute('aria-readonly','true');await expect(name).toHaveValue('分配验收记录');
 await assignment.getByRole('checkbox',{name:'只读分配',exact:true}).uncheck();const notice=assignment.getByRole('button',{name:'检查分配草稿',exact:true});await notice.click();const toast=page.getByRole('status').filter({hasText:'分配已更新'});await expect(toast).toBeVisible();await expect(toast).toHaveAttribute('data-xui-theme','assignment-default');await expect(toast).toHaveAttribute('data-control-size','lg');await expect(toast).toBeHidden({timeout:5000});await expect(name).toHaveValue('分配验收记录');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);expect(errors).toEqual([]);await assignment.getByRole('heading',{name:'复核分配',exact:true}).scrollIntoViewIfNeeded();await page.screenshot({path:info.outputPath(`record-assignment-fields-${width}.png`)});
 await assignment.getByRole('region',{name:'当前复核成员',exact:true}).scrollIntoViewIfNeeded();await page.screenshot({path:info.outputPath(`record-assignment-members-${width}.png`)});
 await expect(page.getByLabel('列表读取次数')).toHaveText('1');const save=page.getByRole('button',{name:'保存配置',exact:true});await save.click();await expect(name).toHaveAccessibleDescription(/保存失败/);await expect(name).toHaveValue('分配验收记录');
 const payload=await page.getByLabel('最近保存载荷').textContent();expect(JSON.parse(payload).reviewers).toEqual(['chen','lin','former']);await save.click();await expect(page.getByRole('dialog',{name:'记录详情',exact:true})).toBeHidden();await expect(page.getByRole('button',{name:'分配验收记录',exact:true})).toBeVisible();await expect(page.getByLabel('列表读取次数')).toHaveText('1');expect(errors).toEqual([]);
});
