import * as React from 'react';
import {NativeSelect} from './forms.js';

/** 宿主持有任务及列归属，拖放与原生选择器共用移列事件，未知列任务保留在未分类区。 */
export interface KanbanProps<T> {
  label:string;columns:readonly {id:string;title:string;disabled?:boolean}[];items:readonly T[];
  itemKey:(item:T)=>string;getColumnId:(item:T)=>string;renderItem:(item:T)=>React.ReactNode;
  onMove:(id:string,columnId:string)=>void;disabled?:boolean;
}
export function Kanban<T>({label,columns,items,itemKey,getColumnId,renderItem,onMove,disabled}:KanbanProps<T>) {
  const dragging=React.useRef<string|null>(null),selectors=React.useRef(new Map<string,HTMLSelectElement>()),[announcement,setAnnouncement]=React.useState('');
  const columnIds=new Set(columns.map(column=>column.id)),keys=items.map(itemKey),unknown=items.filter(item=>!columnIds.has(getColumnId(item)));
  if(columnIds.size!==columns.length||new Set(keys).size!==keys.length)throw new TypeError('Kanban requires distinct column and item IDs');
  const visible=[...columns,...(unknown.length?[{id:null,title:'未分类',disabled:true}]:[])];
  const move=(id:string,columnId:string,restoreFocus=false)=>{
    const column=columns.find(item=>item.id===columnId),index=items.findIndex(item=>itemKey(item)===id);
    if(disabled||!column||column.disabled||index<0||getColumnId(items[index])===columnId)return;
    onMove(id,columnId);setAnnouncement(`移动目标为${column.title}`);
    if(restoreFocus)requestAnimationFrame(()=>selectors.current.get(id)?.focus());
  };
  return <div className="xui-kanban" role="region" aria-label={label}>{visible.map(column=>{
    const rows=column.id===null?unknown:items.filter(item=>getColumnId(item)===column.id);
    return <section key={column.id===null?'unknown':'column:'+column.id} className="xui-kanban-column" aria-label={column.title}
      onDragOver={event=>{if(!disabled&&!column.disabled&&dragging.current!==null){event.preventDefault();event.dataTransfer.dropEffect='move';}}}
      onDrop={event=>{event.preventDefault();const id=dragging.current;dragging.current=null;if(id!==null&&column.id!==null)move(id,column.id);}}>
      <h3 className="xui-label">{column.title} <span aria-label={`${column.title}数量`}>{rows.length}</span></h3>
      <div className="xui-kanban-cards">{rows.map(item=><article key={itemKey(item)} data-kanban-id={itemKey(item)} className="xui-kanban-card" draggable={!disabled}
        onDragStart={event=>{if(disabled)return;dragging.current=itemKey(item);event.dataTransfer.effectAllowed='move';event.dataTransfer.setData('text/plain',itemKey(item));}}
        onDragEnd={()=>{dragging.current=null;}}>
        {renderItem(item)}<NativeSelect ref={node=>{if(node)selectors.current.set(itemKey(item),node);else selectors.current.delete(itemKey(item));}} data-kanban-move="" aria-label={`${label} ${itemKey(item)} 移动到`} value={getColumnId(item)} disabled={disabled} onChange={event=>move(itemKey(item),event.target.value,true)}>
          {!columnIds.has(getColumnId(item))&&<option value={getColumnId(item)}>未分类</option>}
          {columns.map(choice=><option key={choice.id} value={choice.id} disabled={choice.disabled}>{choice.title}</option>)}
        </NativeSelect>
      </article>)}</div>
    </section>;
  })}<span className="xui-visually-hidden" role="status">{announcement}</span></div>;
}
