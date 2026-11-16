import test from 'node:test';
import assert from 'node:assert/strict';
import {compileComponentTheme} from '../packages/ui-react/dist/foundation.js';
import * as React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {Field,Input,Textarea,NativeSelect,SimpleSelect,Checkbox,Radio,Switch,SelectableCard,Fieldset} from '../packages/ui-react/dist/forms.js';

test('component theme validates public targets and emits scoped states and conditions',()=>{
 const css=compileComponentTheme('brand',[{component:'button',part:'root',variant:'secondary',state:'hover',size:'sm',when:{pointer:'coarse'},style:{borderRadius:'var(--radius-lg)'}}]);
 assert.match(css,/@scope \(\[data-xui-theme="brand"\]\) to/);
 assert.match(css,/@media \(pointer:coarse\)/);
 assert.match(css,/:hover:not\(:disabled/);
 assert.match(css,/border-radius:var\(--radius-lg\)/);
 assert.throws(()=>compileComponentTheme('brand',[{component:'input',part:'label',style:{}}]),/part/);
 assert.throws(()=>compileComponentTheme('brand',[{component:'button',part:'root',state:'active',style:{}}]),/state/);
 assert.throws(()=>compileComponentTheme('brand',[{component:'button',part:'root',style:{padding:'1px;}body{color:red'}}]),/declaration/);
});

test('compound fields describe help and validation before hydration, including explicit description IDs',()=>{
 const markup=renderToStaticMarkup(React.createElement(Field.Root,{controlId:'name',invalid:true},
   React.createElement(Field.Label,null,'Name'),
   React.createElement(Field.Control,null,React.createElement(Input)),
   React.createElement(Field.Help,{id:'name-rules'},'Rules'),
   React.createElement(Field.Status,{tone:'error'},'Try again')));
 assert.match(markup,/aria-describedby="name-rules name-status"/);
 assert.match(markup,/aria-invalid="true"/);
 assert.match(markup,/for="name"/);
});

test('字段识别已标记控件的显式 ID，忽略普通容器并保留 Fieldset 隔离',()=>{
 const h=React.createElement;
 for(const [Control,props] of [[Input,{}],[Textarea,{}],[NativeSelect,{}],[SimpleSelect,{}],
   [Checkbox,{label:'选项'}],[Radio,{label:'选项'}],[Switch,{label:'选项'}],[SelectableCard,{label:'选项',type:'checkbox'}]]){
   const html=renderToStaticMarkup(h(Field,{label:'字段',help:'说明',error:'待修正'},h('div',{id:'container'},h(Control,{...props,id:'explicit-control'}))));
   assert.match(html,/for="explicit-control"/);assert.match(html,/id="explicit-control"/);
   assert.match(html,/aria-describedby="explicit-control-help explicit-control-error"/);
   assert.match(html,/aria-invalid="true"/);
 }
 const html=renderToStaticMarkup(h(Field,{label:'外层字段'},h(Fieldset,{legend:'独立组'},h(Input,{id:'inner'})),h(Input,{id:'outer'})));
 assert.match(html,/for="outer"/);assert.match(html,/id="inner"/);
});

test('record display exposes semantic pairs and preserves zero without empty slots or extra tab stops',async()=>{
 const {Item,MetadataList}=await import('@coffeehc/xui-react/display');
 const h=React.createElement;
 const facts=renderToStaticMarkup(h(MetadataList,{orientation:'vertical'},
   h(MetadataList.Entry,{label:'Count'},0),h(MetadataList.Entry,{label:'Resource'},h('a',{href:'#resource'},'Open'))));
 assert.match(facts,/<dl\b/);
 assert.match(facts,/<dt[^>]*>Count<\/dt><dd[^>]*>0<\/dd>/);
 assert.match(facts,/<dt[^>]*>Resource<\/dt><dd[^>]*><a href="#resource">Open<\/a><\/dd>/);
 const item=renderToStaticMarkup(h(Item,{title:'Order',leading:h(React.Fragment),metadata:0,description:false,actions:h('button',null,'Open')}));
 assert.match(item,/data-xui-part="metadata">0</);
 assert.match(item,/data-xui-part="actions"><button>Open<\/button>/);
 assert.doesNotMatch(item,/data-xui-part="(?:leading|description)"|tabindex|role="button"/i);
 assert.throws(()=>compileComponentTheme('records',[{component:'metadataList',part:'entry',size:'sm',style:{}}]),/size/);
});

test('rich content preserves literal code, native targets and optional inspectors', async () => {
 const {ContentWorkspace} = await import('@coffeehc/xui-react/layout');
 const {CodeBlock,Typography} = await import('@coffeehc/xui-react/display');
 const h = React.createElement;
 const render = renderToStaticMarkup;
 const wrapped = render(h(CodeBlock,{value:'<img>\n\t&',id:'pre',codeProps:{id:'source'}}));
 assert.match(wrapped, /^<pre id="pre".*data-wrap="true"><code id="source"[^>]*>&lt;img&gt;\n\t&amp;<\/code><\/pre>$/);
 assert.doesNotMatch(wrapped,/tabindex/i);
 assert.match(render(h(CodeBlock,{value:'',wrap:false})), /tabindex="0".*data-wrap="false"/i);
 assert.match(render(h(Typography.Code,{value:'ok',block:true,id:'legacy'})), /^<pre[^>]*><code id="legacy"/);
 assert.doesNotMatch(render(h(ContentWorkspace,{inspector:h(React.Fragment,null,false)},'Main')), /data-xui-part="inspector"/);
 assert.match(render(h(ContentWorkspace,{inspector:0},'Main')), /data-xui-part="main">Main<\/div><div[^>]*data-xui-part="inspector">0</);
 for (const [component, part] of [['contentWorkspace','inspector'], ['codeBlock','code']]) {
   assert.match(compileComponentTheme('reader',[{component,part,style:{color:'inherit'}}]), new RegExp('data-xui-part="'+part+'"'));
   assert.throws(()=>compileComponentTheme('reader',[{component,part,size:'sm',style:{}}]), /size/);
 }
});

test('selection is local to each Item and never implies an interactive row role', async () => {
  const {Item} = await import('@coffeehc/xui-react/display');
  const h = React.createElement;
  const inner = h(Item, {title:'Nested', description:'Independent'});
  const markup = renderToStaticMarkup(h(Item, {selected:true, title:'Parent', description:'Selected', metadata:inner}));
  assert.match(markup, /data-xui-part="description" data-selected="true">Selected</);
  assert.match(markup, /data-xui-part="description">Independent</);
  assert.doesNotMatch(markup, /aria-selected|role="option"|tabindex/i);
  assert.throws(() => compileComponentTheme('reader', [{component:'field', part:'label', state:'selected', style:{}}]), /state/);
});

test('record themes validate the combination of part, tone and selection at runtime', () => {
  for (const [rule, why] of [
    [{component:'menu',part:'item',tone:'warning'}, /tone/],
    [{component:'menu',part:'popup',tone:'danger'}, /tone/],
    [{component:'tableActions',part:'overflowTrigger',tone:'danger'}, /tone/],
    [{component:'tabs',part:'panel',state:'selected'}, /state/],
    [{component:'dataTable',part:'headerCell',state:'selected'}, /state/],
    [{component:'sheet',part:'title',size:'sm'}, /size/],
  ]) assert.throws(() => compileComponentTheme('records', [{...rule,style:{}}]), why);
  for (const component of ['dialog','sheet']) {
    for (const part of ['popup','backdrop','header','title','description','body','footer','closeButton']) {
      assert.ok(compileComponentTheme('records', [{component,part,style:{color:'inherit'}}]).includes('color:inherit'));
    }
  }
});
