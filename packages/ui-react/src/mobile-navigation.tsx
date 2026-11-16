import {useComponentPresentation,type ComponentPresentationProps} from './component-presentation.js';
import * as React from 'react';
import {Button} from './button.js';

/** 滑动只展开动作，执行仍需明确点击；键盘可通过具名入口展开同一组动作。 */
export interface SwipeActionsProps extends ComponentPresentationProps<'div'> {
  label:string; children:React.ReactNode;
  actions:readonly {id:string;label:string;onAction:()=>void;disabled?:boolean;tone?:'default'|'danger'}[];
  onOpenChange?:(open:boolean)=>void;disabled?:boolean;readOnly?:boolean;swipeThreshold?:number;actionsLabel?:string;
}
export function SwipeActions({controlSize,rootProps,label,children,actions,onOpenChange,disabled,readOnly,swipeThreshold=40,actionsLabel='操作'}:SwipeActionsProps) {
  const presentation=useComponentPresentation('swipeActions',controlSize);
  if(!Number.isFinite(swipeThreshold)||swipeThreshold<=0)throw new RangeError('SwipeActions swipeThreshold must be positive');
  const [open,setOpen]=React.useState(false),start=React.useRef<{x:number;y:number;pointer:number}|null>(null);
  const trigger=React.useRef<HTMLButtonElement>(null),id=React.useId();
  const change=(next:boolean)=>{setOpen(next);if(next!==open)onOpenChange?.(next);};
  return presentation.wrap(<div {...presentation.root(rootProps,"xui-swipe-actions")} data-disabled={disabled||undefined} data-readonly={readOnly||undefined} data-expanded={open} data-open={open||undefined}
    onPointerDown={event=>{
      if(!disabled&&event.button===0&&!((event.target as HTMLElement).closest('button,a,input,select,textarea,[contenteditable]'))){
        start.current={x:event.clientX,y:event.clientY,pointer:event.pointerId};
        event.currentTarget.setPointerCapture(event.pointerId);
      }
    }}
    onPointerCancel={()=>{start.current=null;}} onPointerUp={event=>{
      const origin=start.current;start.current=null;
      if(disabled||!origin||origin.pointer!==event.pointerId)return;
      const dx=event.clientX-origin.x,dy=event.clientY-origin.y;
      if(Math.abs(dx)>swipeThreshold&&Math.abs(dx)>Math.abs(dy))change(dx*(getComputedStyle(event.currentTarget).direction==='rtl'?-1:1)<0);
    }}>
    <div {...presentation.part('content')} className="xui-swipe-content">{children}<Button {...presentation.part('trigger')} data-expanded={open} disabled={disabled} ref={trigger} variant="secondary" aria-label={`${label} ${actionsLabel}`}
      aria-expanded={open} aria-controls={id} onClick={()=>change(!open)}>{actionsLabel}</Button></div>
    <div {...presentation.part('actions')} id={id} hidden={!open} className="xui-inline-actions" aria-label={`${label} ${actionsLabel}列表`}>
      {actions.map(action=><Button {...presentation.part('action')} key={action.id} variant="text" tone={action.tone} disabled={disabled||readOnly||action.disabled} onClick={()=>{
        if(disabled||readOnly||action.disabled)return;action.onAction();change(false);trigger.current?.focus();
      }}>{action.label}</Button>)}
    </div>
  </div>);
}

/** 横向滚动吸附到整页，索引从 0 开始；按钮和方向键与手指滚动使用同一索引。 */
export interface SnapPagingProps extends ComponentPresentationProps<'section'> {
  label:string; items:readonly {id:string;label:string;content:React.ReactNode}[];
  value:number; onValueChange:(index:number)=>void;disabled?:boolean;readOnly?:boolean;previousLabel?:string;nextLabel?:string;renderSummary?:(index:number,total:number)=>React.ReactNode;
}
export function SnapPaging({controlSize,rootProps,label,items,value,onValueChange,disabled,readOnly,previousLabel='上一页',nextLabel='下一页',renderSummary}:SnapPagingProps) {
  const presentation=useComponentPresentation('snapPaging',controlSize);
  if(!Number.isInteger(value)||value<0||value>=Math.max(1,items.length))throw new RangeError('SnapPaging value must identify a page');
  const root=React.useRef<HTMLDivElement>(null),nodes=React.useRef(new Map<string,HTMLElement>());
  const current=React.useRef({value,onValueChange,items,disabled,readOnly});current.current={value,onValueChange,items,disabled,readOnly};
  React.useLayoutEffect(()=>{
    const node=nodes.current.get(items[value]?.id),scroller=root.current;
    if(node&&scroller)scroller.scrollLeft=getComputedStyle(scroller).direction==='rtl'?-value*scroller.clientWidth:value*scroller.clientWidth;
  },[value,items.length,disabled,readOnly]);
  React.useEffect(()=>{
    const scroller=root.current;if(!scroller)return;
    let timer:ReturnType<typeof setTimeout>;
    const sync=()=>{const blocked=current.current.disabled||current.current.readOnly;clearTimeout(timer);timer=setTimeout(()=>{
      if(!scroller.clientWidth||!current.current.items.length)return;
      const next=Math.max(0,Math.min(current.current.items.length-1,Math.round(Math.abs(scroller.scrollLeft)/scroller.clientWidth)));
      if(!blocked&&next!==current.current.value&&!current.current.disabled&&!current.current.readOnly)current.current.onValueChange(next);
      requestAnimationFrame(()=>{if(scroller.isConnected)scroller.scrollLeft=current.current.value*scroller.clientWidth*(getComputedStyle(scroller).direction==='rtl'?-1:1);});
    },100);};
    const resize=new ResizeObserver(()=>{
      const direction=getComputedStyle(scroller).direction==='rtl'?-1:1;
      scroller.scrollLeft=current.current.value*scroller.clientWidth*direction;
    });
    resize.observe(scroller);scroller.addEventListener('scroll',sync,{passive:true});
    return()=>{clearTimeout(timer);resize.disconnect();scroller.removeEventListener('scroll',sync);};
  },[]);
  const move=(direction:number)=>{if(!disabled&&!readOnly&&items.length)onValueChange(Math.max(0,Math.min(items.length-1,value+direction)));};
  return presentation.wrap(<section aria-label={label} {...presentation.root(rootProps,"xui-snap-paging")} data-disabled={disabled||undefined} data-readonly={readOnly||undefined}>
    <div {...presentation.part('viewport')} className="xui-snap-pages" ref={root} tabIndex={0} onKeyDown={event=>{
      if(event.nativeEvent.isComposing||event.target!==event.currentTarget||!items.length)return;
      if(disabled||readOnly){if(['ArrowLeft','ArrowRight','Home','End'].includes(event.key))event.preventDefault();return;}
      const rtl=getComputedStyle(event.currentTarget).direction==='rtl';
      if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();move((event.key==='ArrowRight'?1:-1)*(rtl?-1:1));}
      if(event.key==='Home'||event.key==='End'){event.preventDefault();onValueChange(event.key==='Home'?0:items.length-1);}
    }}>{items.map((item,index)=><div {...presentation.part('page')} key={item.id} ref={node=>{if(node)nodes.current.set(item.id,node);else nodes.current.delete(item.id);}}
      className="xui-snap-page" role="group" aria-label={item.label} aria-roledescription="分页" inert={index!==value}>{item.content}</div>)}</div>
    <div {...presentation.part('actions')} className="xui-inline-actions"><Button {...presentation.part('previous')} variant="secondary" disabled={disabled||readOnly||!items.length||value===0} aria-label={`${label} ${previousLabel}`} onClick={()=>move(-1)}>{previousLabel}</Button>
      <output {...presentation.part('summary')} aria-live="polite">{renderSummary?renderSummary(items.length?value+1:0,items.length):`${items.length?value+1:0} / ${items.length}`}</output>
      <Button {...presentation.part('next')} variant="secondary" disabled={disabled||readOnly||!items.length||value===items.length-1} aria-label={`${label} ${nextLabel}`} onClick={()=>move(1)}>{nextLabel}</Button></div>
  </section>);
}

/** 紧凑移动导航保留原生链接，当前路由由宿主声明，位置由页面布局安排。 */
export interface MobileNavProps extends ComponentPresentationProps<'nav'> {
  label:string; value:string;
  items:readonly {id:string;label:string;href:string;icon?:React.ReactNode}[];
}
export function MobileNav({controlSize,rootProps,label,value,items}:MobileNavProps) {
  const presentation=useComponentPresentation('mobileNav',controlSize);
  return presentation.wrap(<nav aria-label={label} {...presentation.root(rootProps,"xui-mobile-nav")}>{items.map(item=><a {...presentation.part('item')} data-current={value===item.id||undefined} key={item.id} href={item.href}
    aria-current={value===item.id?'page':undefined}>{item.icon&&<span {...presentation.part('icon')} aria-hidden="true">{item.icon}</span>}<span {...presentation.part('label')}>{item.label}</span></a>)}</nav>);
}
