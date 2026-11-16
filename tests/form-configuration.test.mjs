import test from 'node:test';
import assert from 'node:assert/strict';
import {createElement as h} from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {Field,FormLayout,Input,SimpleSelect} from '@coffeehc/xui-react/forms';
import {Tokenizer} from '@coffeehc/xui-react/tokenizer';
import {KeyValueEditor} from '@coffeehc/xui-react/key-value-editor';
import {JsonEditor} from '@coffeehc/xui-react/json-editor';
import {FormRepeater} from '@coffeehc/xui-react/form-repeater';
import {compileComponentTheme,ControlSizeProvider} from '@coffeehc/xui-react/layout';

test('字段局部配置覆盖布局，标签动作独立于原生 label，零反馈保留描述关联',()=>{
  const html=render(h(ControlSizeProvider,{size:'sm'},h(FormLayout,{orientation:'horizontal',labelWidth:180,labelAlign:'end'},
    h(Field,{label:'名称',orientation:'vertical',labelWidth:120,labelAlign:'start',help:0,error:0,labelActions:h('button',{type:'button'},'说明')},h(Input,{id:'name'})))));
  assert.match(html,/--field-label-width:180px/);assert.match(html,/--field-label-width:120px/);
  assert.match(html,/data-orientation="vertical" data-label-align="start"/);
  assert.match(html,/<label[^>]*for="name"[^>]*>名称<\/label>/);
  assert.match(html,/data-xui-part="actions" data-control-size="sm" data-invalid="true"/);assert.match(html,/aria-describedby="name-help name-error"/);
  assert.match(html,/id="name-error"[^>]*>0<\/p>/);
});

test('嵌套表单布局继承对齐，复合字段支持 Header 和 Actions',()=>{
  const html=render(h(FormLayout,{orientation:'horizontal',labelAlign:'end'},h(FormLayout,null,
    h(Field.Root,{controlId:'nested'},h(Field.Header,null,h(Field.Label,null,'嵌套'),h(Field.Actions,null,'操作')),h(Field.Control,null,h(Input))))));
  assert.match(html,/data-orientation="horizontal" data-label-align="end"/);assert.match(html,/id="nested"/);
  for(const part of ['header','actions'])assert.match(compileComponentTheme('fields',[{component:'field',part,style:{color:'var(--foreground)'}}]),new RegExp('data-xui-part="'+part+'"'));
});

test('只读下拉与多选字段保留原始值及显式身份',()=>{
  const select=render(h(Field,{label:'来源'},h(SimpleSelect,{id:'source',name:'source',value:'template',readOnly:true},h('option',{value:'template'},'模板'))));
  assert.match(select,/for="source"/);assert.match(select,/name="source"/);assert.match(select,/aria-readonly="true"/);
  const token=render(h(Field,{label:'成员'},h(Tokenizer,{id:'members',name:'members',label:'成员',emptyLabel:'无结果',removeLabel:String,value:['old'],options:[],onValueChange(){},readOnly:true,searchValue:'保留查询'})));
  assert.match(token,/for="members"/);assert.match(token,/id="members"/);assert.match(token,/name="members" value="old"/);
});

test('动态行暴露当前编辑权限，文案与数量约束沿用同一增删入口',()=>{
  let state;const html=render(h(FormRepeater,{label:'步骤',items:[{id:'a'}],itemKey:item=>item.id,readOnly:true,addLabel:'添加步骤',removeLabel:()=> '移除步骤',onAdd(){},onRemove(){},renderItem:(_item,_index,current)=>{state=current;return '内容';}}));
  assert.deepEqual(state,{disabled:false,readOnly:true});assert.match(html,/添加步骤/);assert.match(html,/aria-label="移除步骤"/);
  assert.equal((html.match(/\sdisabled=""/g)??[]).length,2);
});

test('键值只读保留有序行数据，自定义校验与字段文案可关联',()=>{
  const html=render(h(KeyValueEditor,{label:'参数',value:[{id:'a',key:'',value:'原值'}],name:'parameters',createId:()=>'',onValueChange(){},readOnly:true,min:1,max:3,labels:{key:'名称',value:'内容',emptyKey:'必须填写参数名称',add:'添加参数'}}));
  assert.match(html,/参数 名称 1/);assert.match(html,/必须填写参数名称/);assert.match(html,/readOnly=""/i);
  assert.match(html,/name="parameters"/);assert.match(html,/&quot;id&quot;:&quot;a&quot;/);
  assert.match(render(h(KeyValueEditor,{label:'参数',value:[{id:'a',key:'A',value:''},{id:'b',key:'A',value:''}],createId:()=>'',onValueChange(){},labels:{duplicateKey:''}})),/键名重复/);
});

test('JSON 编辑支持只读、显示行数、缩进和字段配置，并拒绝无效格式参数',()=>{
  const props={label:'配置',value:'{"x":1}',onValueChange(){},onApply(){},readOnly:true,rows:6,indent:4,formatLabel:'整理',applyLabel:'校验',fieldProps:{help:'标准 JSON',orientation:'vertical'}};
  const html=render(h(JsonEditor,props));assert.match(html,/rows="6"/);assert.match(html,/readOnly=""/i);assert.match(html,/整理/);assert.match(html,/标准 JSON/);
  assert.throws(()=>render(h(JsonEditor,{...props,indent:11})),/indent/);assert.throws(()=>render(h(JsonEditor,{...props,rows:0})),/rows/);
});
