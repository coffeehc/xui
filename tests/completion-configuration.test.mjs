import test from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {ThemeScope,ControlSizeProvider,compileComponentTheme,compoundPart} from '../packages/ui-react/dist/foundation.js';
import {Comment,Timeline,FileCard,Highlight} from '../packages/ui-react/dist/content-display.js';
import {SwipeActions,SnapPaging} from '../packages/ui-react/dist/mobile-navigation.js';
import {VirtualList,InfiniteScroll} from '../packages/ui-react/dist/collection-tools.js';
import {SortableList} from '../packages/ui-react/dist/arrange.js';
import {ImageCompare,ImageCropper,SignaturePad,AudioPlayer} from '../packages/ui-react/dist/creative-media.js';
import {AspectRatio,Thumbnail} from '../packages/ui-react/dist/media-viewer.js';
import {Kanban} from '../packages/ui-react/dist/kanban.js';
import {FormRepeater} from '../packages/ui-react/dist/form-repeater.js';
import {JsonEditor} from '../packages/ui-react/dist/json-editor.js';
import {QRCode} from '../packages/ui-react/dist/qr-code.js';
import {Table,TableRow,TableCell} from '../packages/ui-react/dist/table.js';
import {ClickableCard} from '../packages/ui-react/dist/action-group.js';
import {Blockquote} from '../packages/ui-react/dist/reading.js';
const h=React.createElement,noop=()=>{},rows=[{id:'a',title:'甲',column:'unknown'},{id:'b',title:'乙',column:'todo'}],key=row=>row.id,item=row=>row.title;
const scope=node=>h(ThemeScope,{name:'test'},h(ControlSizeProvider,{size:'lg'},node));

test('可选次要内容和引用署名保留零值，布尔与空片段不生成空白区域',()=>{
 for(const empty of [undefined,null,false,true,'',h(React.Fragment,null),[null,false]]){
  assert.doesNotMatch(render(h(ClickableCard,{title:'记录',onAction:noop},empty)),/xui-card-secondary/);
  assert.doesNotMatch(render(h(Blockquote,{attribution:empty},'正文')),/<figcaption/);
 }
 assert.match(render(h(ClickableCard,{title:'记录',onAction:noop},0)),/xui-card-secondary">0<\/div>/);
 assert.match(render(h(Blockquote,{attribution:0},'正文')),/<figcaption[^>]*>0<\/figcaption>/);
});

test('内容槽保留零值、稳定身份与原语义，主题和尺寸不增加包装DOM',()=>{
 const html=render(scope(h('main',null,h(Comment,{author:0,avatar:0,time:0,actions:0},0),h(Timeline,{label:'历史',items:[{id:'zero',title:0,time:0,children:0}]}))));
 for(const part of ['avatar','author','time','body','actions'])assert.match(html,new RegExp(`data-xui-comment-part="${part}"[^>]*>0<`));
 assert.match(html,/<main><article[^>]*data-control-size="lg"/);assert.match(html,/<ol[^>]*aria-label="历史"/);assert.doesNotMatch(html,/controlSize=|rootProps=/);
 assert.match(render(h(Highlight,{text:'<img> 中文 中文',query:'中文'})),/&lt;img&gt; <mark[^>]*>中文<\/mark>/);
});
test('根呈现属性合并类名，但几何事实继续归语义参数',()=>{
 const html=render(h(AspectRatio,{ratio:2,rootProps:{id:'frame',className:'host',style:{borderColor:'red',aspectRatio:9}}}));
 assert.match(html,/class="xui-aspect-ratio host"/);assert.match(html,/id="frame"/);assert.match(html,/border-color:red/);assert.match(html,/aspect-ratio:2/);
 const list=render(h(VirtualList,{label:'记录',items:rows,itemKey:key,renderItem:item,height:100,itemHeight:30,rootProps:{style:{height:900,borderColor:'red'}}}));
 assert.match(list,/height:100px/);assert.doesNotMatch(list,/height:900px/);assert.match(list,/aria-setsize="2"/);
 assert.throws(()=>render(h(VirtualList,{label:'记录',items:[rows[0],rows[0]],itemKey:key,renderItem:item,height:100,itemHeight:30})),/distinct/);
});
test('任务看板保留未知列并在只读时封住选择与拖放入口',()=>{
 const html=render(h(Kanban,{label:'队列',columns:[{id:'todo',title:'待办'}],items:rows,itemKey:key,getColumnId:row=>row.column,renderItem:item,onMove:noop,readOnly:true,unknownLabel:'Unassigned',moveLabel:'Move'}));
 assert.match(html,/Unassigned/);assert.match(html,/value="unknown" selected/);assert.match(html,/aria-label="队列 a Move" disabled/);assert.match(html,/draggable="false"/);assert.match(html,/data-readonly="true"/);
});
test('只读排序、滑动动作和分页保留内容及同一受控值',()=>{
 const html=render(h('main',null,h(SortableList,{label:'顺序',items:rows,itemKey:key,renderItem:item,onValueChange:noop,readOnly:true,nextLabel:'Down'}),h(SwipeActions,{label:'记录',readOnly:true,actions:[{id:'remove',label:'删除',onAction:noop}]},'正文'),h(SnapPaging,{label:'步骤',value:1,readOnly:true,items:[{id:'a',label:'甲',content:'甲页'},{id:'b',label:'乙',content:'乙页'}],onValueChange:noop,renderSummary:(n,total)=>`${n} of ${total}`})));
 assert.match(html,/draggable="false"/);assert.match(html,/>Down<\/button>/);assert.match(html,/2 of 2/);assert.match(html,/aria-label="甲"[^>]*inert/);assert.match(html,/aria-label="步骤 上一页"[^>]*disabled|disabled[^>]*aria-label="步骤 上一页"/);assert.match(html,/>正文/);
});
test('媒体编辑只读保护和零值文字稿保持原生控件',()=>{
 const html=render(scope(h('main',null,h(ImageCompare,{label:'对比',before:{src:'a',alt:'甲'},after:{src:'b',alt:'乙'},value:0,onValueChange:noop,readOnly:true}),h(ImageCropper,{label:'裁剪',src:'a',alt:'甲',value:{x:0,y:0,width:1,height:1},onValueChange:noop,readOnly:true}),h(SignaturePad,{label:'签名',value:[[{x:0,y:0},{x:1,y:1}]],name:'signature',onValueChange:noop,readOnly:true,labels:{undo:'Undo',clear:'Clear'}}),h(AudioPlayer,{label:'录音',src:'voice',transcript:0,controls:false,children:h('track',{kind:'captions',src:'captions'})}))));
 assert.match(html,/inset\(0 100% 0 0\)/);assert.match(html,/data-readonly="true"/);assert.match(html,/name="signature"/);assert.match(html,/&quot;x&quot;:0/);assert.match(html,/<audio[^>]*src="voice"/);assert.doesNotMatch(html,/<audio[^>]*controls/);assert.match(html,/录音 文字稿/);assert.match(html,/>0<\/div>/);assert.match(html,/>Undo<\/button>/);
});
test('附件、缩略图的移除与表单行编辑遵守只读边界',()=>{
 const html=render(h('main',null,h(FileCard,{name:'原件',size:0,status:'error',onRemove:noop,readOnly:true,errorLabel:'Failed',formatSize:n=>`${n} bytes`}),h(Thumbnail,{src:'a',alt:'甲',onRemove:noop,readOnly:true}),h(FormRepeater,{label:'字段',items:rows,itemKey:key,renderItem:item,onAdd:noop,onRemove:noop,readOnly:true,removeText:'Remove'}),h(JsonEditor,{label:'JSON',value:'{"n":0}',onValueChange:noop,readOnly:true})));
 assert.match(html,/0 bytes/);assert.match(html,/Failed/);assert.match(html,/>Remove<\/button>/);assert.match(html,/readonly/);assert.match(html,/data-xui-form-repeater-part="add"/);
});
test('手动无限加载与可定制失败文案不制造额外请求',()=>{
 const html=render(h(InfiniteScroll,{hasMore:true,loadMore:async()=>{},automatic:false,disabled:true,label:'More',rootProps:{className:'host'}},0));
 assert.match(html,/class="xui-infinite-scroll host"/);assert.match(html,/aria-busy="false"/);assert.match(html,/disabled/);assert.match(html,/>More<\/button>/);assert.match(html,/>0<div/);
});
test('原生表格与 DataTable 的主题属性互不覆盖，状态选择器读取真实事实',()=>{
 const css=compileComponentTheme('test',[{component:'table',part:'row',state:'selected',style:{color:'red'}},{component:'dataTable',part:'row',state:'selected',style:{color:'blue'}},{component:'swipeActions',part:'trigger',state:'expanded',style:{color:'red'}},{component:'mobileNav',part:'item',state:'current',style:{color:'red'}}]);
 assert.match(css,/data-xui-native-table-part/);assert.match(css,/data-xui-table-part/);assert.match(css,/data-expanded="true"/);assert.match(css,/data-current="true"/);
 const html=render(h(Table,null,h('tbody',null,h(TableRow,{...compoundPart('dataTable','row'),selected:true},h(TableCell,{...compoundPart('dataTable','cell')},'值')))));
 assert.match(html,/data-xui-table-part="row"/);assert.match(html,/data-xui-native-table-part="row"/);assert.match(html,/data-xui-table-part="cell"/);
 assert.throws(()=>compileComponentTheme('test',[{component:'markdown',part:'root',state:'selected',style:{}}]),/state/);
});
test('二维码呈现主题不能改变黑白矩阵、静区和原文编码',()=>{
 const a=render(h(QRCode,{label:'二维码',value:'hello'})),b=render(h(QRCode,{label:'二维码',value:'hello',rootProps:{className:'host',style:{color:'red'}}}));
 assert.equal(a.match(/<img[^>]*src="([^"]+)"/)[1],b.match(/<img[^>]*src="([^"]+)"/)[1]);assert.match(a,/data-xui-qr-code-part="image"/);
});
