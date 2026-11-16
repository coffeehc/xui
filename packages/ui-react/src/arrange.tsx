import {useComponentPresentation,type ComponentPresentationProps} from './component-presentation.js';
import * as React from 'react';
import {createPortal} from 'react-dom';
import {Button} from './button.js';
import {Dialog} from './dialog.js';
import {usePortalTheme} from './foundation.js';

/** 受控排序保留稳定身份，拖放与上下移动调用同一个顺序变更入口。 */
export interface SortableListProps<T> extends ComponentPresentationProps<'div'> {
  label:string;items:readonly T[];itemKey:(item:T)=>string;renderItem:(item:T)=>React.ReactNode;
  onValueChange:(items:T[])=>void;disabled?:boolean;readOnly?:boolean;previousLabel?:string;nextLabel?:string;formatMove?:(position:number,total:number)=>string;
}
export function SortableList<T>({controlSize,rootProps,label,items,itemKey,renderItem,onValueChange,disabled,readOnly,previousLabel='上移',nextLabel='下移',formatMove}:SortableListProps<T>) {
  const presentation=useComponentPresentation('sortableList',controlSize);
  const dragging=React.useRef<string|null>(null),[announcement,setAnnouncement]=React.useState('');
  const ids=items.map(itemKey),root=React.useRef<HTMLOListElement>(null);
  if(new Set(ids).size!==ids.length)throw new TypeError('SortableList requires distinct item keys');
  function move(id:string,to:number,restoreFocus=false) {
    const from=ids.indexOf(id);if(disabled||readOnly||from<0||to<0||to>=items.length||from===to)return;
    const next=[...items],item=next.splice(from,1)[0];next.splice(to,0,item);onValueChange(next);
    setAnnouncement(formatMove?.(to+1,items.length)??`请求移动至第 ${to+1} 项，共 ${items.length} 项`);
    if(restoreFocus)requestAnimationFrame(()=>{
      const row=Array.from(root.current?.children??[]).find(node=>(node as HTMLElement).dataset.sortKey===id);
      row?.querySelector<HTMLButtonElement>('button[data-sort-move]:not(:disabled)')?.focus();
    });
  }
  return presentation.wrap(<div {...presentation.root(rootProps,"xui-sortable")} data-disabled={disabled||undefined} data-readonly={readOnly||undefined}><ol {...presentation.part('list')} aria-label={label} ref={root} className="xui-sortable-list">
    {items.map((item,index)=>{const id=itemKey(item);return <li {...presentation.part('item')} key={id} draggable={!disabled&&!readOnly} data-sort-key={id}
      onDragStart={event=>{if(disabled||readOnly){event.preventDefault();return;}dragging.current=id;event.dataTransfer.effectAllowed='move';event.dataTransfer.setData('text/plain',id);}}
      onDragEnd={()=>{dragging.current=null;}} onDragOver={event=>{if(!disabled&&!readOnly&&dragging.current!==null){event.preventDefault();event.dataTransfer.dropEffect='move';}}}
      onDrop={event=>{event.preventDefault();const active=dragging.current;dragging.current=null;if(active!==null)move(active,index);}}>
      <div {...presentation.part('content')} className="xui-sortable-content">{renderItem(item)}</div><div {...presentation.part('actions')} className="xui-inline-actions">
        <Button {...presentation.part('previous')} data-sort-move="" variant="secondary" aria-label={`${label} 第 ${index+1} 项${previousLabel}`} disabled={disabled||readOnly||index===0} onClick={()=>move(id,index-1,true)}>{previousLabel}</Button>
        <Button {...presentation.part('next')} data-sort-move="" variant="secondary" aria-label={`${label} 第 ${index+1} 项${nextLabel}`} disabled={disabled||readOnly||index===items.length-1} onClick={()=>move(id,index+1,true)}>{nextLabel}</Button>
      </div></li>;})}
  </ol><span {...presentation.part('status')} className="xui-visually-hidden" role="status">{announcement}</span></div>);
}

/** 列式瀑布流保持 DOM 阅读顺序，列宽由语义尺寸或调用方显式值决定。 */
export interface MasonryProps extends React.ComponentProps<'div'>, ComponentPresentationProps<'div'> {minItemWidth?:React.CSSProperties['columnWidth']}
export function Masonry({controlSize,rootProps,children,minItemWidth='var(--layout-field-min)',className,style,...props}:MasonryProps) {
  const presentation=useComponentPresentation('masonry',controlSize);
  return presentation.wrap(<div {...props} {...presentation.root(rootProps,['xui-masonry',className].filter(Boolean).join(' '))} style={{...rootProps?.style,columnWidth:minItemWidth,...style}}>
    {React.Children.map(children,child=>child==null?null:<div {...presentation.part('item')} className="xui-masonry-item">{child}</div>)}
  </div>);
}

/** 引导步骤的目标由宿主解析；弹层拥有键盘焦点，关闭后恢复指定入口。 */
export interface TourProps extends ComponentPresentationProps<'div'> {
  open:boolean;onOpenChange:(open:boolean)=>void;index:number;onIndexChange:(index:number)=>void;
  steps:readonly {id:string;title:string;description:React.ReactNode;target:()=>HTMLElement|null}[];
  finalFocus?:React.RefObject<HTMLElement|null>;previousLabel?:string;nextLabel?:string;finishLabel?:string;unavailableLabel?:React.ReactNode;renderSummary?:(position:number,total:number)=>React.ReactNode;
}
export function Tour({controlSize,rootProps,open,onOpenChange,index,onIndexChange,steps,finalFocus,previousLabel='上一步',nextLabel='下一步',finishLabel='完成引导',unavailableLabel='当前目标暂不可见，可继续查看下一步。',renderSummary}:TourProps) {
  const presentation=useComponentPresentation('tour',controlSize);
  if(!Number.isInteger(index)||index<0)throw new RangeError('Tour index must be nonnegative');
  const current=Math.min(index,Math.max(0,steps.length-1)),step=steps[current],theme=usePortalTheme();
  const [bounds,setBounds]=React.useState<{top:number;left:number;width:number;height:number}|null>(null);
  React.useLayoutEffect(()=>{
    if(!open||!step){setBounds(null);return;}
    const target=step.target();if(!target){setBounds(null);return;}
    target.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
    const measure=()=>{
      if(!target.isConnected){setBounds(null);return;}
      const {top,left,width,height}=target.getBoundingClientRect();
      setBounds(previous=>previous&&previous.top===top&&previous.left===left&&previous.width===width&&previous.height===height?previous:{top,left,width,height});
    };
    measure();const resize=new ResizeObserver(measure);resize.observe(target);
    window.addEventListener('scroll',measure,true);window.addEventListener('resize',measure);
    return()=>{resize.disconnect();window.removeEventListener('scroll',measure,true);window.removeEventListener('resize',measure);};
  },[open,step]);
  return presentation.wrap(<><Dialog.Root open={open&&!!step} onOpenChange={onOpenChange}>
    <Dialog.Content {...presentation.root(rootProps,undefined)} finalFocus={finalFocus}><Dialog.Header {...presentation.part('header')}><Dialog.Title {...presentation.part('title')}>{step?.title}</Dialog.Title></Dialog.Header>
      <Dialog.Body {...presentation.part('body')}>{step?.description}{!bounds&&<p {...presentation.part('unavailable')} role="status">{unavailableLabel}</p>}</Dialog.Body>
      <Dialog.Footer {...presentation.part('footer')}><Button {...presentation.part('previous')} variant="secondary" disabled={current===0} onClick={()=>onIndexChange(current-1)}>{previousLabel}</Button>
        <span {...presentation.part('summary')} aria-live="polite">{renderSummary?renderSummary(step?current+1:0,steps.length):`${step?current+1:0} / ${steps.length}`}</span>
        <Button {...presentation.part('next')} onClick={()=>{if(current>=steps.length-1)onOpenChange(false);else onIndexChange(current+1);}}>{current>=steps.length-1?finishLabel:nextLabel}</Button>
      </Dialog.Footer></Dialog.Content>
  </Dialog.Root>{open&&bounds&&typeof document!=='undefined'&&createPortal(<div {...theme} {...presentation.part('highlight')} aria-hidden="true" className="xui-tour-highlight"
    style={{...theme.style,...bounds}}/>,document.body)}</>);
}
