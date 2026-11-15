import {test,expect} from '@playwright/test';
import {buildSync} from 'esbuild';
import {readFileSync} from 'node:fs';

// 使用正式 dist 入口在内存中构造边界夹具，页面数据与请求均为 mock。
async function fixture(page,body) {
  const script=buildSync({stdin:{contents:`import * as React from 'react';
    import {createRoot} from 'react-dom/client';
    import {InfiniteScroll,VirtualList} from '@coffeehc/xui-react/collection-tools';
    import {Cascader,OTPInput,Rating,MentionsInput} from '@coffeehc/xui-react/advanced-fields';
    import {SnapPaging,SwipeActions} from '@coffeehc/xui-react/mobile-navigation';
    ${body}
    createRoot(document.getElementById('root')).render(<App/>);`,loader:'tsx',resolveDir:process.cwd()},bundle:true,write:false,format:'esm'}).outputFiles[0].text;
  const css=readFileSync('packages/theme/dist/style.css','utf8');
  await page.route('**/extended-boundary.html',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/extended-boundary.css"></head><body class="xui"><div id="root"></div><script type="module" src="/extended-boundary.js"></script></body></html>'}));
  await page.route('**/extended-boundary.css',route=>route.fulfill({contentType:'text/css',body:css}));
  await page.route('**/extended-boundary.js',route=>route.fulfill({contentType:'text/javascript',body:script}));
  await page.goto('/extended-boundary.html');
}

test('滚动加载失败后停止自动重试，显式重试期间合并重复触发',async({page})=>{
  await fixture(page,`function App(){
    const [done,setDone]=React.useState(false);window.calls??=0;
    return <InfiniteScroll hasMore={!done} loadMore={async()=>{
      window.calls++;if(window.calls===1)throw Error('mock');
      await new Promise(resolve=>window.finish=resolve);setDone(true);
    }} endMessage="加载完成"><p>保留的记录</p></InfiniteScroll>;
  }`);
  await expect(page.getByRole('status')).toHaveText('加载失败，请重试');
  expect(await page.evaluate(()=>window.calls)).toBe(1);
  await page.getByRole('button',{name:'重试',exact:true}).click();
  await expect(page.getByRole('button')).toBeDisabled();
  await page.getByRole('button').evaluate(node=>{node.click();node.click();});
  expect(await page.evaluate(()=>window.calls)).toBe(2);
  await page.evaluate(()=>window.finish());
  await expect(page.getByRole('status')).toHaveText('加载完成');
  await expect(page.getByText('保留的记录')).toBeVisible();
});

test('加载返回相同内容时保持一个自动请求，并允许手动继续',async({page})=>{
  await fixture(page,`function App(){window.calls??=0;return <InfiniteScroll hasMore={true} loadMore={async()=>{window.calls++;}}><p>原记录</p></InfiniteScroll>}`);
  await expect.poll(()=>page.evaluate(()=>window.calls)).toBe(1);
  await expect(page.getByRole('button')).toBeEnabled();
  await page.getByRole('button').click();
  await expect.poll(()=>page.evaluate(()=>window.calls)).toBe(2);
});

test('虚拟列表在滚动时保留焦点行，数据收缩后回到有效窗口',async({page})=>{
  await fixture(page,`function App(){const [count,setCount]=React.useState(1000);const items=Array.from({length:count},(_,id)=>({id:String(id)}));return <><button onClick={()=>setCount(2)}>缩短</button><VirtualList label="长列表" items={items} itemKey={item=>item.id} height={200} itemHeight={40} renderItem={item=><input aria-label={'记录'+item.id} defaultValue={item.id}/>}/></>}`);
  const list=page.getByRole('list',{name:'长列表'}),first=page.getByRole('textbox',{name:'记录0',exact:true});
  await first.focus();
  await list.evaluate(node=>{node.scrollTop=node.scrollHeight;});
  await expect(page.getByRole('textbox',{name:'记录999',exact:true})).toBeAttached();
  await expect(first).toBeFocused();
  expect(await list.getByRole('listitem').count()).toBeLessThan(20);
  await page.getByRole('button',{name:'缩短'}).click();
  await expect(list.getByRole('listitem')).toHaveCount(2);
  await expect.poll(()=>list.evaluate(node=>node.scrollTop)).toBe(0);
});

test('级联未选叶子会阻止提交，验证码和只读评分遵守原生表单规则',async({page})=>{
  await fixture(page,`function App(){const [path,setPath]=React.useState(['a']);const [otp,setOtp]=React.useState('');return <form onSubmit={event=>event.preventDefault()}>
    <Cascader label="地区" options={[{id:'a',label:'甲',children:[{id:'b',label:'乙'}]}]} value={path} onValueChange={setPath} name="region" required/>
    <OTPInput label="验证码" value={otp} onValueChange={setOtp} name="code" required/>
    <Rating label="只读评分" value={3} onValueChange={()=>{window.changed=true;}} readOnly name="score"/>
    <button type="submit">提交</button></form>}`);
  await page.getByRole('button',{name:'提交'}).click();
  await expect(page.getByRole('combobox',{name:'地区 2'})).toBeFocused();
  await page.getByRole('combobox',{name:'地区 2'}).selectOption('b');
  await page.getByRole('textbox',{name:'验证码'}).fill('123');
  expect(await page.locator('form').evaluate(node=>node.checkValidity())).toBe(false);
  await page.getByRole('textbox',{name:'验证码'}).fill('123456');
  expect(await page.locator('form').evaluate(node=>node.checkValidity())).toBe(true);
  const score=page.getByRole('radio',{name:'3 / 5'});await score.focus();await score.press('ArrowRight');
  await expect(score).toBeChecked();expect(await page.evaluate(()=>window.changed)).toBeUndefined();
  expect(await page.locator('form').evaluate(node=>Object.fromEntries(new FormData(node)))).toEqual({region:'b',code:'123456',score:'3'});
  await page.locator('form').evaluate(node=>node.reset());
  await expect(page.getByRole('combobox',{name:'地区 2'})).toHaveValue('b');
  await expect(page.getByRole('textbox',{name:'验证码'})).toHaveValue('123456');
  expect(await page.locator('form').evaluate(node=>Object.fromEntries(new FormData(node)))).toEqual({region:'b',code:'123456',score:'3'});
});

test('分页以原生滚动同步索引，RTL 和容器重排后保持同一页',async({page})=>{
  await fixture(page,`const pages=[0,1,2].map(id=>({id:String(id),label:'页'+id,content:<button>{'页内'+id}</button>}));function App(){const [value,setValue]=React.useState(0);return <div dir="rtl"><SnapPaging label="分页" items={pages} value={value} onValueChange={setValue}/><output aria-label="页码">{value}</output></div>}`);
  const scroller=page.locator('.xui-snap-pages');
  await scroller.evaluate(node=>{node.scrollLeft=-node.clientWidth;});
  await expect(page.getByLabel('页码')).toHaveText('1');
  await page.setViewportSize({width:390,height:800});
  await expect.poll(()=>scroller.evaluate(node=>Math.round(Math.abs(node.scrollLeft)/node.clientWidth))).toBe(1);
  await scroller.focus();await scroller.press('ArrowLeft');
  await expect(page.getByLabel('页码')).toHaveText('2');
  await expect(page.getByRole('button',{name:'页内0',exact:true}).locator('..')).toHaveAttribute('inert','');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button',{name:'页内2',exact:true})).toBeFocused();
});

test('提及输入在组合输入期间保留 Enter，Escape 收起候选',async({page})=>{
  await fixture(page,`function App(){const [value,setValue]=React.useState('');return <MentionsInput label="意见" value={value} onValueChange={setValue} options={[{id:'a',label:'甲'},{id:'b',label:'乙'}]}/>}`);
  const input=page.getByRole('textbox',{name:'意见'});await input.fill('@');
  await expect(page.getByRole('listbox')).toBeVisible();
  const prevented=await input.evaluate(node=>!node.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',isComposing:true,bubbles:true,cancelable:true})));
  expect(prevented).toBe(false);await expect(input).toHaveValue('@');
  await input.press('Escape');await expect(page.getByRole('listbox')).toHaveCount(0);
  await input.fill('@乙');await input.press('Enter');await expect(input).toHaveValue('@乙 ');await expect(input).toBeFocused();
});

test.describe('触屏滑动动作',()=>{
  test.use({hasTouch:true,viewport:{width:390,height:800}});
  test('横向滑动只展开动作，点击后执行并回焦，竖向取消不执行动作',async({page,context})=>{
    await fixture(page,`function App(){return <SwipeActions label="记录" actions={[{id:'approve',label:'通过',onAction:()=>{window.approved=true;}}]}><p>待审核的记录内容</p></SwipeActions>}`);
    const body=page.getByText('待审核的记录内容'),box=await body.boundingBox();
    const client=await context.newCDPSession(page),x=box.x+Math.min(box.width,180),y=box.y+box.height/2;
    await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-90,y}]});
    await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    const trigger=page.getByRole('button',{name:'记录 操作'});
    await expect(trigger).toHaveAttribute('aria-expanded','true');
    expect(await page.evaluate(()=>window.approved)).toBeUndefined();
    await page.getByRole('button',{name:'通过',exact:true}).tap();
    expect(await page.evaluate(()=>window.approved)).toBe(true);
    await expect(trigger).toBeFocused();await expect(trigger).toHaveAttribute('aria-expanded','false');
    await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y+90}]});
    await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await expect(trigger).toHaveAttribute('aria-expanded','false');
  });
});
