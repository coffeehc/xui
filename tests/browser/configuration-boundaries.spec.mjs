import {test,expect} from '@playwright/test';
import {MultiFormatReader,RGBLuminanceSource,HybridBinarizer,BinaryBitmap,DecodeHintType,BarcodeFormat} from '@zxing/library';
import {createFixture} from './in-memory-fixture.mjs';

const fixture=createFixture(`
  import {FormRepeater,KeyValueEditor,JsonEditor} from '@coffeehc/xui-react/dynamic-form';
  import {QRCode,Barcode} from '@coffeehc/xui-react/machine-code';
  import {DiffViewer} from '@coffeehc/xui-react/diff-viewer';
  import {Kanban,NotificationCenter} from '@coffeehc/xui-react/work-queue';
  import {Input} from '@coffeehc/xui-react/forms';
`,['critical.css','floating.css','configuration-tools.css']);

async function decodeImage(locator,format) {
  const image=await locator.evaluate(async image=>{
    await image.decode();const canvas=document.createElement('canvas');
    canvas.width=Math.ceil(Math.max(image.width,image.naturalWidth));canvas.height=Math.ceil(canvas.width*image.naturalHeight/image.naturalWidth);
    const context=canvas.getContext('2d');context.drawImage(image,0,0,canvas.width,canvas.height);
    return {width:canvas.width,height:canvas.height,data:[...context.getImageData(0,0,canvas.width,canvas.height).data]};
  });
  const rgb=new Int32Array(image.width*image.height);
  for(let index=0;index<rgb.length;index++)rgb[index]=(image.data[index*4]<<16)|(image.data[index*4+1]<<8)|image.data[index*4+2];
  const reader=new MultiFormatReader();
  return reader.decode(new BinaryBitmap(new HybridBinarizer(new RGBLuminanceSource(rgb,image.width,image.height))),new Map([[DecodeHintType.POSSIBLE_FORMATS,[format]]])).getText();
}

test('按需样式下动态行的数量校验不可见，增删保持身份与焦点',async({page})=>{
  await fixture(page,`let id=0;function App(){const [items,setItems]=React.useState([]);return <form><FormRepeater label="步骤" min={1} max={2} items={items} itemKey={item=>item.id}
    onAdd={()=>setItems(current=>[...current,{id:String(++id)}])} onRemove={id=>setItems(current=>current.filter(item=>item.id!==id))}
    renderItem={item=><Input aria-label={'步骤'+item.id} name={'step-'+item.id} defaultValue={'内容'+item.id}/>}/></form>}`);
  expect(await page.locator('form').evaluate(node=>node.checkValidity())).toBe(false);
  await expect(page.getByRole('button',{name:'新增步骤'})).toBeFocused();
  const proxy=page.locator('input[aria-hidden="true"]');
  await expect(proxy).toHaveCSS('clip-path','inset(50%)');
  await page.getByRole('button',{name:'新增步骤'}).click();await expect(page.getByRole('textbox',{name:'步骤1',exact:true})).toBeFocused();
  await page.getByRole('button',{name:'新增步骤'}).click();await expect(page.getByRole('button',{name:'新增步骤'})).toBeDisabled();
  await page.getByRole('textbox',{name:'步骤2',exact:true}).fill('保留的第二行');
  await page.getByRole('button',{name:'删除步骤第 1 项'}).click();
  await expect(page.getByRole('group',{name:'步骤 第 1 项'})).toBeFocused();
  expect(await page.locator('form').evaluate(node=>Object.fromEntries(new FormData(node)))).toEqual({'step-2':'保留的第二行'});
});

test('键值错误修正后清除原生校验，删除行保留余下的身份和值',async({page})=>{
  await fixture(page,`function App(){const [value,setValue]=React.useState([{id:'a',key:'A',value:'保留甲'},{id:'b',key:' A ',value:'保留乙'}]);return <form><KeyValueEditor label="头" value={value} onValueChange={setValue} createId={()=>'new'} name="headers"/></form>}`);
  expect(await page.locator('form').evaluate(node=>node.checkValidity())).toBe(false);
  await page.getByRole('textbox',{name:'头 键 2'}).fill('B');
  expect(await page.locator('form').evaluate(node=>node.checkValidity())).toBe(true);
  await page.getByRole('button',{name:'删除头第 1 项'}).click();
  expect(await page.locator('form').evaluate(node=>JSON.parse(new FormData(node).get('headers')))).toEqual([{id:'b',key:'B',value:'保留乙'}]);
  await page.locator('form').evaluate(node=>node.reset());await expect(page.getByRole('textbox',{name:'头 值 1'})).toHaveValue('保留乙');
});

test('JSON 保留无效草稿，空白必填与格式错误阻止提交，显式应用支持 null',async({page})=>{
  await fixture(page,`function App(){const [value,setValue]=React.useState('   ');return <form><JsonEditor label="配置" value={value} onValueChange={setValue} name="json" required onApply={value=>window.applied=value}/></form>}`);
  const input=page.getByRole('textbox',{name:'配置'});
  expect(await page.locator('form').evaluate(node=>node.checkValidity())).toBe(false);
  await input.fill('{"unfinished":');await expect(input).toHaveValue('{"unfinished":');
  await expect(page.getByRole('button',{name:'应用 JSON'})).toBeDisabled();
  await input.fill('{"__proto__":{"polluted":true},"enabled":true}');
  await page.getByRole('button',{name:'格式化 JSON'}).click();await page.getByRole('button',{name:'应用 JSON'}).click();
  expect(await page.evaluate(()=>Object.prototype.polluted)).toBeUndefined();
  expect(await page.evaluate(()=>Object.hasOwn(window.applied,'__proto__'))).toBe(true);
  await input.fill('null');await page.getByRole('button',{name:'应用 JSON'}).click();expect(await page.evaluate(()=>window.applied)).toBeNull();
});

test('实际二维码和 CODE128 图片能由独立解码器读回，更新后保持本地编码',async({page})=>{
  const requests=[];page.on('request',request=>{if(/^https:\/\//.test(request.url()))requests.push(request.url());});
  await fixture(page,`function App(){const [value,setValue]=React.useState('https://example.invalid/release/春季?channel=web');return <><QRCode label="发布二维码" value={value}/><Barcode label="发布单号" value="REL-20261116-001"/><button onClick={()=>setValue('更新后的配置：ready')}>更新二维码</button></>}`);
  expect(await decodeImage(page.getByRole('img',{name:'发布二维码'}),BarcodeFormat.QR_CODE)).toBe('https://example.invalid/release/春季?channel=web');
  expect(await decodeImage(page.getByRole('img',{name:'发布单号'}),BarcodeFormat.CODE_128)).toBe('REL-20261116-001');
  await page.getByRole('button',{name:'更新二维码'}).click();
  expect(await decodeImage(page.getByRole('img',{name:'发布二维码'}),BarcodeFormat.QR_CODE)).toBe('更新后的配置：ready');
  expect(requests).toEqual([]);
});

test('看板保留未知列任务，宿主拒绝时保留旧列，允许后移列并回焦',async({page})=>{
  await fixture(page,`const columns=[{id:'unknown',title:'待审'},{id:'b',title:'发布'},{id:'locked',title:'冻结',disabled:true}];window.allow=false;
    function App(){const [items,setItems]=React.useState([{id:'a',column:'unknown'},{id:'legacy',column:'retired'}]),[zeroColumn,setZeroColumn]=React.useState('unknown');return <><Kanban label="任务" columns={columns} items={items} itemKey={item=>item.id} getColumnId={item=>item.column} renderItem={item=><strong>{item.id}</strong>} onMove={(id,column)=>{if(window.allow)setItems(current=>current.map(item=>item.id===id?{...item,column}:item));}}/><Kanban label="数字任务" columns={columns} items={[0]} itemKey={String} getColumnId={()=>zeroColumn} renderItem={item=>item} onMove={(id,column)=>setZeroColumn(column)}/></>}`);
  const board=page.getByRole('region',{name:'任务',exact:true});
  const selector=page.getByRole('combobox',{name:'任务 a 移动到'});
  await selector.selectOption('b');await expect(selector).toHaveValue('unknown');
  await expect(board.getByRole('region',{name:'未分类',exact:true})).toContainText('legacy');
  await page.evaluate(()=>{window.allow=true;});await selector.selectOption('b');await expect(selector).toHaveValue('b');await expect(selector).toBeFocused();
  await expect(selector.getByRole('option',{name:'冻结'})).toBeDisabled();
  const legacy=page.locator('[data-kanban-id="legacy"]');await legacy.dragTo(board.getByRole('region',{name:'待审',exact:true}),{sourcePosition:{x:20,y:10}});
  await expect(page.getByRole('combobox',{name:'任务 legacy 移动到'})).toHaveValue('unknown');
  await page.getByRole('combobox',{name:'数字任务 0 移动到'}).selectOption('b');
  await expect(page.getByRole('combobox',{name:'数字任务 0 移动到'})).toHaveValue('b');
});

test('消息失败反馈保留未读事实，标记与全部已读后保持弹层焦点及回焦',async({page})=>{
  await fixture(page,`window.fail=true;function App(){const [items,setItems]=React.useState([{id:'a',title:'甲'},{id:'b',title:'乙'}]),[error,setError]=React.useState('');return <NotificationCenter label="消息" items={items} feedback={error?<p role="alert">{error}</p>:null} onRead={id=>{if(window.fail){setError('读取失败，可重试');return;}setError('');setItems(current=>current.map(item=>item.id===id?{...item,read:true}:item));}} onMarkAllRead={()=>setItems(current=>current.map(item=>({...item,read:true})))}/>}`);
  await page.getByRole('button',{name:'消息（未读 2）'}).click();const popup=page.getByRole('dialog',{name:'消息'});
  const article=popup.getByRole('article',{name:'甲'});await article.getByRole('button',{name:'标为已读'}).click();
  await expect(popup.getByRole('alert')).toContainText('读取失败');await expect(page.getByRole('button',{name:'消息（未读 2）'})).toBeVisible();
  await page.evaluate(()=>{window.fail=false;});await article.getByRole('button',{name:'标为已读'}).click();await expect(article).toBeFocused();
  await popup.getByRole('button',{name:'全部标为已读'}).click();await expect(popup.getByRole('heading',{name:'消息'})).toBeFocused();
  await page.keyboard.press('Escape');await expect(page.getByRole('button',{name:'消息（未读 0）'})).toBeFocused();
});

test('差异行保留字面源码和末尾换行事实，长行在独立容器内可滚动',async({page})=>{
  await page.setViewportSize({width:390,height:850});
  await fixture(page,`function App(){return <DiffViewer label="变更" beforeLabel="当前预览配置" afterLabel="候选发布配置" before="old" after={'new\\n<script>window.injected=true</script>\\n'+ 'x'.repeat(400)+'TAIL\\n'}/>}`);
  await expect(page.getByText('（末尾无换行）')).toBeVisible();expect(await page.evaluate(()=>window.injected)).toBeUndefined();
  const region=page.getByRole('region',{name:'变更'});expect(await region.evaluate(node=>node.scrollWidth>node.clientWidth)).toBe(true);
  expect(await region.getByRole('columnheader').first().evaluate(node=>{const range=document.createRange();range.selectNodeContents(node);return range.getClientRects().length;})).toBe(1);
  await region.evaluate(node=>{node.scrollLeft=node.scrollWidth;});
  const end=await page.locator('code').last().evaluate(node=>{const text=node.firstChild,range=document.createRange();range.setStart(text,text.length-4);range.setEnd(text,text.length);return range.getBoundingClientRect().right;});
  const bounds=await region.boundingBox();expect(end).toBeLessThanOrEqual(bounds.x+bounds.width+1);expect(end).toBeGreaterThan(bounds.x);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
