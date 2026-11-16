import * as React from 'react';
import {getDataTableSelectionState,setDataTableSelection} from '@coffeehc/xui-runtime/data-table';
import {Checkbox} from './forms.js';
import {TableHeaderCell,SortButton} from './table.js';
import {compoundPart} from './foundation.js';
import type {DataTableProps,DataTableColumn,DataTableSort,DataTableSorting} from './data-table.js';

type ColumnsOptions<T>=Pick<DataTableProps<T>,'rows'|'columnOrder'|'columnVisibility'|'selection'|'sorting'>&{
 keys:readonly (string|number)[];inputColumns:readonly DataTableColumn<T>[];blocked:boolean;
};
export function stickyEdge<T>({id,sticky}:DataTableColumn<T>){return sticky===false?undefined:sticky??(id==='actions'?'end':undefined);}

/** 列偏好只投影到当前结构；选择范围仅限本页可选行，屏外 ID 不被清理。 */
export function useDataTableColumns<T>({rows,keys,inputColumns,columnOrder=[],columnVisibility,selection,sorting,blocked}:ColumnsOptions<T>){
  if(sorting?.value&&!['ascending','descending'].includes(sorting.value.direction))throw new TypeError('Invalid DataTable sort direction');
  const orderedIds=new Set(columnOrder);
  if(orderedIds.size!==columnOrder.length)throw new TypeError('Duplicate DataTable column order');
  const byId=new Map(inputColumns.map(column=>[column.id,column]));
  let columns=[...columnOrder.flatMap(id=>byId.has(id)?[byId.get(id)!]:[]),...inputColumns.filter(column=>!orderedIds.has(column.id))].filter(column=>columnVisibility?.[column.id]!==false);
  if(!columns.length)throw new TypeError('DataTable requires at least one visible column');
  const editable=selection?keys.filter((_,index)=>selection.isRowSelectable?.(rows[index])!==false):[];
  const selected=new Set(selection?.value),selectionState=getDataTableSelectionState(editable,selection?.value??[]);
  const selectionBlocked=blocked||selection?.disabled;
  const all=React.useRef<HTMLInputElement>(null);
  React.useLayoutEffect(()=>{if(all.current)all.current.indeterminate=selectionState.mixed;});
  if(selection){
    if(byId.has('__xui_selection__'))throw new TypeError('Reserved DataTable selection column id');
    columns=[{id:'__xui_selection__',width:'3rem',resize:false,header:<Checkbox ref={all} label={null} aria-label={selection.selectAllLabel} checked={selectionState.all} disabled={selectionBlocked||!editable.length}
      onChange={event=>{event.currentTarget.indeterminate=selectionState.mixed;if(!selectionBlocked)selection.onValueChange(setDataTableSelection(selection.value,editable,event.target.checked),{source:'page',checked:event.target.checked});}}/>,
      cell:(row,context)=><Checkbox label={null} aria-label={selection.rowLabel(row)} checked={selected.has(context.rowKey)} disabled={selectionBlocked||selection.isRowSelectable?.(row)===false}
        onChange={event=>{if(!selectionBlocked&&selection.isRowSelectable?.(row)!==false)selection.onValueChange(setDataTableSelection(selection.value,[context.rowKey],event.target.checked),{source:'row',rowKey:context.rowKey,checked:event.target.checked});}}/>},...columns];
  }
  return {columns,selected:selection?selected:undefined};
}
/** 原生表头承载排序状态，按钮只通知宿主，不在 UI 层重排数据。 */
export function DataTableHeader<T>({column,sorting,blocked,resize}:{column:DataTableColumn<T>;sorting?:DataTableSorting;blocked:boolean;resize:React.ReactNode}){
 const sortable=!!sorting&&column.sortable;
 const next:DataTableSort|null=sorting?.value?.columnId!==column.id?{columnId:column.id,direction:'ascending'}:sorting.value.direction==='ascending'?{columnId:column.id,direction:'descending'}:null;
 return <TableHeaderCell {...compoundPart('dataTable','headerCell')} sticky={stickyEdge(column)}
  data-align={column.headerAlign??column.align} aria-label={typeof column.header==='string'?column.header:undefined} data-resizable={!!resize||undefined}
  aria-sort={sortable?sorting.value?.columnId===column.id?sorting.value.direction:'none':column.ariaSort}>
  {sortable?<SortButton {...compoundPart('dataTable','sortButton')} disabled={blocked} aria-label={sorting.label?.(column.id,next)??column.sortLabel??(typeof column.header==='string'?column.header:column.id)} onClick={()=>{if(!blocked)sorting.onValueChange(next);}}>
   {column.header}<span aria-hidden="true">{sorting.value?.columnId===column.id?sorting.value.direction==='ascending'?' ↑':' ↓':' ↕'}</span>
  </SortButton>:column.header}{resize}
 </TableHeaderCell>;
}
