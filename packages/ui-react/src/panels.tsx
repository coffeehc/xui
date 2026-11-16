import * as React from 'react';
import {cx} from './shared.js';
import {compoundPart} from './foundation.js';
import {useViewRelease} from './controller.js';

/** orientation 表示面板排列方向；value、min/max 和 step 的单位均为百分比点。 */
export interface ResizableProps extends Omit<React.ComponentProps<'div'>,'children'> {
 label:string;first:React.ReactNode;second:React.ReactNode;
 value?:number;defaultValue?:number;onValueChange?:(percent:number)=>void;
 min?:number;max?:number;orientation?:'horizontal'|'vertical';disabled?:boolean;
 /** 方向键的步长，默认 1；Shift 使用十倍步长，Home/End 到两端。 */
 step?:number;
}
interface ResizeGesture {
 id:number;start:number;last:number;origin:number;span:number;direction:number;
 orientation:NonNullable<ResizableProps['orientation']>;min:number;max:number;release:()=>void;
}
export function Resizable({label,first,second,value,defaultValue=50,onValueChange,min=10,max=90,orientation='horizontal',disabled=false,step=1,className,style,ref,...props}:ResizableProps){
 if(![min,max,value??defaultValue].every(Number.isFinite)||min<0||max>100||min>=max)throw new RangeError('Invalid Resizable percentage bounds');
 if(!Number.isFinite(step)||step<=0||step>100)throw new RangeError('Resizable step must be positive and at most 100');
 if(!['horizontal','vertical'].includes(orientation))throw new TypeError('Invalid Resizable orientation');
 const [local,setLocal]=React.useState(defaultValue),[dragging,setDragging]=React.useState(false);
 const clamp=(n:number)=>Math.max(min,Math.min(max,n)),percent=clamp(value??local),firstId=React.useId();
 const root=React.useRef<HTMLDivElement>(null),gesture=React.useRef<ResizeGesture|null>(null),lifetime=React.useRef({});
 const latest=React.useRef({value,onValueChange,min,max,percent,orientation,disabled});latest.current={value,onValueChange,min,max,percent,orientation,disabled};
 React.useImperativeHandle(ref,()=>root.current!);
 function request(next:number){const current=latest.current;if(current.disabled)return;next=Math.max(current.min,Math.min(current.max,next));if(current.value===undefined)setLocal(next);if(next!==current.percent)current.onValueChange?.(next);}
 function stop(restore:boolean){
  const active=gesture.current;if(!active)return;gesture.current=null;active.release();setDragging(false);
  // 宿主已确认的外部比例优先；取消只恢复本次手势仍拥有的比例。
  if(restore&&(latest.current.value===undefined||latest.current.percent===active.last))request(active.start);
 }
 useViewRelease(lifetime.current,()=>stop(false));
 React.useLayoutEffect(()=>()=>stop(false),[]);
 React.useLayoutEffect(()=>{
  const active=gesture.current;
  if(active&&(disabled||orientation!==active.orientation||min!==active.min||max!==active.max||value!==undefined&&percent!==active.start&&percent!==active.last))stop(false);
 });
 const extent=()=>{const node=root.current!,panes=Array.from(node.children).filter(element=>element.hasAttribute('data-resize-pane'));return panes.reduce((sum,pane)=>sum+pane.getBoundingClientRect()[orientation==='horizontal'?'width':'height'],0);};
 const remaining=100-percent,tracks=`minmax(0,${percent}fr) auto minmax(0,${remaining}fr)`;
 return <div {...props} ref={root} {...compoundPart('resizable','root')} data-orientation={orientation} data-disabled={disabled||undefined} className={cx('xui-resizable',className)}
  style={{...style,...orientation==='horizontal'?{gridTemplateColumns:tracks}:{gridTemplateColumns:'minmax(0,1fr)',gridTemplateRows:tracks}}}>
  <div {...compoundPart('resizable','firstPane')} data-resize-pane="first" id={firstId} className="xui-resize-pane">{first}</div>
  <div {...compoundPart('resizable','handle')} className="xui-resize-handle" role="separator" aria-orientation={orientation==='horizontal'?'vertical':'horizontal'} aria-label={label}
   aria-controls={firstId} aria-valuemin={min} aria-valuemax={max} aria-valuenow={percent} aria-disabled={disabled||undefined} data-pressed={dragging||undefined} tabIndex={disabled?-1:0}
   onKeyDown={event=>{
    if(disabled||event.defaultPrevented||event.altKey||event.ctrlKey||event.metaKey)return;
    const direction=orientation==='horizontal'&&getComputedStyle(event.currentTarget).direction==='rtl'?-1:1,amount=step*(event.shiftKey?10:1);
    const changes:Record<string,number>={Home:min,End:max,...orientation==='horizontal'?{ArrowLeft:percent-amount*direction,ArrowRight:percent+amount*direction}:{ArrowUp:percent-amount,ArrowDown:percent+amount}};
    if(Object.hasOwn(changes,event.key)){event.preventDefault();event.stopPropagation();request(changes[event.key]);}
   }}
   onPointerDown={event=>{
    if(disabled||event.defaultPrevented||event.button!==0||!event.isPrimary)return;
    stop(false);const handle=event.currentTarget,win=handle.ownerDocument.defaultView!,span=extent();if(span<=0)return;
    const direction=orientation==='horizontal'&&win.getComputedStyle(handle).direction==='rtl'?-1:1,id=event.pointerId,origin=orientation==='horizontal'?event.clientX:event.clientY;
    const active:ResizeGesture={id,start:percent,last:percent,origin,span,direction,orientation,min,max,release:()=>{}};
    let frame=0,position=origin;
    const apply=()=>{if(gesture.current!==active)return;const next=Math.max(min,Math.min(max,active.start+(position-origin)*100/span*direction));if(next!==active.last){active.last=next;request(next);}};
    const move=(next:PointerEvent)=>{if(next.pointerId!==id)return;position=orientation==='horizontal'?next.clientX:next.clientY;if(!frame)frame=win.requestAnimationFrame(()=>{frame=0;apply();});};
    const finish=(next:PointerEvent)=>{if(next.pointerId!==id)return;position=orientation==='horizontal'?next.clientX:next.clientY;win.cancelAnimationFrame(frame);frame=0;apply();stop(false);};
    const cancel=(next:Event)=>{if(!('pointerId'in next)||next.pointerId===id)stop(true);};
    const key=(next:KeyboardEvent)=>{if(next.key==='Escape'){next.preventDefault();next.stopPropagation();stop(true);}};
    const resize=()=>{if(Math.abs(extent()-span)>0.5)stop(false);};
    const observer=new ResizeObserver(resize);observer.observe(root.current!);
    active.release=()=>{win.cancelAnimationFrame(frame);observer.disconnect();win.removeEventListener('pointermove',move);win.removeEventListener('pointerup',finish);win.removeEventListener('pointercancel',cancel);win.removeEventListener('blur',cancel);win.removeEventListener('keydown',key,true);if(handle.hasPointerCapture(id))handle.releasePointerCapture(id);};
    gesture.current=active;setDragging(true);event.preventDefault();handle.focus();
    if(gesture.current!==active||!handle.isConnected){stop(false);return;}
    win.addEventListener('pointermove',move);win.addEventListener('pointerup',finish);win.addEventListener('pointercancel',cancel);win.addEventListener('blur',cancel);win.addEventListener('keydown',key,true);
    try{handle.setPointerCapture(id);}catch{stop(false);}
   }} onLostPointerCapture={()=>stop(true)}/>
  <div {...compoundPart('resizable','secondPane')} data-resize-pane="second" className="xui-resize-pane">{second}</div>
 </div>;
}
