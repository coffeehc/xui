import * as React from 'react';
import {cx} from './shared.js';
import {compoundPart,spaceValue,type Space} from './foundation.js';

/** 原生列表的间距、内边距和分隔线；复合内容复用 Item。 */
export type ListProps=React.ComponentProps<'ul'>&{separators?:boolean;gap?:Space;padding?:Space};
/** selected/expanded 是宿主事实；disabled 保护本项的 Action/Link，内嵌条目独立。 */
export type ListItemProps=React.ComponentProps<'li'>&{selected?:boolean;disabled?:boolean;expanded?:boolean};
const ListItemContext=/* @__PURE__ */ React.createContext(false);

export const List = {
  Root({className,separators=true,gap,padding,style,...props}:ListProps) { return <ul {...props} {...compoundPart('list','root')} data-separators={separators} style={{rowGap:gap&&spaceValue(gap),padding:padding&&spaceValue(padding),...style}} className={cx('xui-record-list',className)}/>; },
  Item({selected,disabled=false,expanded,...props}:ListItemProps) { return <ListItemContext.Provider value={disabled}><li {...props} {...compoundPart('list','item')} data-selected={selected} data-expanded={expanded} aria-disabled={disabled}/></ListItemContext.Provider>; },
  Action({className,type='button',disabled,...props}:React.ComponentProps<'button'>) {const itemDisabled=React.useContext(ListItemContext);return <button {...props} {...compoundPart('list','action')} disabled={disabled||itemDisabled} type={type} className={cx('xui-list-link xui-list-action',className)}/>; },
  Link({className,onClick,onAuxClick,href,'aria-disabled':disabled,...props}:React.ComponentProps<'a'>) {const itemDisabled=React.useContext(ListItemContext),blocked=itemDisabled||disabled===true||disabled==='true';return <a {...props} {...compoundPart('list','link')} aria-disabled={blocked||undefined} href={blocked?undefined:href} onClick={event=>{if(blocked)event.preventDefault();else onClick?.(event);}} onAuxClick={event=>{if(blocked)event.preventDefault();else onAuxClick?.(event);}} className={cx('xui-list-link',className)}/>; },
};
export interface OverflowListProps<T> {
  label:string;items:readonly T[];itemKey:(item:T)=>string;renderItem:(item:T)=>React.ReactNode;
  renderOverflow:(hidden:readonly T[])=>React.ReactNode;
}
export function OverflowList<T>({label,items,itemKey,renderItem,renderOverflow}: OverflowListProps<T>) {
  const root = React.useRef<HTMLDivElement>(null);
  const more = React.useRef<HTMLDivElement>(null);
  const focusAfterResize = React.useRef<{count:number;index:number} | null>(null);
  const measured = React.useRef({geometry:'', reserve:0});
  const [limit,setLimit] = React.useState(Infinity);
  const count = Math.min(limit,items.length);
  React.useLayoutEffect(() => {
    const node = root.current!;
    const rows = Array.from(node.querySelectorAll<HTMLElement>(':scope > [data-overflow-item]'));
    const view = node.ownerDocument.defaultView!;
    const measure = () => {
      const style = view.getComputedStyle(node);
      const gap = parseFloat(style.columnGap) || 0;
      const available = node.clientWidth - (parseFloat(style.paddingLeft)||0) - (parseFloat(style.paddingRight)||0);
      const widths = rows.map(row => row.getBoundingClientRect().width);
      const geometry = [available,gap,...widths].join(',');
      if (measured.current.geometry !== geometry) measured.current = {geometry,reserve:0};
      const total = widths.reduce((sum,w) => sum+w,0) + gap*Math.max(0,rows.length-1);
      let fit = rows.length;
      if (total > available && rows.length) {
        // 同一组宽度下保留已见过的最大收纳入口宽度，避免计数换位导致来回折叠。
        measured.current.reserve = Math.max(measured.current.reserve,more.current?.getBoundingClientRect().width ?? 0);
        let used = measured.current.reserve;
        fit = 0;
        while (fit < rows.length-1 && used + widths[fit] + gap <= available) {used += widths[fit] + gap; fit++;}
      }
      if (fit === count) return;
      const focused = node.ownerDocument.activeElement;
      if (fit < count && rows.slice(fit,count).some(row => row.contains(focused)) ||
          fit === rows.length && more.current?.contains(focused)) focusAfterResize.current = {count:fit,index:count};
      setLimit(fit);
    };
    measure();
    const observer = new ResizeObserver(measure);
    for (const element of [node,...rows,more.current]) if (element) observer.observe(element);
    return () => observer.disconnect();
  },[items,count]);
  React.useLayoutEffect(() => {
    const pending = focusAfterResize.current;
    if (pending?.count !== count) return;
    focusAfterResize.current = null;
    const selector = 'button:not(:disabled),a[href],input:not(:disabled),[tabindex="0"]';
    const restored = root.current?.querySelectorAll<HTMLElement>(':scope > [data-overflow-item]')[pending.index];
    const target = more.current?.querySelector<HTMLElement>(selector) ?? restored?.querySelector<HTMLElement>(selector) ?? root.current;
    target?.focus({preventScroll:true});
  },[count]);
  return <div {...compoundPart('overflowList','root')} ref={root} role="group" aria-label={label} tabIndex={-1} className="xui-overflow-list">
    {items.map((item,index) => <div {...compoundPart('overflowList','item')} key={itemKey(item)} data-overflow-item="" inert={index >= count}
      aria-hidden={index >= count || undefined} className={index >= count ? 'xui-overflow-hidden' : undefined}>{renderItem(item)}</div>)}
    {count < items.length && <div {...compoundPart('overflowList','overflow')} ref={more} className="xui-overflow-more">{renderOverflow(items.slice(count))}</div>}
  </div>;
}
