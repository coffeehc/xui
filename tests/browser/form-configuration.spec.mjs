import {test,expect} from '@playwright/test';
import {createFixture} from './in-memory-fixture.mjs';

const fixture=createFixture(`import {Field,FormLayout,Input,SimpleSelect} from '@coffeehc/xui-react/forms';
  import {Tokenizer} from '@coffeehc/xui-react/tokenizer';
  import {JsonEditor} from '@coffeehc/xui-react/json-editor';
  import {KeyValueEditor} from '@coffeehc/xui-react/key-value-editor';
  import {Button} from '@coffeehc/xui-react/button';`,['critical.css','floating.css','configuration-tools.css']);

for(const width of [390,1280])test(`字段配置在 ${width}px 保持标签动作和正确的横向或纵向布局`,async({page})=>{
  await page.setViewportSize({width,height:900});
  await fixture(page,`function App(){return <FormLayout orientation="horizontal" labelWidth={160} labelAlign="end"><Field label="长中文字段名称" labelActions={<Button onClick={()=>window.help=true}>帮助</Button>}><Input id="field"/></Field><Field label="局部配置" orientation="vertical" labelAlign="start"><Input/></Field></FormLayout>}`);
  const field=page.locator('[data-xui-component="field"][data-xui-part="root"]').first();
  const input=page.getByRole('textbox',{name:'长中文字段名称'}),label=field.locator('label');
  const a=await label.boundingBox(),b=await input.boundingBox();
  if(width===1280)expect(b.x).toBeGreaterThan(a.x+a.width-1);else expect(b.y).toBeGreaterThan(a.y);
  await page.getByRole('button',{name:'帮助'}).click();expect(await page.evaluate(()=>window.help)).toBe(true);
  await expect(input).not.toBeFocused();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('富内容下拉保持原生值、标签和分组，只读切换关闭浮层并保留提交值',async({page})=>{
  await fixture(page,`function App(){const [value,setValue]=React.useState('a'),[locked,setLocked]=React.useState(false);return <form><Field label="状态"><SimpleSelect name="status" value={value} readOnly={locked} onChange={event=>setValue(event.target.value)} renderValue={items=><strong>{items.map(item=>'当前'+item.label).join(',')}</strong>} renderOption={item=><><strong>{item.label}</strong><span>完整说明</span></>}><optgroup label="可选"><option value="a">甲</option><option value="b">乙</option></optgroup></SimpleSelect></Field><Button onClick={()=>setLocked(true)}>锁定</Button></form>}`);
  const select=page.getByRole('combobox',{name:'状态'});await select.click();
  await expect(page.getByRole('group',{name:'可选'})).toBeVisible();await page.getByRole('option',{name:'乙',exact:true}).click();
  await expect(select).toHaveText('当前乙');expect(await page.locator('form').evaluate(node=>new FormData(node).get('status'))).toBe('b');
  await select.click();await page.getByRole('button',{name:'锁定'}).evaluate(node=>node.click());await expect(page.getByRole('listbox')).toHaveCount(0);
  await select.click();await page.keyboard.press('ArrowDown');await expect(page.getByRole('listbox')).toHaveCount(0);
  await expect(select).toHaveAttribute('aria-readonly','true');expect(await page.locator('form').evaluate(node=>new FormData(node).get('status'))).toBe('b');
});

test('受控查询与展开被宿主拒绝时保留事实，远程候选不再二次过滤，反馈保留已选身份',async({page})=>{
  await fixture(page,`window.accept=false;function App(){const [search,setSearch]=React.useState(''),[open,setOpen]=React.useState(false),[loading,setLoading]=React.useState(false);window.changeLoading=setLoading;return <form><Tokenizer id="owners" name="owners" label="负责人" value={['old']} onValueChange={()=>{}} options={[{value:'a',label:'甲'}]} emptyLabel="没有结果" removeLabel={label=>'移除'+label} searchValue={search} onSearchValueChange={value=>{window.requestedSearch=value;if(window.accept)setSearch(value);}} open={open} onOpenChange={next=>{if(window.accept)setOpen(next);}} filterOption={null} loading={loading} loadingLabel="候选读取中" feedback={loading?null:<span>候选已确认</span>} footer={<span>保留历史身份</span>}/><Button onClick={()=>setOpen(true)}>打开</Button><Button onClick={()=>setLoading(value=>!value)}>切换加载</Button></form>}`);
  const input=page.getByRole('combobox',{name:'负责人'});await input.fill('请求');await expect(input).toHaveValue('');await expect(page.getByRole('listbox')).toHaveCount(0);
  await page.evaluate(()=>{window.accept=true;});await page.getByRole('button',{name:'打开'}).click();await input.fill('server-alias');
  await expect(page.getByRole('option',{name:'甲'})).toBeVisible();await expect(page.getByText('保留历史身份')).toBeVisible();
  await page.evaluate(()=>window.changeLoading(true));await expect(page.getByText('候选读取中')).toBeVisible();await expect(page.getByText('没有结果')).toHaveCount(0);
  expect(await page.locator('form').evaluate(node=>new FormData(node).getAll('owners'))).toEqual(['old']);
});

test('配置编辑只读时禁止增删和格式化但保留全部表单值，解锁后采用自定义缩进',async({page})=>{
  await fixture(page,`function App(){const [locked,setLocked]=React.useState(true),[json,setJson]=React.useState('{"x":1}'),[pairs,setPairs]=React.useState([{id:'a',key:'A',value:'保留'}]);return <form><KeyValueEditor label="参数" name="pairs" value={pairs} onValueChange={setPairs} createId={()=>'b'} readOnly={locked} labels={{add:'追加参数',key:'名称',value:'内容'}}/><JsonEditor label="配置" name="config" value={json} onValueChange={setJson} indent={4} rows={5} readOnly={locked} formatLabel="整理配置"/><Button onClick={()=>setLocked(false)}>解锁</Button></form>}`);
  await expect(page.getByRole('button',{name:'追加参数'})).toBeDisabled();await expect(page.getByRole('button',{name:'整理配置'})).toBeDisabled();
  await expect(page.getByRole('textbox',{name:'参数 名称 1'})).toHaveAttribute('readonly','');
  const data=await page.locator('form').evaluate(node=>Object.fromEntries(new FormData(node)));expect(JSON.parse(data.pairs)).toEqual([{id:'a',key:'A',value:'保留'}]);expect(data.config).toBe('{"x":1}');
  await page.getByRole('button',{name:'解锁'}).click();await page.getByRole('button',{name:'整理配置'}).click();await expect(page.getByRole('textbox',{name:'配置'})).toHaveValue('{\n    "x": 1\n}');
});

test('只读配置仍阻止无效 JSON、空键及重复键提交，禁用时遵循原生排除语义',async({page})=>{
  await fixture(page,`function App(){const [disabled,setDisabled]=React.useState(false);return <><form aria-label="只读配置"><JsonEditor label="只读 JSON" name="json" value="{invalid" onValueChange={()=>{}} readOnly disabled={disabled}/><KeyValueEditor label="只读键值" name="pairs" value={[{id:'a',key:'A',value:'1'},{id:'b',key:'A',value:'2'}]} onValueChange={()=>{}} createId={()=>''} readOnly disabled={disabled}/><KeyValueEditor label="空键配置" name="empty" value={[{id:'c',key:'',value:'保留'}]} onValueChange={()=>{}} createId={()=>''} readOnly disabled={disabled}/></form><Button onClick={()=>setDisabled(true)}>禁用配置</Button></>}`);
  const form=page.getByRole('form',{name:'只读配置'});expect(await form.evaluate(node=>node.checkValidity())).toBe(false);
  await expect(page.getByRole('textbox',{name:'只读 JSON'})).toBeFocused();
  await expect(page.getByText('键名重复，请修改').first()).toBeVisible();await expect(page.getByText('请填写键名')).toBeVisible();
  await page.getByRole('button',{name:'禁用配置'}).click();expect(await form.evaluate(node=>node.checkValidity())).toBe(true);
  expect(await form.evaluate(node=>Object.fromEntries(new FormData(node)))).toEqual({});
});
