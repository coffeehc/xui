import test from 'node:test';
import assert from 'node:assert/strict';
import {createElement as h} from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import * as fields from '@coffeehc/xui-react/advanced-fields';
import * as mobile from '@coffeehc/xui-react/mobile-navigation';
import * as collections from '@coffeehc/xui-react/collection-tools';
import * as content from '@coffeehc/xui-react/content-display';
import {Markdown} from '@coffeehc/xui-react/markdown';
import * as root from '@coffeehc/xui-react';

test('扩展基础组件的根入口与子入口指向同一实现',()=>{
  const entries=[fields,mobile,collections,content,{Markdown}];
  assert.equal(entries.reduce((count,entry)=>count+Object.keys(entry).length,0),22);
  for(const entry of entries)for(const [name,component] of Object.entries(entry))assert.equal(root[name],component,name);
});

test('级联字段只提交有效叶子，禁用祖先和不完整路径阻止伪造提交',()=>{
  const options=[{id:'asia',label:'亚洲',children:[{id:'jp',label:'日本'}]},{id:'blocked',label:'停用',disabled:true,children:[{id:'other',label:'其他'}]}];
  const view=value=>render(h(fields.Cascader,{label:'地区',options,value,onValueChange(){},name:'region',required:true}));
  assert.match(view(['asia','jp']),/name="region"[^>]*value="jp"/);
  const ids=[...view(['asia','jp']).matchAll(/\sid="([^"]+)"/g)].map(match=>match[1]);
  assert.equal(new Set(ids).size,ids.length);
  for(const path of [['asia'],['asia','missing'],['blocked','other'],['asia','jp','extra']])assert.match(view(path),/name="region"[^>]*value=""/);
});

test('穿梭框保留未知与禁用的选中身份，筛选框不参加提交',()=>{
  const html=render(h(fields.Transfer,{label:'分派',options:[{id:'fixed',label:'固定',disabled:true},{id:'a',label:'甲'}],value:['fixed','legacy'],onValueChange(){},name:'assignee'}));
  assert.equal((html.match(/name="assignee"/g)||[]).length,2);
  assert.match(html,/name="assignee" value="legacy"/);
  assert.match(html,/name="assignee" value="fixed"/);
});

test('验证码、颜色与评分入口拒绝无法呈现的值，必填验证码约束完整长度',()=>{
  assert.throws(()=>render(h(fields.OTPInput,{label:'校验',value:'abcdef',onValueChange(){}})),/ASCII digits/);
  assert.throws(()=>render(h(fields.OTPInput,{label:'校验',value:'',length:0,onValueChange(){}})),/length/);
  const html=render(h(fields.OTPInput,{label:'校验',value:'123',name:'otp',required:true,onValueChange(){}}));
  assert.match(html,/pattern="\[0-9\]\{6\}"/);
  assert.equal((html.match(/<input(?![^>]*aria-hidden="true") /g)||[]).length,1);
  assert.throws(()=>render(h(fields.ColorPicker,{label:'颜色',value:'red',onValueChange(){}})),/hex/);
  assert.throws(()=>render(h(fields.Rating,{label:'评分',value:6,onValueChange(){}})),/integer/);
});

test('虚拟列表只绘制有界窗口，保留完整集合的位置语义',()=>{
  const items=Array.from({length:10000},(_,index)=>({id:String(index)}));
  const html=render(h(collections.VirtualList,{label:'记录',items,itemKey:item=>item.id,renderItem:item=>item.id,height:200,itemHeight:40,overscan:2}));
  assert.equal((html.match(/role="listitem"/g)||[]).length,7);
  assert.match(html,/aria-setsize="10000"/);
  assert.match(html,/aria-posinset="7"/);
  assert.throws(()=>render(h(collections.VirtualList,{label:'记录',items,itemKey:item=>item.id,renderItem:item=>item.id,height:0,itemHeight:40})),/geometry/);
});

test('分页与移动导航保留边界、隐藏页焦点和原生当前链接',()=>{
  const html=render(h(mobile.SnapPaging,{label:'审阅',items:[{id:'a',label:'第一页',content:'甲'},{id:'b',label:'第二页',content:'乙'}],value:0,onValueChange(){}}));
  assert.match(html,/aria-label="第二页"[^>]*inert=""/);
  assert.match(render(h(mobile.MobileNav,{label:'移动',value:'a',items:[{id:'a',label:'待办',href:'#a'}]})),/href="#a" aria-current="page"/);
  assert.throws(()=>render(h(mobile.SnapPaging,{label:'审阅',items:[],value:-1,onValueChange(){}})),/page/);
});

test('高亮按字面匹配并安全转义，收起长文不切断 Unicode 码点',()=>{
  const html=render(h(content.Highlight,{text:'A.b <script> a.b',query:['a.b']}));
  assert.equal((html.match(/<mark/g)||[]).length,2);
  assert.match(html,/&lt;script&gt;/);
  assert.match(render(h(content.ExpandableText,{text:'😀😀😀尾',limit:2})),/😀😀…/);
  assert.throws(()=>render(h(content.ExpandableText,{text:'a',limit:0})),/limit/);
});

test('Markdown 处理 GFM 表格与代码，正文 HTML 和危险协议不能成为活动节点',()=>{
  const value='# 审核\n\n| 甲 | 乙 |\n| --- | --- |\n| 1 | 2 |\n\n```js\nconst ok = true;\n```\n\n<script>alert(1)</script>\n\n[危险](javascript:alert(1))\n\n- [x] 完成';
  const html=render(h(Markdown,{value}));
  assert.match(html,/<table /);assert.match(html,/xui-code/);assert.match(html,/type="checkbox"/);
  assert.doesNotMatch(html,/<script\b|href="javascript:/);
});

test('附件与分隔标签提供真实状态和独立动作',()=>{
  const html=render(h(content.FileCard,{name:'记录.csv',size:2048,status:'error',href:'#download',onRemove(){}}));
  assert.match(html,/2 KB/);assert.match(html,/上传失败/);assert.doesNotMatch(html,/<a /);
  assert.match(render(h(content.Divider,{orientation:'vertical',label:'资料'})),/role="separator" aria-orientation="vertical"/);
});
