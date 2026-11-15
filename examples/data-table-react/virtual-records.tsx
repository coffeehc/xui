import * as React from 'react';
import {
  VirtualTable,
  TableSelectionToolbar,
  type VirtualTableColumn,
} from '@coffeehc/xui-react/data-table';
import { Button } from '@coffeehc/xui-react/button';
import { Checkbox } from '@coffeehc/xui-react/forms';
import { Container, PageHeader } from '@coffeehc/xui-react/layout';

const keyOf = (n: number) => n;
export function VirtualRecords() {
  const rows = React.useMemo(() => Array.from({ length: 1000 }, (_, index) => index + 1), []);
  const [selected, setSelected] = React.useState<ReadonlySet<number>>(() => new Set());
  const [reviewed, setReviewed] = React.useState<ReadonlySet<number>>(() => new Set());
  const first = React.useRef<HTMLInputElement>(null),
    main = React.useRef<HTMLDivElement>(null);
  const finish = () => {
    setSelected(new Set());
    (first.current ?? main.current)?.focus({ preventScroll: true });
  };
  const columns = React.useMemo<readonly VirtualTableColumn<number>[]>(
    () => [
      {
        id: 'select',
        width: 96,
        header: '选择',
        cell: (row, context) => (
          <Checkbox
            label={null}
            ref={row === 1 ? first : undefined}
            aria-label={'选择记录 ' + row}
            checked={!!context.selected}
            onChange={(event) => {
              const checked = event.target.checked;
              setSelected((current) => {
                const next = new Set(current);
                if (checked) next.add(row);
                else next.delete(row);
                return next;
              });
            }}
          />
        ),
      },
      { id: 'record', width: 140, header: '记录', cell: (row) => '记录 ' + row },
      {
        id: 'review',
        width: 140,
        header: '复核状态',
        cell: (row) => (reviewed.has(row) ? '已复核' : '待复核'),
      },
      ...Array.from({ length: 50 }, (_, index) => ({
        id: 'sample-' + index,
        width: 112,
        header: '采样 ' + (index + 1),
        cell: (row: number) => row + ' / ' + (index + 1),
      })),
    ],
    [reviewed],
  );
  return (
    <Container ref={main} tabIndex={-1}>
      <PageHeader title="采样记录" />
      <TableSelectionToolbar
        aria-label="批量操作"
        count={selected.size}
        summary={(count) => '已选 ' + count + ' 条'}
      >
        <Button
          onClick={() => {
            setReviewed((current) => new Set([...current, ...selected]));
            finish();
          }}
        >
          标为已复核
        </Button>
        <Button variant="text" onClick={finish}>
          清除选择
        </Button>
      </TableSelectionToolbar>
      <VirtualTable
        label="采样记录表"
        rows={rows}
        rowKey={keyOf}
        columns={columns}
        rowHeight={48}
        height="var(--layout-scroll-area-height)"
        rowState={(row) => ({ selected: selected.has(row) })}
      />
    </Container>
  );
}
