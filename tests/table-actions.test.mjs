import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createElement as h} from 'react';import {renderToStaticMarkup} from 'react-dom/server';import {TableActions,TableRow} from '../packages/ui-react/dist/table.js';
test('TableActions preserves ordinary div semantics and public gap mapping',()=>{const html=renderToStaticMarkup(h(TableActions,{className:'host-actions','aria-label':'Row actions'},h('button',null,'Edit')));assert.match(html,/class="xui-table-actions host-actions"/);assert.match(html,/aria-label="Row actions"/);const css=readFileSync(new URL('../packages/theme/src/table.css',import.meta.url),'utf8');assert.match(css,/\.xui-table-actions \{[^}]*flex-wrap:wrap;gap:var\(--table-action-gap\)/);});
test('React APIKey uses the shared row action container',()=>{const source=readFileSync(new URL('../packages/ui-react/src/api-key.tsx',import.meta.url),'utf8');assert.ok(source.includes('<TableActions>'));});

test('TableRow consumes typed presentation without changing native tr semantics',()=>{
 const html=renderToStaticMarkup(h(TableRow,{tone:'warning',selected:true,expanded:true,'aria-label':'Review record'},h('td',null,'Needs review')));
 assert.match(html,/^<tr aria-label="Review record"/);assert.match(html,/data-selected="true" data-expanded="true" data-tone="warning"/);
 assert.doesNotMatch(html,/role=|tabindex=|aria-selected=| style=/);
});
