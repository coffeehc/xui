import * as React from 'react';
import { validateDataTableKeys } from '@coffeehc/xui-runtime/data-table';
import type { DataTableCellContext, DataTableColumn } from './data-table.js';
import {
  Table,
  TableContainer,
  TableHeaderCell,
  TableRow,
  TableCell,
  type TableRowState,
} from './table.js';
import { compoundPart } from './foundation.js';
import { Toolbar } from './layout.js';

export interface VirtualTableColumn<T> extends Pick<
  DataTableColumn<T>,
  'id' | 'header' | 'cell' | 'ariaSort' | 'cellClassName'
> {
  /** Column track width in CSS pixels. */
  width: number;
}
export interface VirtualTableProps<T> {
  label: string;
  rows: readonly T[];
  columns: readonly VirtualTableColumn<T>[];
  rowKey: (row: T) => string | number;
  rowState?: (row: T) => TableRowState;
  /** Fixed row extent in CSS pixels, including padding. Use DataTable for naturally wrapping rows. */
  rowHeight: number;
  height: React.CSSProperties['height'];
  overscan?: number;
  empty?: React.ReactNode;
}
type Track = { start: number; end: number; spacer: boolean };
function visibleTracks(length: number, first: number, end: number, retained: number): Track[] {
  const result: Track[] = [];
  const add = (start: number, stop: number, spacer: boolean) => {
    if (stop > start) result.push({ start, end: stop, spacer });
  };
  const spans = [{ start: first, end }];
  if (retained >= 0 && retained < length && (retained < first || retained >= end))
    spans.push({ start: retained, end: retained + 1 });
  let cursor = 0;
  for (const span of spans.sort((a, b) => a.start - b.start)) {
    add(cursor, span.start, true);
    for (let index = span.start; index < span.end; index++) add(index, index + 1, false);
    cursor = span.end;
  }
  add(cursor, length, true);
  return result;
}
function columnAt(edges: readonly number[], offset: number) {
  let lo = 0,
    hi = edges.length - 1;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (edges[mid + 1] <= offset) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}
/** A bounded two-axis viewport for loaded rows. Selection, sorting and actions stay with the caller. */
export function VirtualTable<T>({
  label,
  rows,
  columns,
  rowKey,
  rowState,
  rowHeight,
  height,
  overscan = 2,
  empty,
}: VirtualTableProps<T>) {
  const keys = React.useMemo(() => validateDataTableKeys(rows, columns, rowKey), [rows, columns, rowKey]);
  const edges = React.useMemo(() => {
    const result = [0];
    for (const column of columns) {
      if (!Number.isFinite(column.width) || column.width <= 0)
        throw new RangeError('VirtualTable needs positive column widths');
      result.push(result[result.length - 1] + column.width);
    }
    return result;
  }, [columns]);
  if (!Number.isFinite(rowHeight) || rowHeight <= 0 || !Number.isSafeInteger(overscan) || overscan < 0)
    throw new RangeError('Invalid VirtualTable rowHeight or overscan');
  const viewport = React.useRef<HTMLDivElement>(null),
    header = React.useRef<HTMLTableSectionElement>(null);
  const [box, setBox] = React.useState({ top: 0, left: 0, width: 0, height: 0 });
  React.useLayoutEffect(() => {
    const node = viewport.current!,
      head = header.current!;
    const measure = () => {
      const next = {
        top: node.scrollTop,
        left: Math.abs(node.scrollLeft),
        width: node.clientWidth,
        height: Math.max(0, node.clientHeight - head.offsetHeight),
      };
      setBox((old) =>
        old.top === next.top &&
        old.left === next.left &&
        old.width === next.width &&
        old.height === next.height
          ? old
          : next,
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    observer.observe(head);
    node.addEventListener('scroll', measure, { passive: true });
    return () => {
      observer.disconnect();
      node.removeEventListener('scroll', measure);
    };
  }, []);
  const [focus, setFocus] = React.useState<{ row: string | null; column: string | null } | null>(null);
  const pinnedRow = React.useMemo(
    () => (focus?.row == null ? -1 : keys.findIndex((key) => String(key) === focus.row)),
    [focus, keys],
  );
  const pinnedColumn = focus?.column == null ? -1 : columns.findIndex((col) => col.id === focus.column);
  const rowTracks = visibleTracks(
    rows.length,
    Math.min(rows.length, Math.max(0, Math.floor(box.top / rowHeight) - overscan)),
    Math.min(rows.length, Math.max(1, Math.ceil((box.top + box.height) / rowHeight)) + overscan),
    pinnedRow,
  );
  const colTracks = visibleTracks(
    columns.length,
    Math.max(0, columnAt(edges, box.left) - overscan),
    Math.min(columns.length, columnAt(edges, box.left + box.width) + 1 + overscan),
    pinnedColumn,
  );
  return (
    <TableContainer
      ref={viewport}
      aria-label={label}
      className="xui-virtual-table-viewport"
      style={{ height }}
      {...compoundPart('dataTable', 'root')}
      onFocusCapture={(event) => {
        const cell = event.target.closest<HTMLTableCellElement>('td,th');
        setFocus(
          cell
            ? { row: cell.parentElement?.dataset.rowKey ?? null, column: cell.dataset.columnId ?? null }
            : null,
        );
      }}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocus(null);
      }}
    >
      <Table
        aria-label={label}
        className="xui-virtual-table"
        style={{ width: edges[edges.length - 1] }}
        aria-rowcount={rows.length + 1}
        aria-colcount={columns.length}
      >
        <colgroup>
          {colTracks.map((track) => (
            <col key={track.start} style={{ width: edges[track.end] - edges[track.start] }} />
          ))}
        </colgroup>
        <thead ref={header}>
          <TableRow aria-rowindex={1}>
            {colTracks.map((track) => {
              const col = columns[track.start];
              return track.spacer ? (
                <th key={'gap-' + track.start} aria-hidden="true" />
              ) : (
                <TableHeaderCell
                  key={'col:' + col.id}
                  {...compoundPart('dataTable', 'headerCell')}
                  aria-colindex={track.start + 1}
                  data-column-id={col.id}
                  aria-sort={col.ariaSort}
                >
                  {col.header}
                </TableHeaderCell>
              );
            })}
          </TableRow>
        </thead>
        <tbody>
          {rowTracks.map((track) => {
            const index = track.start;
            if (track.spacer)
              return (
                <tr key={'gap:' + index} aria-hidden="true">
                  <td colSpan={colTracks.length} style={{ height: (track.end - index) * rowHeight }} />
                </tr>
              );
            const row = rows[index],
              key = keys[index],
              state = rowState?.(row);
            const context: DataTableCellContext = {
              rowIndex: index,
              rowKey: key,
              selected: state?.selected,
              busy: false,
              disabled: false,
            };
            return (
              <TableRow
                {...state}
                key={'row:' + key}
                data-row-key={key}
                aria-rowindex={index + 2}
                {...compoundPart('dataTable', 'row')}
              >
                {colTracks.map((colTrack) => {
                  const col = columns[colTrack.start];
                  return colTrack.spacer ? (
                    <td key={'gap:' + colTrack.start} aria-hidden="true" />
                  ) : (
                    <TableCell
                      key={'col:' + col.id}
                      aria-colindex={colTrack.start + 1}
                      data-column-id={col.id}
                      data-selected={state?.selected}
                      className={col.cellClassName}
                      {...compoundPart('dataTable', 'cell')}
                    >
                      <div className="xui-virtual-cell" style={{ height: rowHeight }}>
                        {col.cell(row, context)}
                      </div>
                    </TableCell>
                  );
                })}
              </TableRow>
            );
          })}
        </tbody>
      </Table>
      {rows.length === 0 && empty}
    </TableContainer>
  );
}

export interface TableSelectionToolbarProps extends Omit<React.ComponentProps<typeof Toolbar>, 'children'> {
  /** Count all explicitly selected keys, including those outside the current viewport. */
  count: number;
  summary: (count: number) => React.ReactNode;
  children: React.ReactNode;
}
export function TableSelectionToolbar({ count, summary, children, ...props }: TableSelectionToolbarProps) {
  if (!Number.isSafeInteger(count) || count < 0) throw new RangeError('Invalid selection count');
  if (!count) return null;
  return (
    <Toolbar role="group" {...props} {...compoundPart('tableSelection', 'root')}>
      <span role="status" {...compoundPart('tableSelection', 'summary')}>
        {summary(count)}
      </span>
      <Toolbar.Group {...compoundPart('tableSelection', 'actions')}>{children}</Toolbar.Group>
    </Toolbar>
  );
}
