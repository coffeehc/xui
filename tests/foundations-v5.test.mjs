import test from 'node:test';
import assert from 'node:assert/strict';
import {compileComponentTheme} from '../packages/ui-react/dist/foundation.js';
import * as React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {Field,Input} from '../packages/ui-react/dist/forms.js';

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
