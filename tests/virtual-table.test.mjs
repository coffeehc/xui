import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { renderToStaticMarkup as render } from 'react-dom/server';
import { VirtualTable, TableSelectionToolbar } from '@coffeehc/xui-react/data-table';

test('virtual table bounds the initial DOM on both axes and describes the full matrix', () => {
  const columns = Array.from({ length: 60 }, (_, index) => ({
    id: 'c' + index,
    width: 100,
    header: 'C' + index,
    cell: (row) => row,
  }));
  const table = render(
    h(VirtualTable, {
      label: 'Records',
      rows: Array.from({ length: 1000 }, (_, i) => i),
      columns,
      rowKey: (i) => i,
      height: 200,
      rowHeight: 40,
    }),
  );
  assert.match(table, /aria-rowcount="1001"/);
  assert.match(table, /aria-colcount="60"/);
  assert.ok((table.match(/aria-colindex=/g) || []).length < 30);
  assert.equal(render(h(TableSelectionToolbar, { count: 0, summary: String }, 'Archive')), '');
  assert.match(
    render(h(TableSelectionToolbar, { count: 2, summary: (n) => n + ' selected' }, 'Archive')),
    /2 selected/,
  );
});
