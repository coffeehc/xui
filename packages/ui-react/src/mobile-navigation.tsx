import * as React from 'react';
import {Button} from './button.js';

/** 滑动只展开动作，执行仍需明确点击；键盘可通过具名入口展开同一组动作。 */
export interface SwipeActionsProps {
  label:string; children:React.ReactNode;
  actions:readonly {id:string;label:string;onAction:()=>void;disabled?:boolean;tone?:'default'|'danger'}[];
  onOpenChange?:(open:boolean)=>void;
}
export function SwipeActions({label,children,actions,onOpenChange}:SwipeActionsProps) {
  const [open,setOpen]=React.useState(false),start=React.useRef<{x:number;y:number;pointer:number}|null>(null);
  const trigger=React.useRef<HTMLButtonElement>(null),id=React.useId();
  const change=(next:boolean)=>{setOpen(next);if(next!==open)onOpenChange?.(next);};
  return <div className="xui-swipe-actions" data-open={open||undefined}
    onPointerDown={event=>{
      if(event.button===0&&!((event.target as HTMLElement).closest('button,a,input,select,textarea'))){
        start.current={x:event.clientX,y:event.clientY,pointer:event.pointerId};
        event.currentTarget.setPointerCapture(event.pointerId);
      }
    }}
    onPointerCancel={()=>{start.current=null;}} onPointerUp={event=>{
      const origin=start.current;start.current=null;
      if(!origin||origin.pointer!==event.pointerId)return;
      const dx=event.clientX-origin.x,dy=event.clientY-origin.y;
      if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy))change(dx*(getComputedStyle(event.currentTarget).direction==='rtl'?-1:1)<0);
    }}>
    <div className="xui-swipe-content">{children}<Button ref={trigger} variant="secondary" aria-label={`${label} 操作`}
      aria-expanded={open} aria-controls={id} onClick={()=>change(!open)}>操作</Button></div>
    <div id={id} hidden={!open} className="xui-inline-actions" aria-label={`${label} 操作列表`}>
      {actions.map(action=><Button key={action.id} variant="text" tone={action.tone} disabled={action.disabled} onClick={()=>{
        action.onAction();change(false);trigger.current?.focus();
      }}>{action.label}</Button>)}
    </div>
  </div>;
}

/** 横向滚动吸附到整页，索引从 0 开始；按钮和方向键与手指滚动使用同一索引。 */
export interface SnapPagingProps {
  label:string; items:readonly {id:string;label:string;content:React.ReactNode}[];
  value:number; onValueChange:(index:number)=>void;
}
export function SnapPaging({label,items,value,onValueChange}:SnapPagingProps) {
  if(!Number.isInteger(value)||value<0||value>=Math.max(1,items.length))throw new RangeError('SnapPaging value must identify a page');
  const root=React.useRef<HTMLDivElement>(null),nodes=React.useRef(new Map<string,HTMLElement>());
  const current=React.useRef({value,onValueChange,items});current.current={value,onValueChange,items};
  React.useLayoutEffect(()=>{
    const node=nodes.current.get(items[value]?.id),scroller=root.current;
    if(node&&scroller)scroller.scrollLeft=getComputedStyle(scroller).direction==='rtl'?-value*scroller.clientWidth:value*scroller.clientWidth;
  },[value,items.length]);
  React.useEffect(()=>{
    const scroller=root.current;if(!scroller)return;
    let timer:ReturnType<typeof setTimeout>;
    const sync=()=>{clearTimeout(timer);timer=setTimeout(()=>{
      if(!scroller.clientWidth||!current.current.items.length)return;
      const next=Math.max(0,Math.min(current.current.items.length-1,Math.round(Math.abs(scroller.scrollLeft)/scroller.clientWidth)));
      if(next!==current.current.value)current.current.onValueChange(next);
    },100);};
    const resize=new ResizeObserver(()=>{
      const direction=getComputedStyle(scroller).direction==='rtl'?-1:1;
      scroller.scrollLeft=current.current.value*scroller.clientWidth*direction;
    });
    resize.observe(scroller);scroller.addEventListener('scroll',sync,{passive:true});
    return()=>{clearTimeout(timer);resize.disconnect();scroller.removeEventListener('scroll',sync);};
  },[]);
  const move=(direction:number)=>onValueChange(Math.max(0,Math.min(items.length-1,value+direction)));
  return <section aria-label={label} className="xui-snap-paging">
    <div className="xui-snap-pages" ref={root} tabIndex={0} onKeyDown={event=>{
      if(event.target!==event.currentTarget||!items.length)return;
      const rtl=getComputedStyle(event.currentTarget).direction==='rtl';
      if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();move((event.key==='ArrowRight'?1:-1)*(rtl?-1:1));}
      if(event.key==='Home'||event.key==='End'){event.preventDefault();onValueChange(event.key==='Home'?0:items.length-1);}
    }}>{items.map((item,index)=><div key={item.id} ref={node=>{if(node)nodes.current.set(item.id,node);else nodes.current.delete(item.id);}}
      className="xui-snap-page" role="group" aria-label={item.label} aria-roledescription="分页" inert={index!==value}>{item.content}</div>)}</div>
    <div className="xui-inline-actions"><Button variant="secondary" disabled={!items.length||value===0} aria-label={`${label} 上一页`} onClick={()=>move(-1)}>上一页</Button>
      <output aria-live="polite">{items.length?value+1:0} / {items.length}</output>
      <Button variant="secondary" disabled={!items.length||value===items.length-1} aria-label={`${label} 下一页`} onClick={()=>move(1)}>下一页</Button></div>
  </section>;
}

/** 紧凑移动导航保留原生链接，当前路由由宿主声明，位置由页面布局安排。 */
export interface MobileNavProps {
  label:string; value:string;
  items:readonly {id:string;label:string;href:string;icon?:React.ReactNode}[];
}
export function MobileNav({label,value,items}:MobileNavProps) {
  return <nav aria-label={label} className="xui-mobile-nav">{items.map(item=><a key={item.id} href={item.href}
    aria-current={value===item.id?'page':undefined}>{item.icon&&<span aria-hidden="true">{item.icon}</span>}<span>{item.label}</span></a>)}</nav>;
}
