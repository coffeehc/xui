import {compoundPart} from './foundation.js';
import * as React from 'react';
import {cx} from './shared.js';
export function Table({className,striped,stickyHeader=true,...props}:React.ComponentProps<'table'>&{striped?:boolean;stickyHeader?:boolean}){return <table {...props} {...compoundPart('table','root')} className={cx('xui-table',className)} data-striped={striped} data-sticky-header={stickyHeader}/>;}
export function TableContainer({className,onFocus,...props}:React.ComponentProps<'div'>){return <div {...compoundPart('table','container')} tabIndex={0} role="region" {...props} className={cx('xui-table-container',className)} onFocus={event=>{
 onFocus?.(event);if(event.defaultPrevented||event.target===event.currentTarget||!event.currentTarget.contains(event.target))return;
 // Chrome page zoom can focus a clipped cell action without revealing it.
 // Keep that action and its focus paint in this table's own scrollport.
 const target=event.target,box=target.getBoundingClientRect(),viewport=event.currentTarget.getBoundingClientRect();
 if(box.left<viewport.left||box.right>viewport.right||box.top<viewport.top||box.bottom>viewport.bottom)target.scrollIntoView({block:'nearest',inline:'nearest'});
 }}/>;}
export function TableCaption({className,...props}:React.ComponentProps<'caption'>){return <caption {...props} {...compoundPart('table','caption')} className={cx('xui-table-caption',className)}/>;}
export function TableHead(props:React.ComponentProps<'thead'>){return <thead {...props} {...compoundPart('table','head')}/>;}
export function TableBody(props:React.ComponentProps<'tbody'>){return <tbody {...props} {...compoundPart('table','body')}/>;}
export type TableRowTone='default'|'success'|'warning'|'error';
/** Host-owned presentation facts. Tone never implies selection or permission. */
export interface TableRowState {selected?:boolean;expanded?:boolean;tone?:TableRowTone}
export function TableRow({className,selected,expanded,tone,...props}:React.ComponentProps<'tr'> & TableRowState){return <tr {...props} {...compoundPart('table','row')} className={cx('xui-table-row',className)} data-selected={selected} data-expanded={expanded} data-tone={tone}/>;}
export interface StickyCellProps {sticky?:'start'|'end';stickyOffset?:React.CSSProperties['insetInlineStart']}
function stickyStyle(sticky:StickyCellProps['sticky'],offset:StickyCellProps['stickyOffset'],style:React.CSSProperties|undefined){return sticky&&offset!==undefined?{...style,[sticky==='start'?'insetInlineStart':'insetInlineEnd']:offset}:style;}
export function TableHeaderCell({sticky,stickyOffset,style,...props}:React.ComponentProps<'th'>&StickyCellProps){return <th {...compoundPart('table','headerCell')} scope="col" {...props} data-sticky={sticky} style={stickyStyle(sticky,stickyOffset,style)}/>;}
export function TableCell({sticky,stickyOffset,style,...props}:React.ComponentProps<'td'>&StickyCellProps){return <td {...props} {...compoundPart('table','cell')} data-sticky={sticky} style={stickyStyle(sticky,stickyOffset,style)}/>;}
export function TableExpandedRow({colSpan,children,className,...props}:React.ComponentProps<'tr'>&{colSpan:number}){return <tr {...props} {...compoundPart('table','row')} {...compoundPart('table','expandedRow')} className={cx('xui-table-row xui-table-expanded-row',className)}><td {...compoundPart('table','cell')} colSpan={colSpan}>{children}</td></tr>;}
export function TableExpandButton({expanded,controls,className,...props}:React.ComponentProps<'button'>&{expanded:boolean;controls:string}){return <button type="button" {...props} {...compoundPart('table','expandButton')} data-expanded={expanded} aria-expanded={expanded} aria-controls={controls} className={cx('xui-sort-button xui-table-expand-button',className)}/>;}
/** Host owns aria-sort on the th and the actual ordering; one click, one callback. */
export function SortButton({className,...props}:React.ComponentProps<'button'>){return <button type="button" {...props} {...compoundPart('table','sortButton')} className={cx('xui-sort-button',className)}/>;}

export {TableActions, type TableAction, type TableActionsProps, type TableActionOverflow, type TableActionPlacement} from './table-actions.js';
