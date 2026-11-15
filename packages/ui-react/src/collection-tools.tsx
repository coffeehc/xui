import * as React from 'react';
import {Button} from './button.js';

/** 吸附于最近滚动容器，offset 为 CSS 像素并受宿主滚动边界限制。 */
export interface AffixProps extends React.ComponentProps<'div'> {offset?:number}
export function Affix({offset=0,className,style,...props}:AffixProps) {
  if(!Number.isFinite(offset)||offset<0)throw new RangeError('Affix offset must be nonnegative');
  return <div {...props} className={['xui-affix',className].filter(Boolean).join(' ')} style={{top:offset,...style}}/>;
}

/** 超过 threshold 像素后显示，scrollRef 可指定内部滚动区，省略时控制窗口。 */
export interface BackToTopProps {label:string; scrollRef?:React.RefObject<HTMLElement|null>; threshold?:number}
export function BackToTop({label,scrollRef,threshold=200}:BackToTopProps) {
  if(!Number.isFinite(threshold)||threshold<0)throw new RangeError('BackToTop threshold must be nonnegative');
  const [visible,setVisible]=React.useState(false);
  React.useEffect(()=>{
    const element=scrollRef?.current,target=element??window;
    const check=()=>setVisible((element?element.scrollTop:window.scrollY)>threshold);
    check();target.addEventListener('scroll',check,{passive:true});return()=>target.removeEventListener('scroll',check);
  },[scrollRef,threshold]);
  return <Button variant="secondary" hidden={!visible} onClick={()=>{
    const behavior=window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth';
    (scrollRef?.current??window).scrollTo({top:0,behavior});
  }}>{label}</Button>;
}

/** 接近尾部时请求下一页，内部串行化并提供失败重试；宿主负责追加记录与 hasMore。 */
export interface InfiniteScrollProps {
  children:React.ReactNode; hasMore:boolean; loadMore:()=>Promise<void>; label?:string; endMessage?:React.ReactNode;
}
export function InfiniteScroll({children,hasMore,loadMore,label='加载更多',endMessage='已加载全部'}:InfiniteScrollProps) {
  const sentinel=React.useRef<HTMLDivElement>(null),locked=React.useRef(false),mounted=React.useRef(false);
  const attempted=React.useRef<{children:React.ReactNode}|null>(null);
  const [pending,setPending]=React.useState(false),[failed,setFailed]=React.useState(false);
  const latest=React.useRef({hasMore,loadMore});latest.current={hasMore,loadMore};
  React.useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
  const load=React.useCallback(async()=>{
    if(locked.current||!latest.current.hasMore)return;
    locked.current=true;setPending(true);setFailed(false);
    try {await latest.current.loadMore();} catch {if(mounted.current)setFailed(true);}
    finally {locked.current=false;if(mounted.current)setPending(false);}
  },[]);
  React.useEffect(()=>{
    const node=sentinel.current;if(!node||!hasMore||failed||pending)return;
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(entry=>entry.isIntersecting)&&attempted.current?.children!==children){
        attempted.current={children};void load();
      }
    });
    observer.observe(node);return()=>observer.disconnect();
  },[hasMore,failed,pending,children,load]);
  return <div className="xui-infinite-scroll" aria-busy={pending}>{children}<div ref={sentinel}>
    <span role="status">{pending?'正在加载':failed?'加载失败，请重试':!hasMore?endMessage:null}</span>
    {hasMore&&<Button variant="secondary" disabled={pending} onClick={()=>void load()}>{failed?'重试':label}</Button>}
  </div></div>;
}

/** 固定行高虚拟列表，height 与 itemHeight 单位为 CSS 像素，内容需适配行高。 */
export interface VirtualListProps<T> {
  label:string; items:readonly T[]; itemKey:(item:T)=>string; renderItem:(item:T,index:number)=>React.ReactNode;
  height:number; itemHeight:number; overscan?:number;
}
export function VirtualList<T>({label,items,itemKey,renderItem,height,itemHeight,overscan=3}:VirtualListProps<T>) {
  if(!Number.isFinite(height)||height<=0||!Number.isFinite(itemHeight)||itemHeight<=0||!Number.isInteger(overscan)||overscan<0)throw new RangeError('VirtualList requires positive geometry and nonnegative integer overscan');
  const viewport=React.useRef<HTMLDivElement>(null),[scrollTop,setScrollTop]=React.useState(0),[focused,setFocused]=React.useState<string|null>(null);
  const start=Math.max(0,Math.min(Math.floor(scrollTop/itemHeight)-overscan,Math.max(0,items.length-1)));
  const end=Math.min(items.length,Math.ceil((scrollTop+height)/itemHeight)+overscan);
  const focusIndex=focused===null?-1:items.findIndex(item=>itemKey(item)===focused);
  const indices=Array.from({length:Math.max(0,end-start)},(_,index)=>start+index);
  // 保留仍存在的焦点行，滚动不会卸载用户正在操作的控件。
  if(focusIndex>=0&&!indices.includes(focusIndex))indices.push(focusIndex);
  indices.sort((a,b)=>a-b);
  React.useLayoutEffect(()=>{
    const node=viewport.current;if(node){const next=Math.min(node.scrollTop,Math.max(0,items.length*itemHeight-height));if(next!==node.scrollTop)node.scrollTop=next;setScrollTop(next);}
  },[items.length,height,itemHeight]);
  React.useLayoutEffect(()=>{
    if(focused!==null&&focusIndex<0){viewport.current?.focus();setFocused(null);}
  },[focused,focusIndex]);
  return <div ref={viewport} className="xui-virtual-list" role="list" aria-label={label} tabIndex={0} style={{height}}
    onScroll={event=>setScrollTop(event.currentTarget.scrollTop)} onBlurCapture={event=>{if(!event.currentTarget.contains(event.relatedTarget as Node|null))setFocused(null);}}>
    <div className="xui-virtual-list-space" style={{height:items.length*itemHeight}}>
      {indices.map(index=><div key={itemKey(items[index])} role="listitem" aria-posinset={index+1} aria-setsize={items.length}
        className="xui-virtual-list-row" style={{height:itemHeight,top:index*itemHeight}} onFocusCapture={()=>setFocused(itemKey(items[index]))}>{renderItem(items[index],index)}</div>)}
    </div>
  </div>;
}
