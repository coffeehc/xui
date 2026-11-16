import test from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {DataTable} from '../packages/ui-react/dist/data-table.js';
import {getDataTableSelectionState,setDataTableSelection} from '../packages/runtime/dist/data-table.js';
import {choiceGroupState,selectAllChoices,toggleChoice} from '../packages/runtime/dist/choice-group.js';
import {createMenuController} from '../packages/runtime/dist/menu.js';
import {List} from '../packages/ui-react/dist/lists.js';
import {Item} from '../packages/ui-react/dist/display.js';
import {compileComponentTheme} from '../packages/ui-react/dist/foundation.js';
const h=React.createElement;
const columns=[{id:'name',header:'名称',sortable:true,overflow:'ellipsis',align:'end',headerAlign:'center',cell:row=>row.name},{id:'id',header:'编号',cell:row=>row.id}];
const rows=[{id:0,name:'零号'},{id:2,name:'二号'}];
const table=props=>render(h(DataTable,{rows,columns,rowKey:row=>row.id,label:'记录',...props}));

test('列偏好只改变结构，原始数据顺序和受控排序事实保留',()=>{
 const html=table({columnOrder:['old','id','name'],sorting:{value:{columnId:'name',direction:'descending'},onValueChange(){}}});
 assert.ok(html.indexOf('aria-label="编号"')<html.indexOf('aria-label="名称"'));
 assert.match(html,/aria-sort="descending"/);assert.match(html,/data-align="center"/);assert.match(html,/data-align="end" data-overflow="ellipsis"/);
 assert.ok(html.indexOf('零号')<html.indexOf('二号'));assert.match(html,/xui-table-cell-ellipsis/);
 assert.doesNotMatch(table({columnVisibility:{id:false}}),/aria-label="编号"/);
 assert.throws(()=>table({columnOrder:['name','name']}),/Duplicate/);
 assert.throws(()=>table({columnVisibility:{id:false,name:false}}),/visible column/);
});

test('本页选择保留屏外键和数字零；选择状态由同一受控集合投影',()=>{
 assert.deepEqual(getDataTableSelectionState([0,2],[0,'old']),{all:false,mixed:true,count:1});
 assert.deepEqual(setDataTableSelection(['old',0],[0,2],true),['old',0,2]);
 assert.deepEqual(setDataTableSelection(['old',0,2],[0,2],false),['old']);
 const html=table({rowState:()=>({selected:false}),selection:{value:[0,'old'],onValueChange(){},rowLabel:row=>`选择 ${row.id}`,selectAllLabel:'全选',isRowSelectable:row=>row.id!==2}});
 assert.match(html,/aria-label="选择 0"[^>]*checked=""/);assert.match(html,/aria-label="选择 2"[^>]*disabled=""/);
 assert.match(html,/<tr[^>]*data-selected="true"/);
 const options=[{key:'a',label:'甲'},{key:'b',label:'乙',disabled:true}];
 assert.equal(choiceGroupState(options,['a','old']).all,true);
 assert.deepEqual(selectAllChoices(options,['old','b'],true),['old','b','a']);
 assert.deepEqual(toggleChoice(['a','old'],'a',false),['old']);
});

const config=()=>({items:[{id:'visible',kind:'checkbox',label:'显示编号',description:'技术标识',shortcut:'编号',actionId:'toggle',checked:false},
 {id:'order',kind:'radio-group',label:'排序',value:'one',items:[{id:'one',kind:'radio',label:'第一项',value:'one',actionId:'order'},{id:'two',kind:'radio',label:'第二项',value:'two',actionId:'order'}]}]});
test('菜单勾选和单选仅提出变更，宿主未确认时旧事实保留',()=>{
 const events=[],menu=createMenuController({config:config(),defaultOpen:true,onAction:event=>events.push(event)});
 assert.equal(menu.activate('visible'),true);assert.equal(events[0].checked,true);assert.equal(menu.getState().config.items[0].checked,false);assert.equal(menu.getState().open,true);
 menu.activate('two');assert.equal(events[1].value,'two');assert.equal(menu.getState().config.items[1].value,'one');assert.equal(menu.getState().open,true);
 const next=config();next.items[0].checked=true;next.items[1].value='two';menu.setConfig(next);next.items[1].items[1].label='外部修改';
 assert.equal(menu.getState().config.items[1].items[1].label,'第二项');assert.ok(Object.isFrozen(menu.getState().config.items[1].items));menu.destroy();
});
test('新增菜单数据仍严格校验，错误配置不会替换已发布快照',()=>{
 const menu=createMenuController({config:config()}),before=menu.getState();
 const invalid=[{...config().items[0],checked:undefined},{...config().items[0],checked:1},{...config().items[0],description:{}},{...config().items[0],shortcut:''},
 {...config().items[1],items:[config().items[1].items[0],{...config().items[1].items[1],value:'one'}]},
 {...config().items[1],items:[{id:'bad',kind:'item',label:'错误',actionId:'bad'}]}];
 for(const item of invalid){assert.throws(()=>menu.setConfig({items:[item]}),TypeError);assert.equal(menu.getState(),before);}menu.destroy();
});
test('勾选动作可显式关闭，禁用和隐藏项不会被激活',()=>{
 const input=config();input.items[0].closeOnClick=true;
 const menu=createMenuController({config:input,defaultOpen:true});menu.activate('visible');assert.equal(menu.getState().open,false);
 menu.setOpen(true);input.items[0].disabled=true;input.items[1].hidden=true;menu.setConfig(input);assert.equal(menu.activate('visible'),false);assert.equal(menu.activate('two'),false);menu.destroy();
});
test('列表保留 ul/li 和组合内容；禁用只向正式交互部件传递',()=>{
 const html=render(h(List.Root,{separators:false,gap:'content'},h(List.Item,{selected:true,disabled:true,expanded:true},h(Item,{title:h(List.Action,null,'打开'),metadata:0,actions:h(List.Link,{href:'/record'},'跳转')}))));
 assert.match(html,/<ul/);assert.match(html,/<li[^>]*data-selected="true"[^>]*data-expanded="true"[^>]*aria-disabled="true"/);
 assert.match(html,/<button[^>]*disabled=""/);assert.match(html,/<a[^>]*aria-disabled="true"/);assert.doesNotMatch(html,/href=|role="(?:option|listbox|button)"/);
 assert.match(html,/data-xui-part="metadata">0/);assert.match(html,/data-separators="false"/);
});
test('新增主题部件可定位排序、列表选中和菜单内容',()=>{
 const css=compileComponentTheme('records',[{component:'dataTable',part:'sortButton',style:{color:'var(--foreground)'}},{component:'list',part:'item',state:'selected',style:{padding:'1rem'}},{component:'list',part:'item',state:'expanded',style:{color:'inherit'}},{component:'menu',part:'item',state:'checked',style:{fontWeight:600}},...['label','description','shortcut','indicator'].map(part=>({component:'menu',part,style:{color:'inherit'}}))]);
 assert.match(css,/data-xui-list-part="item".*data-selected="true"/);assert.match(css,/data-xui-table-part="sortButton"/);
 assert.throws(()=>compileComponentTheme('records',[{component:'list',part:'link',state:'selected',style:{}}]),/state/);
});
