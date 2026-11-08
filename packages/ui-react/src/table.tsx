import * as React from 'react';
import {cx} from './shared.js';
export function Table({className,striped,stickyHeader=true,...props}:React.ComponentProps<'table'>&{striped?:boolean;stickyHeader?:boolean}){return <table {...props} className={cx('xui-table',className)} data-striped={striped} data-sticky-header={stickyHeader}/>;}
export function TableContainer({className,onFocus,...props}:React.ComponentProps<'div'>){return <div tabIndex={0} role="region" {...props} className={cx('xui-table-container',className)} onFocus={event=>{
 onFocus?.(event);if(event.defaultPrevented||event.target===event.currentTarget||!event.currentTarget.contains(event.target))return;
 // Chrome page zoom can focus a clipped cell action without revealing it.
 // Keep that action and its focus paint in this table's own scrollport.
 const target=event.target,box=target.getBoundingClientRect(),viewport=event.currentTarget.getBoundingClientRect();
 if(box.left<viewport.left||box.right>viewport.right||box.top<viewport.top||box.bottom>viewport.bottom)target.scrollIntoView({block:'nearest',inline:'nearest'});
 }}/>;}
export function TableCaption({className,...props}:React.ComponentProps<'caption'>){return <caption {...props} className={cx('xui-table-caption',className)}/>;}
export function TableHead(props:React.ComponentProps<'thead'>){return <thead {...props}/>;}
export function TableBody(props:React.ComponentProps<'tbody'>){return <tbody {...props}/>;}
export type TableRowTone='default'|'success'|'warning'|'error';
/** Host-owned presentation facts. Tone never implies selection or permission. */
export interface TableRowState {selected?:boolean;expanded?:boolean;tone?:TableRowTone}
export function TableRow({className,selected,expanded,tone,...props}:React.ComponentProps<'tr'> & TableRowState){return <tr {...props} className={cx('xui-table-row',className)} data-selected={selected} data-expanded={expanded} data-tone={tone}/>;}
export interface StickyCellProps {sticky?:'start'|'end';stickyOffset?:React.CSSProperties['insetInlineStart']}
function stickyStyle(sticky:StickyCellProps['sticky'],offset:StickyCellProps['stickyOffset'],style:React.CSSProperties|undefined){return sticky&&offset!==undefined?{...style,[sticky==='start'?'insetInlineStart':'insetInlineEnd']:offset}:style;}
export function TableHeaderCell({sticky,stickyOffset,style,...props}:React.ComponentProps<'th'>&StickyCellProps){return <th scope="col" {...props} data-sticky={sticky} style={stickyStyle(sticky,stickyOffset,style)}/>;}
export function TableCell({sticky,stickyOffset,style,...props}:React.ComponentProps<'td'>&StickyCellProps){return <td {...props} data-sticky={sticky} style={stickyStyle(sticky,stickyOffset,style)}/>;}
export function TableExpandedRow({colSpan,children,className,...props}:React.ComponentProps<'tr'>&{colSpan:number}){return <tr {...props} className={cx('xui-table-row xui-table-expanded-row',className)}><td colSpan={colSpan}>{children}</td></tr>;}
export function TableExpandButton({expanded,controls,className,...props}:React.ComponentProps<'button'>&{expanded:boolean;controls:string}){return <button type="button" {...props} aria-expanded={expanded} aria-controls={controls} className={cx('xui-sort-button xui-table-expand-button',className)}/>;}
/** Host owns aria-sort on the th and the actual ordering; one click, one callback. */
export function SortButton({className,...props}:React.ComponentProps<'button'>){return <button type="button" {...props} className={cx('xui-sort-button',className)}/>;}

/** Visual row-action layout only; the host retains labels, permissions and callbacks. */
export function TableActions({className,...props}:React.ComponentProps<'div'>){return <div {...props} className={cx('xui-table-actions',className)}/>;}
