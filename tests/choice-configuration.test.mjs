import test from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {Checkbox,Radio,Switch,SelectableCard,Field} from '../packages/ui-react/dist/forms.js';
import {CheckboxGroup,RadioGroup} from '../packages/ui-react/dist/choice-group.js';
import {NumberInput} from '../packages/ui-react/dist/text-inputs.js';
import {Slider} from '../packages/ui-react/dist/slider.js';
import {compileComponentTheme} from '../packages/ui-react/dist/foundation.js';
const h=React.createElement;

test('原生选项的名称与说明分别关联，根呈现不泄露到 input',()=>{
 for(const Component of [Checkbox,Radio,Switch,SelectableCard]){
  const html=render(h(Component,{...(Component===SelectableCard?{type:'checkbox'}:{}),label:'渠道',description:0,name:'channel',rootProps:{className:'host-root'},className:'host-input'}));
  assert.match(html,/aria-labelledby="[^"]+-label"/);assert.match(html,/aria-describedby="[^"]+-description"/);assert.match(html,/>0<\/span>/);
  assert.match(html,/<label[^>]*host-root/);assert.match(html,/<input[^>]*host-input/);assert.doesNotMatch(html,/<input[^>]*host-root/);
 }
});
test('选项组富呈现保留稳定 key，未知身份与必填代理独立于提交值',()=>{
 for(const Component of [CheckboxGroup,RadioGroup]){
  const html=render(h(Component,{legend:'渠道',options:[{key:'mail',label:'邮件'}],value:Component===CheckboxGroup?['former']:'former',onValueChange(){},name:'channel',required:true,readOnly:true,orientation:'vertical',controlSize:'sm',renderLabel:o=>h('b',null,o.label),renderDescription:()=>0,unknownSelection:keys=>'旧成员 '+keys.join(',')}));
  assert.match(html,/<b>邮件<\/b>/);assert.match(html,/旧成员 former/);assert.match(html,/value="mail"/);assert.match(html,/data-orientation="vertical"/);assert.match(html,/xui-selector-value/);
  assert.doesNotMatch(html,/<input[^>]*name="channel"[^>]*value="former"/);
 }
});
test('数值单位、局部呈现与隐藏按钮保留唯一原生数值入口',()=>{
 const html=render(h(NumberInput,{value:4,onValueChange(){},name:'concurrency',controlSize:'sm',prefix:'最多',suffix:'个',hideSteppers:true,rootProps:{className:'number-root'},controlProps:{className:'number-control'}}));
 assert.match(html,/number-root/);assert.match(html,/number-control/);assert.match(html,/>最多</);assert.match(html,/>个</);assert.match(html,/name="concurrency"/);assert.match(html,/role="spinbutton"/);assert.match(html,/data-control-size="sm"/);assert.doesNotMatch(html,/<button/);
});
test('滑块保留区间输入和禁用事实，主题部件不替代 peer 行为',()=>{
 const html=render(h(Slider.Root,{value:[2,8],min:0,max:10,name:'limits',disabled:true,controlSize:'sm'},h(Slider.Label,null,'范围'),h(Slider.Control,null,h(Slider.Track,null,h(Slider.Indicator)),h(Slider.Thumb,{index:0,'aria-label':'下限'}),h(Slider.Thumb,{index:1,'aria-label':'上限'}))));
 assert.match(html,/data-xui-slider-part="root"/);assert.match(html,/data-xui-slider-part="thumb"/);assert.equal((html.match(/type="range"/g)||[]).length,2);assert.match(html,/disabled/);
});
test('选择主题以原生状态定位部件，mixed 不扩散到其他组件',()=>{
 const css=compileComponentTheme('choices',[{component:'checkbox',part:'label',state:'mixed',style:{fontWeight:600}},{component:'radio',part:'root',state:'checked',style:{color:'inherit'}},{component:'switch',part:'control',state:'checked',style:{color:'inherit'}},{component:'selectableCard',part:'description',state:'disabled',style:{opacity:0.5}},{component:'slider',part:'thumb',size:'sm',style:{color:'inherit'}}]);
 assert.match(css,/:has\(>input:indeterminate\)/);assert.match(css,/:has\(>input:checked\)/);assert.match(css,/:has\(>input:disabled\)/);
 assert.throws(()=>compileComponentTheme('choices',[{component:'radio',part:'root',state:'mixed',style:{}}]),/state/);
});


test('无可见标签的控件使用显式或 Field 名称，零值标签和说明仍保留关联',()=>{
 const explicit=render(h(Switch,{label:null,'aria-label':'启用',checked:true,onChange(){}})),input=explicit.match(/<input[^>]*>/)[0];
 assert.match(input,/aria-label="启用"/);assert.doesNotMatch(input,/aria-labelledby=/);
 const field=render(h(Field,{label:'启用规则'},h(Switch,{label:null}))),control=field.match(/<input[^>]*>/)[0],id=field.match(/<label for="([^"]+)"/)[1];
 assert.ok(control.includes(`id="${id}"`));assert.doesNotMatch(control,/aria-labelledby=/);
 const zero=render(h(Checkbox,{label:0,description:0})),label=zero.match(/aria-labelledby="([^"]+)"/)[1],description=zero.match(/aria-describedby="([^"]+)"/)[1];
 assert.ok(zero.includes(`id="${label}">0</span>`));assert.ok(zero.includes(`id="${description}" class="xui-help">0</span>`));
});
