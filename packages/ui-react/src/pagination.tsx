import * as React from 'react';
import {createPaginationController,type PaginationController,type PaginationOptions,type PaginationState} from '@coffeehc/xui-runtime/interaction';
import {assertControllerProps,useOwnedController,type ControllerProps} from './controller.js';
import {Button} from './button.js';
import {Input} from './forms.js';
import {cx,hasContent} from './shared.js';
import {compoundPart,ControlSizeProvider,useControlSize,type ControlSize} from './foundation.js';

/** 页码与跳页文案独立于数据请求；旧 previousLabel/nextLabel 仍优先。 */
export interface PaginationLabels {
 previous:string;next:string;first:string;last:string;page:(page:number)=>string;
 jump:string;jumpSubmit:string;jumpError:(pageCount:number)=>string;
}
export type PaginationProps=Omit<React.ComponentProps<'nav'>,'onChange'> & ControllerProps<PaginationController,PaginationOptions> & {
 previousLabel?:string;nextLabel?:string;labels?:Partial<PaginationLabels>;controlSize?:ControlSize;
 showPages?:boolean;showBoundaryButtons?:boolean;showSummary?:boolean;showJumper?:boolean;
 /** 两端与当前页两侧的可见页数，均为 0..10；不遍历总页数。 */
 siblingCount?:number;boundaryCount?:number;
 renderSummary?:(state:Readonly<PaginationState>)=>React.ReactNode;
};
const defaults:PaginationLabels={previous:'Previous page',next:'Next page',first:'First page',last:'Last page',page:page=>`Page ${page}`,jump:'Go to page',jumpSubmit:'Go',jumpError:count=>`Enter a whole page number from 1 to ${count}.`};
/** 只构造边界与当前窗口；单个缺口显示页码，其余缺口用静态省略号。 */
function pageItems(page:number,count:number,siblings:number,boundary:number){
 const pages=new Set<number>();
 const add=(start:number,end:number)=>{for(let value=start;value<=end;value++)pages.add(value);};
 add(1,Math.min(count,boundary));add(Math.max(1,count-boundary+1),count);add(Math.max(1,page-siblings),Math.min(count,page+siblings));
 const items:(number|string)[]=[];let previous=0;
 for(const value of [...pages].sort((a,b)=>a-b)){
  if(previous&&value-previous===2)items.push(previous+1);
  else if(previous&&value-previous>2)items.push(`gap-${previous}`);
  items.push(value);previous=value;
 }
 return items;
}
export function Pagination(allProps:PaginationProps){
 const {controller:injected,page,defaultPage=1,pageCount,onPageChange,disabled,previousLabel,nextLabel,labels:overrides,controlSize,showPages=false,showBoundaryButtons=false,showSummary=true,showJumper=false,siblingCount=1,boundaryCount=1,renderSummary,className,onFocusCapture,onBlurCapture,ref,...props}=allProps;
 assertControllerProps(injected,allProps,['page','defaultPage','pageCount','onPageChange','disabled']);
 if([siblingCount,boundaryCount].some(count=>!Number.isInteger(count)||count<0||count>10))throw new RangeError('Pagination window counts must be 0..10');
 const latest=React.useRef(onPageChange);latest.current=onPageChange;
 const controller=useOwnedController(injected,()=>createPaginationController({page,defaultPage,pageCount:pageCount!,disabled,onPageChange:next=>latest.current?.(next)}));
 const state=React.useSyncExternalStore(controller.subscribe,controller.getState,controller.getState),size=useControlSize(controlSize),labels={...defaults,...overrides};
 React.useLayoutEffect(()=>{if(!injected)controller.update({page,pageCount,disabled});},[controller,injected,page,pageCount,disabled]);
 if(!Number.isSafeInteger(state.pageCount)||!Number.isSafeInteger(state.page))throw new RangeError('Pagination requires safe finite page counts');
 const [draft,setDraft]=React.useState(''),[attempted,setAttempted]=React.useState(false),jumpId=React.useId(),root=React.useRef<HTMLElement>(null),focused=React.useRef<HTMLElement|null>(null),input=React.useRef<HTMLInputElement>(null);
 React.useImperativeHandle(ref,()=>root.current!);
 const {page:current,pageCount:count}=state,requested=Number(draft),valid=/^[1-9]\d*$/.test(draft)&&Number.isSafeInteger(requested)&&requested<=count;
 const error=attempted&&!valid?(labels.jumpError(count)||defaults.jumpError(count)):null;
 React.useLayoutEffect(()=>{const node=focused.current;if(node&&!node.isConnected){if(root.current?.ownerDocument.activeElement===root.current?.ownerDocument.body)(root.current?.querySelector<HTMLElement>('[data-current="true"]:not(:disabled)')??root.current?.querySelector<HTMLElement>('button:not(:disabled)'))?.focus();focused.current=null;}});
 const jump=()=>{if(state.disabled)return;setAttempted(true);if(valid)controller.setPage(requested);else input.current?.focus();};
 const part=(name:'root'|'previous'|'next'|'first'|'last'|'pages'|'page'|'ellipsis'|'summary'|'jump'|'jumpLabel'|'jumpInput'|'jumpButton'|'error')=>({...compoundPart('pagination',name),'data-control-size':size});
 const summary=renderSummary?renderSummary(state):`${current} / ${count}`;
 const action=(name:'first'|'previous'|'next'|'last',target:number,text:React.ReactNode)=> <Button {...part(name)} disabled={state.disabled||target===current} onClick={()=>controller.setPage(target)}>{text}</Button>;
 return <ControlSizeProvider size={size}><nav aria-label="Pagination" {...props} {...part('root')} ref={root} className={cx('xui-pagination',className)} onFocusCapture={event=>{onFocusCapture?.(event);focused.current=event.target as HTMLElement;}} onBlurCapture={event=>{onBlurCapture?.(event);if((event.target as HTMLElement).isConnected&&!event.currentTarget.contains(event.relatedTarget))focused.current=null;}}>
  {showBoundaryButtons&&action('first',1,labels.first)}{action('previous',Math.max(1,current-1),previousLabel??labels.previous)}
  {showPages&&<div {...part('pages')} className="xui-pagination-pages">{pageItems(current,count,siblingCount,boundaryCount).map(item=>typeof item==='number'?<Button {...part('page')} key={item} variant="outline" data-current={item===current||undefined} aria-current={item===current?'page':undefined} aria-label={labels.page(item)} disabled={state.disabled} onClick={()=>controller.setPage(item)}>{item}</Button>:<span {...part('ellipsis')} key={item} aria-hidden="true">…</span>)}</div>}
  {showSummary&&hasContent(summary)&&<span {...part('summary')} aria-live="polite">{summary}</span>}
  {action('next',Math.min(count,current+1),nextLabel??labels.next)}{showBoundaryButtons&&action('last',count,labels.last)}
  {showJumper&&<div {...part('jump')} className="xui-pagination-jump" role="group" aria-labelledby={jumpId+'-label'}>
   <label {...part('jumpLabel')} id={jumpId+'-label'} htmlFor={jumpId}>{labels.jump}</label>
   <Input {...part('jumpInput')} ref={input} id={jumpId} inputMode="numeric" value={draft} disabled={state.disabled} aria-invalid={!!error||undefined} aria-describedby={error?jumpId+'-error':undefined} onChange={event=>{setDraft(event.target.value);setAttempted(false);}}
    onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();event.stopPropagation();jump();}else if(event.key==='Escape'){event.preventDefault();setDraft('');setAttempted(false);}}}/>
   <Button {...part('jumpButton')} disabled={state.disabled} onClick={jump}>{labels.jumpSubmit}</Button>
   {error&&<span {...part('error')} id={jumpId+'-error'} className="xui-error">{error}</span>}
  </div>}
 </nav></ControlSizeProvider>;
}
