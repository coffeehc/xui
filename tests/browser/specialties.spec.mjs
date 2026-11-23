import {test,expect} from '@playwright/test';
import {createFixture} from './in-memory-fixture.mjs';
const rich=createFixture(`import {RichTextEditor,RichTextView,createRichTextState,markdownToRichTextState,richTextPlainText} from '@coffeehc/xui-react/richtext';import {Button} from '@coffeehc/xui-react/button';`);
const code=createFixture(`import {CodeEditor} from '@coffeehc/xui-react/code-editor';import {json} from '@codemirror/lang-json';import {Button} from '@coffeehc/xui-react/button';`);
const lab=createFixture(`import {Comments,CommentComposer,EmojiPicker,Schedule,LogStream} from '@coffeehc/xui-react/lab';import {Button} from '@coffeehc/xui-react/button';`);
const charts=createFixture(`import {Chart,AreaChart,DotChart,DonutChart,ScatterChart,CandlestickChart} from '@coffeehc/xui-react/chart';import {ThemeScope,compileComponentTheme} from '@coffeehc/xui-react/layout';`);

// 直接模拟预编辑 DOM 与 InputEvent；Firefox 的 insertText 驱动会自行结束组合，不能混用。
async function composeDraft(input,text){
 await input.dispatchEvent('compositionstart',{data:''});
 await input.dispatchEvent('compositionupdate',{data:text});
 await input.evaluate((node,text)=>{
  const before=new InputEvent('beforeinput',{bubbles:true,cancelable:true,inputType:'insertCompositionText',data:text,isComposing:true});
  if(!node.dispatchEvent(before))return;
  const selection=node.ownerDocument.getSelection(),range=selection.getRangeAt(0);
  range.deleteContents();
  if(range.startContainer.nodeType===Node.TEXT_NODE){const leaf=range.startContainer,offset=range.startOffset;leaf.insertData(offset,text);range.setStart(leaf,offset+text.length);}
  else{const leaf=node.ownerDocument.createTextNode(text);range.insertNode(leaf);range.setStart(leaf,text.length);}
  range.collapse(true);selection.removeAllRanges();selection.addRange(range);
  node.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertCompositionText',data:text,isComposing:true}));
 },text);
}
async function commitDraft(input,text,browserName){
 await input.evaluate((node,{text,browserName})=>{
  node.dispatchEvent(new CompositionEvent('compositionend',{data:text,bubbles:true}));
  // 两个引擎在 compositionend 后还会发送原生提交事件，需保留 InputEvent 的 inputType。
  if(browserName==='webkit')node.dispatchEvent(new InputEvent('beforeinput',{bubbles:true,cancelable:true,inputType:'insertFromComposition',data:text,isComposing:false}));
  if(browserName==='webkit'||browserName==='firefox')node.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:browserName==='webkit'?'insertFromComposition':'insertCompositionText',data:text,isComposing:false}));
 },{text,browserName});
}

test('Lexical 编辑、格式、历史和表单确认使用同一文档，并关联字段描述',async({page})=>{
 await rich(page,`function App(){const [value,setValue]=React.useState(()=>createRichTextState('原文')),[submitted,setSubmitted]=React.useState('');return <form onSubmit={e=>{e.preventDefault();setSubmitted(new FormData(e.currentTarget).get('body'));}}><RichTextEditor label="正文" value={value} onValueChange={setValue} name="body" required fieldProps={{help:'正文帮助'}}/><Button type="submit">保存</Button><output>{submitted}</output></form>;}`);
 const input=page.getByRole('textbox',{name:'正文',exact:true});await expect(input).toHaveText('原文');
 const described=await input.getAttribute('aria-describedby');expect(described).toBeTruthy();await expect(page.locator(`[id="${described.split(' ')[0]}"]`)).toHaveText('正文帮助');await expect(input).toHaveAttribute('aria-required','true');
 await input.click();await input.press('End');await page.keyboard.insertText('增补');await expect(input).toHaveText('原文增补');
 await expect(page.getByRole('button',{name:'撤销',exact:true})).toBeEnabled();await page.getByRole('button',{name:'撤销',exact:true}).click();await expect(input).toHaveText('原文');await page.getByRole('button',{name:'重做',exact:true}).click();await expect(input).toHaveText('原文增补');
 await input.press('ControlOrMeta+A');await page.getByRole('button',{name:'粗体',exact:true}).click();await expect(input.locator('.xui-richtext-bold')).toHaveText('原文增补');
 await page.getByRole('button',{name:'保存',exact:true}).click();await expect(page.locator('output')).toContainText('原文增补');await expect(page.locator('output')).toContainText('"format":1');
});

test('Lexical 宿主拒绝、只读/禁用切换与外部替换保留实例和确认值',async({page})=>{
 await rich(page,`function App(){const [value,setValue]=React.useState(()=>createRichTextState('确认')),[accept,setAccept]=React.useState(false),[readOnly,setReadOnly]=React.useState(false),[disabled,setDisabled]=React.useState(false);const ref=React.useRef(null);window.test={setAccept,setReadOnly,setDisabled,replace:text=>setValue(createRichTextState(text)),get editor(){return ref.current;}};return <RichTextEditor label="正文" ref={ref} value={value} onValueChange={next=>{if(accept)setValue(next);}} readOnly={readOnly} disabled={disabled} name="body"/>;}`);
 const input=page.getByRole('textbox',{name:'正文',exact:true});await expect(input).toHaveText('确认');await input.click();await input.press('End');await page.keyboard.insertText('拒绝');await expect(input).toHaveText('确认');
 await page.evaluate(()=>{window.identity=window.test.editor;window.test.setAccept(true);});await input.click();await input.press('End');await page.keyboard.insertText('接受');await expect(input).toHaveText('确认接受');
 await page.evaluate(()=>window.test.setReadOnly(true));await expect(input).toHaveAttribute('contenteditable','false');await expect(page.getByRole('button',{name:'粗体',exact:true})).toBeDisabled();await expect(input).toHaveAttribute('aria-readonly','true');
 await page.evaluate(()=>window.test.setDisabled(true));await expect(input).toHaveAttribute('tabindex','-1');await expect(page.locator('input[name=body]')).toBeDisabled();
 await page.evaluate(()=>{window.test.setReadOnly(false);window.test.setDisabled(false);window.test.replace('外部值');});await expect(input).toHaveText('外部值');expect(await page.evaluate(()=>window.identity===window.test.editor)).toBe(true);
});

test('Lexical required、reset 与损坏文档后的恢复可达',async({page})=>{
 await rich(page,`function App(){const [value,setValue]=React.useState(()=>createRichTextState('')),[count,setCount]=React.useState(0);window.test={corrupt:()=>setValue({root:{type:'root',version:1,children:[{type:'not-registered',version:1}]}}),recover:()=>setValue(createRichTextState('恢复'))};return <form onSubmit={e=>{e.preventDefault();setCount(count+1);}} onReset={()=>setValue(createRichTextState('重置'))}><RichTextEditor label="正文" value={value} onValueChange={setValue} required name="body"/><Button type="submit">提交</Button><Button type="reset">重置</Button><output>{count}</output></form>;}`);
 const input=page.getByRole('textbox',{name:'正文',exact:true});await page.getByRole('button',{name:'提交',exact:true}).click();await expect(page.locator('output')).toHaveText('0');await expect(input).toBeFocused();await expect(input).toHaveAttribute('aria-invalid','true');
 await page.getByRole('button',{name:'重置',exact:true}).click();await expect(input).toHaveText('重置');await page.getByRole('button',{name:'提交',exact:true}).click();await expect(page.locator('output')).toHaveText('1');
 await page.evaluate(()=>window.test.corrupt());await expect(input).toHaveAttribute('contenteditable','false');await expect(page.getByText('无法读取此文档',{exact:true})).toBeVisible();await page.evaluate(()=>window.test.recover());await expect(input).toHaveText('恢复');await expect(input).toHaveAttribute('contenteditable','true');
});

test('Lexical 组合输入不在组合中回滚，完成后按宿主确认值恢复',async({page,browserName})=>{
 await rich(page,`function App(){const value=React.useMemo(()=>createRichTextState('确认'),[]);return <RichTextEditor label="正文" value={value} onValueChange={()=>{}}/>;}`);
 const input=page.getByRole('textbox',{name:'正文',exact:true});await input.click();await input.press('End');await composeDraft(input,'组字');await expect(input).toContainText('组字');await commitDraft(input,'组字',browserName);await expect(input).toHaveText('确认');
});

test('CodeMirror 语言扩展、撤销重做、字段帮助和原生表单提交一致',async({page})=>{
 await code(page,`const extensions=[json()];function App(){const [value,setValue]=React.useState(''),[submitted,setSubmitted]=React.useState('');return <form onSubmit={e=>{e.preventDefault();setSubmitted(new FormData(e.currentTarget).get('code'));}}><CodeEditor label="配置" name="code" required value={value} onValueChange={setValue} extensions={extensions} fieldProps={{help:'JSON 代码'}}/><Button type="submit">保存</Button><Button type="button">后续操作</Button><output>{submitted}</output></form>;}`);
 const input=page.getByRole('textbox',{name:'配置',exact:true});await page.getByRole('button',{name:'保存',exact:true}).click();await expect(input).toBeFocused();await expect(input).toHaveAttribute('aria-invalid','true');
 await page.keyboard.insertText('{"enabled": true}');await expect(input).toContainText('true');await expect(input.locator('span')).not.toHaveCount(0);const gutterColor=await page.evaluate(()=>{const probe=document.createElement('span');probe.style.backgroundColor='var(--layer-support)';document.body.append(probe);const color=getComputedStyle(probe).backgroundColor;probe.remove();return color;});await expect(page.locator('.cm-gutters')).toHaveCSS('background-color',gutterColor);
 const described=await input.getAttribute('aria-describedby');expect(described).toBeTruthy();await expect(page.locator(`[id="${described.split(' ')[0]}"]`)).toHaveText('JSON 代码');await input.press('ControlOrMeta+z');await expect(input).toHaveText('');await input.press('ControlOrMeta+Shift+z');await expect(input).toContainText('true');
 await input.press('Tab');await expect(page.getByRole('button',{name:'保存',exact:true})).toBeFocused();await page.getByRole('button',{name:'保存',exact:true}).click();await expect(page.locator('output')).toHaveText('{"enabled": true}');
});

test('CodeMirror 拒绝编辑、外部替换、缩进退出和只读状态不创建第二文档',async({page})=>{
 await code(page,`function App(){const [value,setValue]=React.useState('确认'),[accept,setAccept]=React.useState(false),[readOnly,setReadOnly]=React.useState(false),[disabled,setDisabled]=React.useState(false);const ref=React.useRef(null);window.test={setAccept,setReadOnly,setDisabled,replace:setValue,get editor(){return ref.current;}};return <><CodeEditor label="配置" ref={ref} value={value} onValueChange={next=>{if(accept)setValue(next);}} readOnly={readOnly} disabled={disabled} indentOnTab/><Button>下一个</Button></>;}`);
 const input=page.getByRole('textbox',{name:'配置',exact:true});await expect(input).toHaveText('确认');await input.click();await input.press('End');await page.keyboard.insertText('拒绝');await expect(input).toHaveText('确认');
 await page.evaluate(()=>{window.identity=window.test.editor;window.test.setAccept(true);});await input.click();await input.press('End');await page.keyboard.insertText('接受');await expect(input).toHaveText('确认接受');await input.press('Escape');await input.press('Tab');await expect(page.getByRole('button',{name:'下一个',exact:true})).toBeFocused();
 await page.evaluate(()=>window.test.setReadOnly(true));await expect(input).toHaveAttribute('contenteditable','false');await page.evaluate(()=>window.test.setDisabled(true));await expect(input).toHaveAttribute('tabindex','-1');
 await page.evaluate(()=>{window.test.setReadOnly(false);window.test.setDisabled(false);window.test.replace('外部');});await expect(input).toHaveText('外部');expect(await page.evaluate(()=>window.identity===window.test.editor)).toBe(true);
});

test('评论失败保留草稿，父级只读锁定 composer 和反应，IME 不触发发送',async({page})=>{
 await lab(page,`function App(){const [draft,setDraft]=React.useState('草稿'),[readOnly,setReadOnly]=React.useState(false),[count,setCount]=React.useState(0),[feedback,setFeedback]=React.useState('');window.test={setReadOnly};return <><Comments label="评论" readOnly={readOnly} threads={[{id:'t',comments:[{id:'m',author:'作者',body:'正文',reactions:[{id:'like',label:'赞',emoji:'👍',count:0}]}]}]} onReact={()=>setCount(count+1)} onResolve={()=>setCount(count+1)}><CommentComposer label="回复" value={draft} onValueChange={setDraft} feedback={feedback} onSubmit={()=>{setCount(count+1);setFeedback('发送失败');}}/></Comments><output>{count}</output></>;}`);
 const input=page.getByRole('textbox',{name:'回复',exact:true});await input.dispatchEvent('keydown',{key:'Enter',ctrlKey:true,isComposing:true});await expect(page.locator('output')).toHaveText('0');await page.getByRole('button',{name:'发送',exact:true}).click();await expect(input).toHaveValue('草稿');await expect(page.locator('[data-xui-comments-part=feedback]')).toHaveText('发送失败');await expect(page.locator('output')).toHaveText('1');
 await page.evaluate(()=>window.test.setReadOnly(true));await expect(input).toHaveAttribute('readonly','');await expect(page.getByRole('button',{name:'发送',exact:true})).toBeDisabled();await expect(page.getByRole('button',{name:'赞',exact:true})).toBeDisabled();await expect(page.getByRole('button',{name:'标记已解决',exact:true})).toBeDisabled();
});

test('表情查询与键盘动作返回原候选，IME 和只读不执行',async({page})=>{
 await lab(page,`function App(){const [picked,setPicked]=React.useState(''),[readOnly,setReadOnly]=React.useState(false);window.test={setReadOnly};return <><EmojiPicker label="表情" readOnly={readOnly} options={[{id:'yes',emoji:'👍',label:'赞',keywords:'like'},{id:'no',emoji:'⛔',label:'禁止',disabled:true}]} onPick={item=>setPicked(item.id+item.emoji)}/><output>{picked}</output></>;}`);
 const input=page.getByRole('combobox',{name:'表情',exact:true});await input.fill('like');await input.press('ArrowDown');await input.dispatchEvent('keydown',{key:'Enter',isComposing:true});await expect(page.locator('output')).toHaveText('');await input.press('Enter');await expect(page.locator('output')).toHaveText('yes👍');await page.evaluate(()=>window.test.setReadOnly(true));await expect(input).toHaveAttribute('readonly','');
});

test('日程月导航独立计算前后月份，拒绝受控切换不改变日期，结束日不包含',async({page})=>{
 await lab(page,`function App(){const [date,setDate]=React.useState('2024-02-29'),[accept,setAccept]=React.useState(false);window.test={setAccept};return <><Schedule label="安排" date={date} view="month" onDateChange={next=>{if(accept)setDate(next);}} events={[{id:'e',title:'跨月安排',startDate:'2024-02-29',endDate:'2024-03-02'}]}/><output>{date}</output></>;}`);
 await page.getByRole('button',{name:'下一期',exact:true}).click();await expect(page.locator('output')).toHaveText('2024-02-29');await page.evaluate(()=>window.test.setAccept(true));await page.getByRole('button',{name:'下一期',exact:true}).click();await expect(page.locator('output')).toHaveText('2024-03-01');await page.getByRole('button',{name:'上一期',exact:true}).click();await expect(page.locator('output')).toHaveText('2024-02-01');
 const days=page.locator('[data-xui-schedule-part=day]');await expect(days.filter({has:page.getByRole('button',{name:'跨月安排',exact:true})})).toHaveCount(0);
 await expect(page.locator('[data-xui-schedule-part=event]')).toHaveCount(2);
});

test('日志一万条仍有界渲染，暂停后追加保留行身份，继续后到达底部',async({page})=>{
 await lab(page,`function App(){const [entries,setEntries]=React.useState(()=>Array.from({length:10000},(_,i)=>({id:String(i),message:'entry-'+i})));window.test={append:()=>setEntries(items=>[...items,{id:String(items.length),message:'entry-'+items.length}])};return <LogStream label="日志" entries={entries} height={160} rowHeight={20} maxEntries={100}/>;}`);
 const root=page.locator('.xui-log-stream'),viewport=root.locator('.xui-virtual-list');await expect(root).toHaveAttribute('data-follow','true');await expect(root.locator('[data-log-id="9999"]')).toBeVisible();expect(await root.locator('[data-log-id]').count()).toBeLessThan(20);
 await page.getByRole('button',{name:'暂停跟随',exact:true}).click();await viewport.evaluate(node=>{node.scrollTop=400;});await expect(root.locator('[data-log-id="9920"]')).toBeVisible();await expect(root).toHaveAttribute('data-follow','false');const first=await root.locator('[data-log-id]').first().getAttribute('data-log-id');await page.evaluate(()=>window.test.append());await expect(root.locator('[data-log-id]').first()).toHaveAttribute('data-log-id',first);await expect(root).toHaveAttribute('data-follow','false');await page.getByRole('button',{name:'继续跟随',exact:true}).click();await expect(root.locator('[data-log-id="10000"]')).toBeVisible();await expect(root).toContainText('前 9901 条');
});

test('混合标记共享坐标、面积缺口与数值间距真实，受控数据显示与主题有效',async({page})=>{
 await charts(page,`const categories=[{id:'a',label:'A'},{id:'b',label:'B'},{id:'c',label:'C'}],css=compileComponentTheme('specialty',[{component:'chart',part:'dataToggle',state:'expanded',style:{fontWeight:700}}]);function App(){const [open,setOpen]=React.useState(false),[accept,setAccept]=React.useState(false);window.test={setAccept};return <><style>{css}</style><ThemeScope name="specialty"><Chart rootProps={{id:'mixed'}} title="混合" animation={false} categories={categories} series={[{id:'bar',label:'柱',mark:'bar',values:[1,2,3]},{id:'line',label:'线',mark:'line',values:[1,2,3]}]} dataView={open} onDataViewChange={next=>{if(accept)setOpen(next);}}/><AreaChart rootProps={{id:'area'}} title="面积" animation={false} categories={categories} series={[{id:'a',label:'一',values:[1,null,3]}]}/><DotChart rootProps={{id:'dot'}} title="点" categories={categories} series={[{id:'a',label:'一',values:[1,2,3]}]}/><ScatterChart rootProps={{id:'scatter'}} title="散点" series={[{id:'s',label:'点',points:[{id:'a',x:0,y:0},{id:'b',x:1,y:1},{id:'c',x:10,y:1}]}]}/><DonutChart title="环" slices={[{id:'one',label:'一',value:1}]}/><CandlestickChart title="OHLC" candles={[{id:'a',x:1,label:'A',open:2,high:5,low:1,close:4}]}/></ThemeScope></>;}`);
 await expect(page.locator('#mixed .xui-chart-bar')).toHaveCount(3);const matches=await page.locator('#mixed').evaluate(node=>[...node.querySelectorAll('.xui-chart-bar')].every((bar,index)=>Math.abs(+bar.getAttribute('y')-Number(node.querySelectorAll('.xui-chart-point')[index].getAttribute('transform').split(',')[1].split(')')[0]))<.01));expect(matches).toBe(true);
 await expect(page.locator('#area .xui-chart-area')).toHaveAttribute('d',/M[^M]*M/);await expect(page.locator('#dot .xui-chart-line')).toHaveCount(0);await expect(page.locator('#dot .xui-chart-point')).toHaveCount(3);
 const xs=await page.locator('#scatter .xui-chart-point').evaluateAll(nodes=>nodes.map(node=>Number(node.getAttribute('transform').split('(')[1].split(',')[0])));expect((xs[2]-xs[0])/(xs[1]-xs[0])).toBeCloseTo(10,2);
 const toggle=page.locator('#mixed [data-xui-chart-part=dataToggle]');await toggle.click();await expect(toggle).toHaveAttribute('aria-expanded','false');await page.evaluate(()=>window.test.setAccept(true));await toggle.click();await expect(toggle).toHaveAttribute('aria-expanded','true');await expect(toggle).toHaveCSS('font-weight','700');await expect(page.locator('#mixed').getByRole('table')).toBeVisible();
 const plot=page.locator('#scatter svg');await plot.focus();await plot.press('End');await expect(page.locator('#scatter .xui-chart-inspection')).toContainText('(10, 1)');
});

test('CodeMirror 组合输入完成后才对拒绝值恢复，reset 与外部表单保持确认值',async({page,browserName})=>{
 await code(page,`function App(){const [value,setValue]=React.useState('确认'),[accept,setAccept]=React.useState(false);window.test={setAccept};return <><form id="external" onReset={()=>setValue('重置确认')}/><CodeEditor label="配置" name="code" form="external" value={value} onValueChange={next=>{if(accept)setValue(next);}}/><Button form="external" type="reset">重置外部表单</Button></>;}`);
 const input=page.getByRole('textbox',{name:'配置',exact:true});await expect(input).toHaveText('确认');await input.click();await input.press('End');await composeDraft(input,'组字');await expect(input).toContainText('组字');await commitDraft(input,'组字',browserName);await expect(input).toHaveText('确认');
 await page.getByRole('button',{name:'重置外部表单',exact:true}).click();await expect(input).toHaveText('重置确认');expect(await page.locator('#external').evaluate(node=>new FormData(node).get('code'))).toBe('重置确认');
});

const overlay=createFixture(`import {RichTextEditor,createRichTextState} from '@coffeehc/xui-react/richtext';import {CodeEditor} from '@coffeehc/xui-react/code-editor';import {Sheet} from '@coffeehc/xui-react/sheet';import {Button} from '@coffeehc/xui-react/button';import {ThemeScope,compileComponentTheme} from '@coffeehc/xui-react/layout';`);
test('专项编辑器在详情 Portal 保留主题、表单草稿和关闭回焦',async({page})=>{
 await overlay(page,`const css=compileComponentTheme('specialty',[{component:'richText',part:'editor',style:{borderRadius:'var(--radius-lg)'}},{component:'codeEditor',part:'viewport',style:{borderRadius:'var(--radius-lg)'}}]);function App(){const [open,setOpen]=React.useState(false),[body,setBody]=React.useState(()=>createRichTextState('正文')),[code,setCode]=React.useState('配置'),trigger=React.useRef(null);return <><style>{css}</style><ThemeScope name="specialty"><Button ref={trigger} onClick={()=>setOpen(true)}>打开详情</Button><Sheet.Root open={open} onOpenChange={setOpen}><Sheet.Content aria-label="记录详情" finalFocus={trigger}><Sheet.Header><Sheet.Title>记录详情</Sheet.Title></Sheet.Header><Sheet.Body><RichTextEditor label="正文" value={body} onValueChange={setBody}/><CodeEditor label="配置" value={code} onValueChange={setCode}/></Sheet.Body><Sheet.Footer><Button onClick={()=>setOpen(false)}>完成</Button></Sheet.Footer></Sheet.Content></Sheet.Root></ThemeScope></>;}`);
 const trigger=page.getByRole('button',{name:'打开详情',exact:true});await trigger.click();const dialog=page.getByRole('dialog',{name:'记录详情',exact:true}),input=dialog.getByRole('textbox',{name:'正文',exact:true});await input.click();await input.press('End');await page.keyboard.insertText('草稿');await expect(input).toHaveText('正文草稿');
 const radius=await input.evaluate(node=>{const probe=document.createElement('span');probe.style.borderRadius='var(--radius-lg)';node.parentElement.append(probe);const value=getComputedStyle(probe).borderTopLeftRadius;probe.remove();return value;});await expect(input).toHaveCSS('border-top-left-radius',radius);await expect(dialog.locator('[data-xui-code-editor-part=viewport]')).toHaveCSS('border-top-left-radius',radius);await dialog.getByRole('button',{name:'完成',exact:true}).click();await expect(trigger).toBeFocused();await trigger.click();await expect(page.getByRole('textbox',{name:'正文',exact:true})).toHaveText('正文草稿');
});

test('非必填的损坏富文档同样锁定编辑和提交，恢复后可以提交',async({page})=>{
 await rich(page,`function App(){const [value,setValue]=React.useState({root:{type:'root',version:1,children:[{type:'missing-node',version:1}]}}),[count,setCount]=React.useState(0);window.test={recover:()=>setValue(createRichTextState('有效文档'))};return <form onSubmit={event=>{event.preventDefault();setCount(count+1);}}><RichTextEditor label="正文" name="body" value={value} onValueChange={setValue}/><Button type="submit">提交</Button><output>{count}</output></form>;}`);
 const input=page.getByRole('textbox',{name:'正文',exact:true});await expect(input).toHaveAttribute('contenteditable','false');await page.getByRole('button',{name:'提交',exact:true}).click();await expect(page.locator('output')).toHaveText('0');await page.evaluate(()=>window.test.recover());await expect(input).toHaveText('有效文档');await expect(input).toHaveAttribute('contenteditable','true');await page.getByRole('button',{name:'提交',exact:true}).click();await expect(page.locator('output')).toHaveText('1');
});

test('散点与蜡烛图的检查渲染可显式返回 null，不恢复默认内容',async({page})=>{
 await charts(page,`window.inspections=[];const renderInspection=value=>{window.inspections.push(value);return null;};function App(){return <><ScatterChart title="散点" renderInspection={renderInspection} series={[{id:'s',label:'S',points:[{id:'a',x:0,y:0}]}]}/><CandlestickChart title="蜡烛" renderInspection={renderInspection} candles={[{id:'a',label:'A',x:0,open:1,high:2,low:0,close:1}]}/></>;}`);
 const plots=page.locator('svg.xui-chart-plot');await plots.nth(0).focus();await plots.nth(1).focus();await expect.poll(()=>page.evaluate(()=>window.inspections.length)).toBeGreaterThanOrEqual(2);for(const node of await page.locator('.xui-chart-inspection').all())await expect(node).toHaveText('');
});

test('CodeMirror 填满面板并在输入、中文组字和撤销时保持扩展',async({page,browserName})=>{
 await page.setViewportSize({width:1280,height:850});
 const fixture=createFixture("import {CodeEditor} from '@coffeehc/xui-react/code-editor';import {EditorView} from '@codemirror/view';");
 await fixture(page,`const original=Array.from({length:100},(_,i)=>'行'+i).join('\\n');
 const alternative=EditorView.lineWrapping;
 const observer=EditorView.updateListener.of(update=>{window.reconfigs+=update.transactions.filter(t=>t.reconfigured).length;});
 function App(){
   const [value,setValue]=React.useState(original),[readOnly,setReadOnly]=React.useState(false),[layout,setLayout]=React.useState('fill');
   const [extra,setExtra]=React.useState(false);window.changeExtensions=setExtra;
   window.reconfigs??=0; window.changeMode=setReadOnly; window.changeLayout=setLayout;window.value=value;
   return <div style={{height:699}}><CodeEditor layout={layout} label="文件" readOnly={readOnly} value={value} onValueChange={setValue} extensions={extra?[observer,alternative]:[observer]}/></div>;
 }`);
 const input=page.getByRole('textbox',{name:'文件'}),scroller=page.locator('.cm-scroller');
 const fill=await scroller.boundingBox();
 expect(fill.height).toBeGreaterThan(600);
 expect(await scroller.evaluate(el=>el.scrollHeight>el.clientHeight)).toBe(true);
 const title=page.locator('.xui-code-editor label'),status=page.locator('[data-xui-code-editor-part="status"]').last();
 const headerBox=await title.boundingBox(),statusBox=await status.boundingBox();
 expect(headerBox.y+headerBox.height).toBeLessThanOrEqual(fill.y);
 expect(statusBox.y).toBeGreaterThanOrEqual(fill.y+fill.height-1);
 await scroller.evaluate(el=>{el.scrollTop=el.scrollHeight;});
 expect(await scroller.evaluate(el=>el.scrollTop)).toBeGreaterThan(0);
 expect(await title.boundingBox()).toEqual(headerBox);
 expect(await status.boundingBox()).toEqual(statusBox);
 await input.focus();
 await input.press('ControlOrMeta+Home');
 await page.keyboard.insertText('A');
 await composeDraft(input,'中文');
 await commitDraft(input,'中文',browserName);
 await expect.poll(()=>page.evaluate(()=>window.value.startsWith('A中文'))).toBe(true);
 await input.press('ControlOrMeta+z');
 await expect.poll(()=>page.evaluate(()=>window.value.includes('中文'))).toBe(false);
 expect(await page.evaluate(()=>window.reconfigs)).toBe(0);
 await page.evaluate(()=>window.changeMode(true));
 await expect(input).toHaveAttribute('contenteditable','false');
 expect(await page.evaluate(()=>window.reconfigs)).toBe(1);
 await page.evaluate(()=>window.changeExtensions(true));
 await expect.poll(()=>page.evaluate(()=>window.reconfigs)).toBe(2);
 await page.evaluate(()=>window.changeLayout('bounded'));
 await expect.poll(async()=>(await scroller.boundingBox()).height).toBeLessThan(fill.height);
});
