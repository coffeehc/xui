import test from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {createRichTextState,markdownToRichTextState,richTextStateToMarkdown,richTextPlainText} from '../packages/ui-react/dist/richtext-markdown.js';
import {RichTextView} from '../packages/ui-react/dist/richtext-view.js';
import {Chart,AreaChart,DotChart,DonutChart,ScatterChart,CandlestickChart} from '../packages/ui-react/dist/chart.js';
import {CommentComposer,CommentThread,Comments} from '../packages/ui-react/dist/comments.js';
import {EmojiPicker} from '../packages/ui-react/dist/emoji-picker.js';
import {Schedule} from '../packages/ui-react/dist/schedule.js';
import {LogStream} from '../packages/ui-react/dist/log-stream.js';
import {getCartesianGeometry,getPiePath} from '../packages/ui-react/dist/chart-geometry.js';
import {getChartDomain} from '../packages/runtime/dist/chart.js';
import {compileComponentTheme} from '../packages/ui-react/dist/foundation.js';
const h=React.createElement,noop=()=>{};

test('富文本文档与 Markdown 在无 DOM 的服务端计算，保留格式、列表、代码与中文',()=>{
 assert.equal(typeof document,'undefined');
 for(const text of ['', '0', '<img src=x onerror=alert(1)>', '中文\n第二行'])assert.equal(richTextPlainText(createRichTextState(text)),text);
 const markdown='# 标题\n\n**粗体** 与 [资料](https://example.com)\n\n- 第一项\n- 第二项\n\n```js\nconst n = 0;\n```';
 const state=markdownToRichTextState(markdown),output=richTextStateToMarkdown(state);
 assert.match(output,/# 标题/);assert.match(output,/\*\*粗体\*\*/);assert.match(output,/资料.*https:\/\/example.com/);assert.match(output,/const n = 0/);
 assert.equal(richTextPlainText(markdownToRichTextState(output)),richTextPlainText(state));
 assert.match(JSON.stringify(state),/"type":"list"/);assert.match(JSON.stringify(state),/"type":"code"/);
});
test('只读富文本投影不执行 HTML、危险链接或自定义节点，保留安全链接和零字符',()=>{
 const state=markdownToRichTextState('**0** [危险](javascript:alert) [安全](https://example.com)\n\n<script>bad()</script>');
 const html=render(h(RichTextView,{value:state}));
 assert.match(html,/<strong>0<\/strong>/);assert.match(html,/href="https:\/\/example.com"/);assert.doesNotMatch(html,/href="javascript:|<script>/);assert.match(html,/&lt;script&gt;/);
 const bad={root:{children:[{type:'unknown-node',version:1}],type:'root',version:1}};
 assert.match(render(h(RichTextView,{value:bad,errorLabel:'文档损坏'})),/文档损坏/);
 assert.throws(()=>richTextPlainText(bad));
 assert.match(render(h(RichTextView,{value:createRichTextState('正常')})),/正常/);
});
test('D3 面积断点与混合柱宽只基于柱序列，环图存在真实内孔',()=>{
 const categories=[{id:'a',label:'A'},{id:'b',label:'B'},{id:'c',label:'C'}],bars={id:'bars',label:'柱',values:[2,null,4]},line={id:'line',label:'线',values:[3,4,5]},series=[bars,line],domain=getChartDomain(series),plot={width:300,height:100,marker:3,band:.8,fill:.9};
 const mixed=getCartesianGeometry(categories,series,domain,plot,'linear',[bars]),alone=getCartesianGeometry(categories,[bars],domain,plot,'linear',[bars]);
 assert.deepEqual(mixed.bar('a','bars'),alone.bar('a','bars'));
 assert.equal(mixed.projectedArea(bars.values.map(value=>value===null?null:mixed.y(value))).match(/M/g).length,2);
 const donut=getPiePath(40,20)({start:0,end:1});assert.equal(donut.match(/M/g).length,2);assert.doesNotMatch(donut,/NaN|Infinity/);
 assert.throws(()=>getPiePath(40,41),/radius/);
});
test('图表入口拒绝非法标记、孔径、数值坐标和 OHLC；原始 null 不被伪造为零',()=>{
 const categories=[{id:'a',label:'A'}],series=[{id:'one',label:'一',values:[null]}];
 assert.throws(()=>render(h(Chart,{title:'混合',categories,series:[{...series[0],mark:'unknown'}]})),/mark/);
 assert.throws(()=>render(h(DonutChart,{title:'环',slices:[],innerRadius:1})),/innerRadius/);
 assert.throws(()=>render(h(ScatterChart,{title:'散点',series:[{id:'a',label:'一',points:[{id:'p',x:Infinity,y:0}]}]})),/finite/);
 assert.throws(()=>render(h(ScatterChart,{title:'散点',series:[{id:'a',label:'一',points:[{id:'p',x:0,y:1},{id:'p',x:2,y:3}]}]})),/unique/);
 assert.throws(()=>render(h(CandlestickChart,{title:'蜡烛',candles:[{id:'a',label:'A',x:1,open:1,high:0,low:0,close:1}]})),/OHLC/);
 for(const Component of [AreaChart,DotChart])assert.match(render(h(Component,{title:'缺失',categories,series})),/No chart data/);
 const html=render(h(Chart,{title:'数值表',categories,series:[{id:'a',label:'序列',mark:'line',values:[0]}],defaultDataView:true}));assert.match(html,/data-xui-chart-part="dataTable"/);assert.match(html,/>0<\/span>|>0<\/td>|>0<\/div>/);
});
test('专项主题部件与尺寸真实登记，图表 active/expanded 不扩散到其他部件',()=>{
 const css=compileComponentTheme('specialty',[{component:'richText',part:'editor',size:'sm',state:'readOnly',style:{color:'inherit'}},{component:'codeEditor',part:'viewport',style:{borderRadius:'var(--input-radius)'}},{component:'chart',part:'point',state:'active',style:{color:'inherit'}},{component:'chart',part:'dataToggle',state:'expanded',style:{fontWeight:700}},{component:'schedule',part:'event',size:'lg',style:{color:'inherit'}}]);
 assert.match(css,/data-xui-rich-text-part="editor"/);assert.match(css,/data-xui-chart-part="point".*data-active="true"/);
 assert.throws(()=>compileComponentTheme('specialty',[{component:'chart',part:'legend',state:'active',style:{}}]),/state/);
});
test('评论与表情保留零值、宿主身份和只读约束，不提前清空草稿',()=>{
 const thread={id:'t',title:0,comments:[{id:'c',author:0,time:0,body:0,reactions:[{id:'like',emoji:'👍',label:'赞',count:0}]}]};
 const html=render(h(Comments,{label:'评论',threads:[thread],readOnly:true,onResolve:noop,onReact:noop,children:h(CommentComposer,{label:'回复',value:'保留草稿',onValueChange:noop,onSubmit:noop,feedback:0})}));
 assert.match(html,/保留草稿/);assert.match(html,/readOnly=""/);assert.match(html,/disabled=""/);assert.match(html,/>0</);
 assert.throws(()=>render(h(CommentThread,{thread:{...thread,comments:[thread.comments[0],thread.comments[0]]}})),/distinct/);
 assert.throws(()=>render(h(EmojiPicker,{label:'表情',options:[{id:'x',emoji:'a',label:'a'},{id:'x',emoji:'b',label:'b'}],onPick:noop})),/unique/);
});
test('日程按民用日期与不含结束日投影，跨月和闰日保持原身份',()=>{
 const props={label:'安排',date:'2024-02-29',view:'week',events:[{id:'event',title:'跨日',startDate:'2024-02-28',endDate:'2024-03-01',timeLabel:0}],onDateChange:noop};
 const html=render(h(Schedule,props));assert.equal((html.match(/跨日/g)??[]).length,2);assert.match(html,/2024-02-29/);assert.match(html,/>0 /);
 assert.throws(()=>render(h(Schedule,{...props,date:'2023-02-29'})),/date/i);
 assert.throws(()=>render(h(Schedule,{...props,events:[{...props.events[0],endDate:'2024-02-28'}]})),/endDate/);
 const boundary=render(h(Schedule,{...props,date:'0001-01-01',view:'month',events:[]}));assert.match(boundary,/aria-label="上一期" disabled=""|disabled="" aria-label="上一期"/);
});
test('日志窗口限制保留量，服务端不展开全部日志或解释原始 HTML',()=>{
 const entries=Array.from({length:10000},(_,index)=>({id:String(index),message:index===9999?'<script>raw</script>':`entry-${index}`}));
 const html=render(h(LogStream,{label:'日志',entries,height:100,rowHeight:20,maxEntries:10,defaultFollow:false}));assert.match(html,/前 9990 条/);assert.doesNotMatch(html,/entry-0</);assert.ok((html.match(/data-log-id=/g)??[]).length<=10);
 assert.throws(()=>render(h(LogStream,{label:'日志',entries:[],height:0,rowHeight:20})),/positive/);
 assert.throws(()=>render(h(LogStream,{label:'日志',entries:[{id:'a',message:'a'},{id:'a',message:'b'}],height:100,rowHeight:20})),/distinct/);
});

test('数值图使用 D3 的原值刻度，不将归一化浮点尾数显示为轴标签',()=>{
 const html=render(h(ScatterChart,{title:'关系',series:[{id:'s',label:'测量',points:[{id:'a',x:0,y:0},{id:'b',x:8,y:3}]}]}));
 const ticks=[...html.matchAll(/class="xui-chart-tick"[^>]*>([^<]+)<\/span>/g)].map(match=>match[1]);assert.ok(ticks.length>1);for(const tick of ticks)assert.doesNotMatch(tick,/\.\d{10}/);
});
