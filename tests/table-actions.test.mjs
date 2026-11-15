import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createElement as h} from 'react';import {renderToStaticMarkup} from 'react-dom/server';import {TableActions,TableRow} from '../packages/ui-react/dist/table.js';
test('TableActions preserves ordinary div semantics and public gap mapping',()=>{const html=renderToStaticMarkup(h(TableActions,{className:'host-actions','aria-label':'Row actions'},h('button',null,'Edit')));assert.match(html,/class="xui-table-actions host-actions"/);assert.match(html,/aria-label="Row actions"/);const css=readFileSync(new URL('../packages/theme/src/table.css',import.meta.url),'utf8');assert.match(css,/\.xui-table-actions \{[^}]*flex-wrap:wrap;gap:var\(--table-action-gap\)/);});
test('configured row actions preserve caller labels, disabled state and order during server rendering',()=>{
 const items=[{id:'edit',label:'Edit',onAction(){}},{id:'revoke',label:'Revoke',ariaLabel:'Revoke record',disabled:true,tone:'danger',onAction(){}}];
 const html=renderToStaticMarkup(h(TableActions,{items},h('a',{href:'#record'},'Original record')));
 assert.match(html,/class="xui-table-actions"[^>]*><a href="#record">Original record<\/a><button[^>]*>Edit<\/button><button[^>]*disabled[^>]*>Revoke<\/button>/);
 assert.match(html,/aria-label="Revoke record"/);
 assert.match(html,/data-tone="danger"/);
 assert.throws(()=>renderToStaticMarkup(h(TableActions,{items:[items[0],items[0]]})),/distinct action IDs/);
});

test('TableRow consumes typed presentation without changing native tr semantics',()=>{
 const html=renderToStaticMarkup(h(TableRow,{tone:'warning',selected:true,expanded:true,'aria-label':'Review record'},h('td',null,'Needs review')));
 assert.match(html,/^<tr aria-label="Review record"/);assert.match(html,/data-selected="true" data-expanded="true" data-tone="warning"/);
 assert.doesNotMatch(html,/role=|tabindex=|aria-selected=| style=/);
});
