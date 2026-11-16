import test from 'node:test';
import assert from 'node:assert/strict';
import {createElement as h} from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import * as forms from '@coffeehc/xui-react/dynamic-form';
import {DiffViewer} from '@coffeehc/xui-react/diff-viewer';
import {QRCode,Barcode} from '@coffeehc/xui-react/machine-code';
import {Kanban,NotificationCenter} from '@coffeehc/xui-react/work-queue';
import * as root from '@coffeehc/xui-react';
import {FormRepeater} from '@coffeehc/xui-react/form-repeater';
import {KeyValueEditor} from '@coffeehc/xui-react/key-value-editor';
import {JsonEditor} from '@coffeehc/xui-react/json-editor';
import {QRCode as DirectQRCode} from '@coffeehc/xui-react/qr-code';
import {Barcode as DirectBarcode} from '@coffeehc/xui-react/barcode';
import {Kanban as DirectKanban} from '@coffeehc/xui-react/kanban';
import {NotificationCenter as DirectNotificationCenter} from '@coffeehc/xui-react/notification-center';

test('八项配置组件的根入口与子入口使用同一实现',()=>{
  const components={...forms,DiffViewer,QRCode,Barcode,Kanban,NotificationCenter};
  assert.equal(Object.keys(components).length,8);
  for(const [name,component] of Object.entries(components))assert.equal(root[name],component,name);
  for(const [name,component] of Object.entries({FormRepeater,KeyValueEditor,JsonEditor,QRCode:DirectQRCode,Barcode:DirectBarcode,Kanban:DirectKanban,NotificationCenter:DirectNotificationCenter}))assert.equal(root[name],component,name);
});

test('动态行以稳定身份渲染并拒绝重复 ID 与错误的数量约束',()=>{
  const props={label:'步骤',items:[{id:'a'},{id:'b'}],itemKey:item=>item.id,renderItem:item=>item.id,onAdd(){},onRemove(){}};
  assert.match(render(h(forms.FormRepeater,props)),/data-repeat-row="a"/);
  assert.throws(()=>render(h(forms.FormRepeater,{...props,items:[{id:'a'},{id:'a'}]})),/distinct row IDs/);
  assert.throws(()=>render(h(forms.FormRepeater,{...props,min:3,max:1})),/integer bounds/);
});

test('键值草稿保留原始行与身份，重复键与空键关联可访问错误',()=>{
  const rows=[{id:'a',key:' Accept ',value:'json'},{id:'b',key:'Accept',value:'text'},{id:'c',key:'',value:'retained'}];
  const html=render(h(forms.KeyValueEditor,{label:'请求头',value:rows,onValueChange(){},createId:()=>'',name:'headers'}));
  assert.match(html,/键名重复/);assert.match(html,/请填写键名/);
  assert.match(html,/name="headers"/);assert.match(html,/retained/);assert.match(html,/&quot;id&quot;:&quot;c&quot;/);
});

test('JSON 编辑保留无效草稿并支持顶层标量，不执行文本中的内容',()=>{
  const invalid=render(h(forms.JsonEditor,{label:'配置',value:'{"enabled":',onValueChange(){}}));
  assert.match(invalid,/aria-invalid="true"/);assert.match(invalid,/\{&quot;enabled&quot;:/);
  for(const value of ['null','true','0','"text"','[]'])assert.doesNotMatch(render(h(forms.JsonEditor,{label:'配置',value,onValueChange(){}})),/aria-invalid="true"/);
  assert.match(render(h(forms.JsonEditor,{label:'配置',value:'   ',required:true,onValueChange(){}})),/请填写有效 JSON/);
});

test('差异视图保留末尾换行事实、行号和安全文本',()=>{
  const html=render(h(DiffViewer,{label:'配置差异',before:'a',after:'a\n<script>\n'}));
  assert.match(html,/末尾无换行/);assert.match(html,/&lt;script&gt;/);assert.doesNotMatch(html,/<script>/);
  assert.match(html,/新增 2 行，删除 1 行/);
  assert.match(render(h(DiffViewer,{label:'空差异',before:'',after:''})),/新增 0 行，删除 0 行/);
});

test('编码图片本地生成并转义显示内容，拒绝不支持的条码输入',()=>{
  for(const Component of [QRCode,Barcode]){
    const html=render(h(Component,{label:'发布单',value:'<script>TEST</script>'}));
    assert.match(html,/data:image\/svg\+xml/);assert.doesNotMatch(html,/<script>/);
  }
  assert.throws(()=>render(h(Barcode,{label:'发布单',value:'中文'})),/ASCII/);
  assert.throws(()=>render(h(QRCode,{label:'发布单',value:''})),/nonempty/);
});

test('看板保留未知列任务，消息控件根据输入计算未读数',()=>{
  const html=render(h(Kanban,{label:'发布',columns:[{id:'unknown',title:'待审'}],items:[{id:'a',column:'unknown'},{id:'legacy',column:'retired'}],itemKey:item=>item.id,getColumnId:item=>item.column,renderItem:item=>item.id,onMove(){}}));
  assert.match(html,/data-kanban-id="legacy"/);assert.match(html,/未分类/);
  assert.match(render(h(NotificationCenter,{label:'消息',items:[{id:'a',title:'甲'},{id:'b',title:'乙',read:true}],onRead(){}})),/未读 1/);
  assert.throws(()=>render(h(NotificationCenter,{label:'消息',items:[{id:'a',title:'甲'},{id:'a',title:'乙'}],onRead(){}})),/distinct/);
});
