import * as React from 'react';
import {cx} from './shared.js';

export const List = {
  Root({className,...props}:React.ComponentProps<'ul'>) { return <ul {...props} className={cx('xui-record-list',className)}/>; },
  Item(props:React.ComponentProps<'li'>) { return <li {...props}/>; },
  Action({className,type='button',...props}:React.ComponentProps<'button'>) { return <button {...props} type={type} className={cx('xui-list-link xui-list-action',className)}/>; },
  Link({className,...props}:React.ComponentProps<'a'>) { return <a {...props} className={cx('xui-list-link',className)}/>; },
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
  return <div ref={root} role="group" aria-label={label} tabIndex={-1} className="xui-overflow-list">
    {items.map((item,index) => <div key={itemKey(item)} data-overflow-item="" inert={index >= count}
      aria-hidden={index >= count || undefined} className={index >= count ? 'xui-overflow-hidden' : undefined}>{renderItem(item)}</div>)}
    {count < items.length && <div ref={more} className="xui-overflow-more">{renderOverflow(items.slice(count))}</div>}
  </div>;
}
