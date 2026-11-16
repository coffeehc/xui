import test from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {readFile} from 'node:fs/promises';
import {DateInput,DateRangeInput} from '../packages/ui-react/dist/date-fields.js';
import {Calendar} from '../packages/ui-react/dist/calendar.js';
import {Resizable} from '../packages/ui-react/dist/panels.js';
import {TreeList} from '../packages/ui-react/dist/tree-list.js';
import {Upload} from '../packages/ui-react/dist/upload.js';
import {compileComponentTheme} from '../packages/ui-react/dist/foundation.js';
import {checkThemeParts} from '../scripts/check-docs.mjs';
const h=React.createElement;
const range={label:'期间',startName:'from',endName:'to',value:{start:'2026-11-16',end:'2026-11-20'},onValueChange(){}};

test('日期范围文案、字段布局和禁用规则保留 ISO 身份与原生关联',()=>{
 const html=render(h(DateRangeInput,{...range,labels:{start:'Effective',end:'Until',unavailable:'Unavailable'},isDateDisabled:date=>date==='2026-11-16',startFieldProps:{orientation:'horizontal',labelWidth:120,help:'Start help'}}));
 assert.match(html,/Effective/);assert.match(html,/Unavailable/);assert.match(html,/Start help/);assert.match(html,/value="2026-11-16"/);assert.match(html,/data-xui-range-part="error"/);
 assert.match(render(h(DateInput,{label:'日期',value:'2026-11-16',readOnly:true,fieldProps:{orientation:'vertical',labelActions:h('button',null,'说明')}})),/>说明</);
 for(const props of [{weekStartsOn:7},{min:'2026-12-01',max:'2026-11-01'},{today:'2026-02-30'}])assert.throws(()=>render(h(DateRangeInput,{...range,...props})));
 const readonly=render(h(DateRangeInput,{...range,readOnly:true,value:{start:'2026-11-20',end:'2026-11-16'},labels:{reversed:'Reversed'}}));
 assert.match(readonly,/Reversed/);assert.match(readonly,/xui-selector-value/);assert.match(readonly,/name="from"/);
});
test('日历自定义日期内容不替换可访问名称、选中和端点事实',()=>{
 const html=render(h(Calendar,{mode:'range',value:range.value,today:'2026-11-16',defaultMonth:'2026-11',controlSize:'sm',renderDay:day=>h('span',null,day.date)}));
 assert.match(html,/data-xui-calendar-part="root"/);assert.match(html,/data-control-size="sm"/);assert.match(html,/aria-label="2026-11-16" aria-selected="true"/);
 assert.match(html,/data-selected="true" data-outside=[^>]*|data-selected="true" data-endpoint="true"/);
 assert.match(html,/data-xui-calendar-part="day"/);assert.match(html,/<span>2026-11-16<\/span>/);
});
test('纵向分栏仍使用相同比例，禁用把手退出键盘顺序',()=>{
 const html=render(h(Resizable,{label:'面板',first:'A',second:'B',orientation:'vertical',value:60,disabled:true,step:5}));
 assert.match(html,/aria-orientation="horizontal"/);assert.match(html,/aria-valuenow="60"/);assert.match(html,/aria-disabled="true"/);assert.match(html,/tabindex="-1"/);
 for(const step of [0,-1,Infinity,101])assert.throws(()=>render(h(Resizable,{label:'面板',first:'A',second:'B',step})),/step/);
});
test('树主题事实属于各自节点，上传部件保留已有槽和原生入口',()=>{
 const tree=render(h(TreeList,{label:'目录',items:[{id:'a',label:'甲',children:[{id:'b',label:'乙'}]}],selectedId:'b',onSelect(){},expandedIds:['a'],onExpandedChange(){}}));
 assert.match(tree,/data-xui-tree-part="row" data-selected="true"/);assert.match(tree,/role="treeitem"[^>]*aria-expanded="true"/);
 const upload=render(h(Upload,{label:'附件',options:{path:'/fixture'}}));
 for(const part of ['root','label','picker','selectButton','hint','list','actions','uploadButton'])assert.match(upload,new RegExp(`data-xui-upload-part="${part}"`));
 assert.match(upload,/data-slot="picker"/);assert.match(upload,/type="file"/);
});
test('五类组件的具名部件与专属状态可编译，错误状态不能跨组件套用',()=>{
 const css=compileComponentTheme('plan',[{component:'calendar',part:'day',state:'endpoint',size:'sm',style:{color:'inherit'}},{component:'calendar',part:'day',state:'outside',style:{opacity:0.5}},{component:'treeList',part:'row',state:'active',style:{color:'inherit'}},{component:'treeList',part:'label',state:'selected',style:{color:'inherit'}},{component:'treeList',part:'toggle',state:'expanded',style:{color:'inherit'}},{component:'dateRange',part:'error',style:{color:'inherit'}},{component:'upload',part:'root',state:'readOnly',style:{opacity:0.5}},{component:'resizable',part:'handle',state:'disabled',style:{opacity:0.5}}]);
 assert.match(css,/data-xui-calendar-part="day"/);assert.match(css,/data-endpoint="true"/);assert.match(css,/data-xui-tree-part="row".*data-active="true"/);
 for(const rule of [{component:'calendar',part:'month',state:'outside'},{component:'resizable',part:'handle',state:'active'}])assert.throws(()=>compileComponentTheme('plan',[{...rule,style:{}}]),/state/);
});
test('部件总表守卫同时拒绝缺失、陈旧和重复的公开部件',async()=>{
 const implementation=await readFile('packages/ui-react/src/foundation.tsx','utf8'),documentation=await readFile('docs/FOUNDATIONS_V5.md','utf8');
 assert.equal(checkThemeParts(implementation,documentation),140);
 for(const altered of [documentation.replace('root、header、actions、label、control、help、status','root、label、control、help、status'),documentation.replace('| calendar |','| missing |'),documentation.replace('| button | root |','| button、button | root |')])assert.throws(()=>checkThemeParts(implementation,altered));
});
