import test from 'node:test';
import assert from 'node:assert/strict';
import {createElement as h} from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {Cascader,Transfer,ColorPicker,Rating,OTPInput,EditableText,MentionsInput} from '@coffeehc/xui-react/advanced-fields';
import {TagInput,DurationInput,TreeMultiSelect} from '@coffeehc/xui-react/creation-fields';
import {compileComponentTheme} from '@coffeehc/xui-react/layout';
const change=()=>{};

test('只读字段保留原生身份并阻止编辑入口，错误消息仍可校验',()=>{
 const color=render(h(ColorPicker,{label:'颜色',name:'color',value:'#112233',onValueChange:change,readOnly:true,swatches:['#334455'],fieldProps:{help:'颜色说明'}}));
 assert.match(color,/type="hidden" name="color" value="#112233"/);assert.match(color,/type="color"[^>]*disabled/);assert.match(color,/颜色说明/);
 assert.doesNotMatch(render(h(TagInput,{label:'标签',value:['原有'],onValueChange:change,readOnly:true})),/移除 原有/);
 const input=render(h(OTPInput,{label:'验证码',value:'12',onValueChange:change,readOnly:true,required:true}));assert.match(input,/readOnly=""/);assert.match(input,/xui-selector-value/);
 assert.match(render(h(EditableText,{label:'标题',value:'记录',onValueChange:change,readOnly:true})),/disabled=""/);
});
test('配置文案和非交互渲染不改变原始身份与提交格式',()=>{
 const transfer=render(h(Transfer,{label:'成员',name:'owner',options:[{id:'stable-id',label:'原名'}],value:['stable-id','legacy'],onValueChange:change,renderLabel:item=>h('strong',null,'人员 '+item.label),addLabel:'加入',searchLabel:side=>'检索 '+side}));
 assert.match(transfer,/<strong>人员 原名<\/strong>/);assert.match(transfer,/name="owner" value="stable-id"/);assert.match(transfer,/name="owner" value="legacy"/);assert.match(transfer,/>加入</);
 const rating=render(h(Rating,{label:'评分',value:2,onValueChange:change,scoreLabel:(score,max)=>`${score} of ${max}`,renderIcon:score=>String(score),required:true}));assert.match(rating,/aria-label="2 of 5"/);assert.match(rating,/<input[^>]*checked=""[^>]*value="2"/);
 const duration=render(h(DurationInput,{label:'时长',value:90061,onValueChange:change,name:'seconds',units:['H','M','S']}));assert.match(duration,/name="seconds" value="90061"/);assert.match(duration,/aria-label="时长 H"/);
});
test('字段呈现配置和外部 form 身份保持分工',()=>{
 const cascader=render(h(Cascader,{label:'地区',value:[],options:[],onValueChange:change,name:'region',form:'external',required:true,readOnly:true,fieldsetProps:{help:'地区说明'}}));assert.match(cascader,/form="external"/);assert.match(cascader,/name="region"[^>]*value=""/);assert.match(cascader,/地区说明/);
 const mentions=render(h(MentionsInput,{label:'备注',value:'内容',options:[],onValueChange:change,form:'external',required:true,fieldProps:{labelActions:h('button',null,'帮助')}}));assert.match(mentions,/>帮助</);assert.match(mentions,/<textarea[^>]*form="external"/);
 const tree=render(h(TreeMultiSelect,{label:'渠道',value:['legacy'],options:[],onValueChange:change,readOnly:true,required:true,renderValue:ids=>ids.join(' / ')}));assert.match(tree,/>legacy<\/output>/);assert.match(tree,/aria-label="渠道"/);
});
test('导航与高级字段支持精确部件状态，错误状态不扩散',()=>{
 const css=compileComponentTheme('configured',[
 {component:'disclosure',part:'trigger',state:'expanded',size:'sm',style:{color:'inherit'}},
 {component:'topNav',part:'trigger',state:'expanded',style:{color:'inherit'}},
 {component:'outline',part:'link',state:'current',style:{color:'inherit'}},
 {component:'otpInput',part:'slot',state:'current',style:{color:'inherit'}},
 {component:'popover',part:'popup',size:'lg',style:{padding:'1em'}}]);
 assert.match(css,/data-popup-open/);assert.match(css,/data-xui-otp-input-part="slot".*data-current="true"/);
 for(const rule of [{component:'otpInput',part:'input',state:'current'},{component:'popover',part:'popup',state:'expanded'},{component:'cascader',part:'select',state:'selected'}])assert.throws(()=>compileComponentTheme('configured',[{...rule,style:{}}]),/state/);
});

test('派生部件属性保留旧缩写并维持普通控件选择器',()=>{
 const css=compileComponentTheme('attributes',[
 {component:'dateTimePicker',part:'input',style:{color:'inherit'}},{component:'treeMultiSelect',part:'popup',style:{color:'inherit'}},
 {component:'numberInput',part:'input',style:{color:'inherit'}},{component:'dataTable',part:'row',style:{color:'inherit'}},
 {component:'selectableCard',part:'root',style:{color:'inherit'}},{component:'field',part:'label',style:{color:'inherit'}}]);
 for(const attribute of ['data-xui-date-time-picker-part="input"','data-xui-tree-multi-select-part="popup"','data-xui-number-part="input"','data-xui-table-part="row"','data-xui-card-choice-part="root"','data-xui-component="field"][data-xui-part="label"'])assert.ok(css.includes(attribute),attribute);
});
