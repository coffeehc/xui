import test from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {Alert,LoadingState,EmptyState,ErrorState,Progress} from '../packages/ui-react/dist/feedback.js';
import {Result} from '../packages/ui-react/dist/content-display.js';
import {Stepper,Pagination} from '../packages/ui-react/dist/navigation.js';
import {compileComponentTheme} from '../packages/ui-react/dist/foundation.js';
const h=React.createElement;

test('反馈槽保留零值、原生标题和语义角色，尺寸不进入原生未知属性',()=>{
 const html=render(h(Alert,{heading:0,icon:0,actions:0,title:'原生提示',controlSize:'sm'},0));
 assert.match(html,/title="原生提示"/);for(const part of ['heading','icon','actions','body'])assert.match(html,new RegExp(`data-xui-alert-part="${part}"[^>]*>0<`));
 assert.match(html,/role="status"/);assert.match(html,/data-control-size="sm"/);assert.doesNotMatch(html,/controlSize=/);
 assert.match(render(h(EmptyState,{title:0,action:0},0)),/data-xui-empty-part="actions"[^>]*>0</);
 assert.match(render(h(ErrorState,{title:0,actions:0,onRetry(){},retryDisabled:true},0)),/disabled=""/);
 const result=render(h(Result,{title:0,description:0,actions:0,id:'result'}));assert.match(result,/id="result"/);assert.match(result,/data-xui-result-part="description"[^>]*>0</);
});
test('原生进度和装饰图标保留语义，不制造进度数值或多余播报',()=>{
 const progress=render(h(Progress,{'aria-label':'进度',max:10,value:4}));assert.match(progress,/^<progress /);assert.match(progress,/value="4"/);assert.doesNotMatch(progress,/aria-valuenow/);
 assert.doesNotMatch(render(h(Progress,{'aria-label':'未知进度'})),/value=/);
 const loading=render(h(LoadingState,{icon:null},'读取中'));assert.doesNotMatch(loading,/xui-spinner/);assert.equal((loading.match(/role="status"/g)||[]).length,1);
});
test('步骤保留稳定身份、当前与显式状态，默认静态及导航分别呈现',()=>{
 const steps=[{id:'a',label:'甲',description:0,status:'complete'},{id:'b',label:'乙',status:'error',disabled:true}];
 const html=render(h(Stepper,{steps,current:'a',orientation:'vertical',onStepChange(){}}));
 assert.match(html,/aria-current="step"/);assert.match(html,/已完成/);assert.match(html,/失败/);assert.match(html,/aria-describedby=/);assert.match(html,/disabled=""/);
 assert.doesNotMatch(render(h(Stepper,{steps:[{id:'a',label:'甲'},{id:'b',label:'乙'}],current:'b'})),/<button|已完成|未开始/);
 assert.throws(()=>render(h(Stepper,{steps,current:'missing'})),/current/);
});
test('分页默认仍只提供前后与摘要，显式窗口只生成有限页码',()=>{
 const base={page:500000000,pageCount:1000000000,onPageChange(){}};
 const minimal=render(h(Pagination,base));assert.equal((minimal.match(/<button/g)||[]).length,2);assert.match(minimal,/500000000 \/ 1000000000/);
 const full=render(h(Pagination,{...base,showPages:true,showBoundaryButtons:true}));assert.equal((full.match(/aria-label="Page \d+"/g)||[]).length,5);assert.equal((full.match(/data-xui-pagination-part="ellipsis"/g)||[]).length,2);assert.match(full,/aria-current="page"/);
 assert.match(render(h(Pagination,{page:3,pageCount:6,showPages:true})),/aria-label="Page 2"/);
 for(const count of [-1,1.5,11])assert.throws(()=>render(h(Pagination,{pageCount:10,siblingCount:count})),/window/);
});
test('分页文案优先级、零摘要与跳页草稿不向宿主表单增加值或约束',()=>{
 const html=render(h(Pagination,{pageCount:3,showJumper:true,previousLabel:'原有上一页',labels:{previous:'新上一页',jump:'跳至',jumpSubmit:'跳页'},renderSummary:()=>0}));
 assert.match(html,/原有上一页/);assert.doesNotMatch(html,/新上一页/);assert.match(html,/data-xui-pagination-part="summary"[^>]*>0</);
 assert.match(html,/data-xui-pagination-part="jumpInput"/);assert.doesNotMatch(html,/<input[^>]*(?:name|required|pattern)=/);assert.doesNotMatch(html,/<form/);
});
test('反馈与步骤专属主题状态不能跨部件使用',()=>{
 const css=compileComponentTheme('workflow',[{component:'progress',part:'root',state:'indeterminate',style:{opacity:0.5}},{component:'stepper',part:'status',status:'error',state:'current',style:{fontWeight:600}},{component:'pagination',part:'page',state:'current',style:{fontWeight:600}},{component:'badge',part:'root',tone:'success',variant:'soft',style:{color:'inherit'}}]);
 assert.match(css,/:indeterminate/);assert.match(css,/data-status="error"/);assert.match(css,/data-current="true"/);
 for(const rule of [{component:'progress',part:'root',state:'current'},{component:'stepper',part:'root',status:'error'},{component:'pagination',part:'root',state:'indeterminate'}])assert.throws(()=>compileComponentTheme('workflow',[{...rule,style:{}}]));
});
