import test from 'node:test';
import assert from 'node:assert/strict';
import { FilterBuilder, invalidFilterField } from '@coffeehc/xui-react/search-toolbar';
import * as root from '@coffeehc/xui-react';

test('structured drafts keep operator, IDs and open bounds explicit', () => {
  const fields = [
    { id: 'n', label: 'Count', kind: 'range', inputType: 'number' },
    { id: 's', label: 'State', kind: 'choices', options: [] },
    { id: 't', label: 'Time', kind: 'range', inputType: 'datetime-local' },
  ];
  for (const [conditions, invalid] of [
    [[{ field: 'n', operator: 'between', from: '2', to: '10' }], undefined],
    [[{ field: 'n', operator: 'between', from: '10', to: '2' }], 'n'],
    [[{ field: 's', operator: 'in', values: [] }], 's'],
    [[{ field: 'n', operator: 'between', from: '0', to: '' }], undefined],
    [[{ field: 's', operator: 'between', from: '1', to: '' }], 's'],
    [[{ field: 's', operator: 'notIn', values: ['retained-id'] }], undefined],
    [[{ field: 's', operator: 'in', values: ['x', 'x'] }], 's'],
    [[{ field: 't', operator: 'between', from: '2026-02-30T09:30', to: '' }], 't'],
    [[{ field: 't', operator: 'between', from: '2026-02-28T09:30Z', to: '' }], 't'],
    [[{ field: 't', operator: 'between', from: '', to: '2026-02-28T09:30' }], undefined],
    [[{ field: 'n', operator: 'between', from: '  ', to: '' }], 'n'],
    [[{ field: 'n', operator: 'between', from: '-0.2', to: '1e-2' }], undefined],
    [[{ field: 'old', operator: 'in', values: ['x'] }], 'old'],
  ])
    assert.equal(invalidFilterField(fields, conditions), invalid);
  assert.equal(root.FilterBuilder, FilterBuilder);
});
