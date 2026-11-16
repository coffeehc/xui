import test from 'node:test';
import assert from 'node:assert/strict';
import {createElement as h} from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {compileComponentTheme,ControlSizeProvider} from '@coffeehc/xui-react/layout';
import {GroupedCombobox} from '@coffeehc/xui-react/grouped-combobox';
import {CommandPicker} from '@coffeehc/xui-react/command';
import {ComplexSelector} from '@coffeehc/xui-react/selector';
import {Card} from '@coffeehc/xui-react/display';
import {Avatar} from '@coffeehc/xui-react/avatar';

test('选择器与组合组件只接受适用部件状态，peer 状态读取原属性',()=>{
 const css=compileComponentTheme('selection',[
 {component:'select',part:'item',state:'selected',style:{color:'inherit'}},{component:'combobox',part:'item',state:'active',style:{color:'inherit'}},
 {component:'accordion',part:'trigger',state:'expanded',style:{color:'inherit'}},{component:'accordion',part:'item',state:'expanded',style:{color:'inherit'}},
 {component:'toggleGroup',part:'item',state:'checked',style:{color:'inherit'}},{component:'toast',part:'root',state:'expanded',style:{color:'inherit'}}]);
 for(const attr of ['[data-selected]','[data-highlighted]','[data-panel-open]','[data-open]','[data-pressed]','[data-expanded]'])assert.ok(css.includes(attr),attr);
 for(const rule of [{component:'select',part:'groupLabel',state:'selected'},{component:'combobox',part:'list',state:'active'},{component:'card',part:'title',state:'expanded'},{component:'avatar',part:'fallback',state:'checked'}])assert.throws(()=>compileComponentTheme('selection',[{...rule,style:{}}]),/state/);
});
test('分组与命令内容回调保留候选 ID、规范名称和历史选择',()=>{
 const group=render(h(GroupedCombobox,{label:'分配',groups:[{id:'g',label:'成员组',open:true,items:[{id:'opaque',label:'林澄'}]}],inputValue:'',value:'opaque',controlSize:'lg',renderItem:item=>h('strong',null,'人员 '+item.label),renderGroupLabel:group=>h('em',null,group.label)}));
 assert.match(group,/<strong>人员 林澄<\/strong>/);assert.match(group,/aria-label="林澄"/);assert.match(group,/data-xui-grouped-combobox-part="root"[^>]*data-control-size="lg"/);
 const command=render(h(CommandPicker,{label:'选择',items:[],value:['legacy'],readOnly:true,selectedLabel:'已确认成员',renderSelected:id=>h('strong',null,id)}));
 assert.match(command,/aria-label="已确认成员"/);assert.match(command,/<strong>legacy<\/strong>/);assert.match(command,/aria-label="移除 legacy"[^>]*disabled|disabled[^>]*aria-label="移除 legacy"/);
});
test('组合选择器只读保留确认值并保留无名约束，错误回到原字段',()=>{
 const html=render(h(ComplexSelector,{label:'负责人',value:'opaque',name:'owner',form:'record',displayValue:'林澄',onValueChange(){},readOnly:true,required:true,controlSize:'sm',fieldProps:{help:'选择复核人'},children:()=>null}));
 assert.match(html,/<input(?=[^>]*name="owner")(?=[^>]*form="record")[^>]*value="opaque"/);assert.match(html,/xui-selector-value/);assert.match(html,/选择复核人/);assert.match(html,/disabled=""/);
});
test('卡片自定义标题保留可访问名称，说明与其他内容槽保留零值',()=>{
 const html=render(h(Card,{title:'规范名称',description:0,children:0,footerMeta:0,controlSize:'lg',renderTitle:()=>h('strong',null,'显示标题')}));
 assert.match(html,/aria-label="规范名称"/);assert.match(html,/<strong>显示标题<\/strong>/);assert.match(html,/xui-card-description[^>]*>0<\/p>/);assert.match(html,/xui-card-body[^>]*>0<\/div>/);assert.match(html,/xui-card-meta[^>]*>0<\/div>/);
});
test('头像显式 size 优先，省略时继承局部控件尺寸',()=>{
 const html=render(h(ControlSizeProvider,{size:'sm'},h(Avatar.Root,{size:'lg',controlSize:'sm',id:'explicit'}),h(Avatar.Root,{id:'inherited'})));
 assert.match(html,/id="explicit"[^>]*data-control-size="lg"/);assert.match(html,/id="inherited"[^>]*data-control-size="sm"/);
});
