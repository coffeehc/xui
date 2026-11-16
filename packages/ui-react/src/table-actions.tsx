import {compoundPart} from './foundation.js';
import * as React from 'react';
import {Button, type ButtonTone} from './button.js';
import {Menu} from './menu.js';
import {cx} from './shared.js';

export type TableActionPlacement = 'inline' | 'auto' | 'menu';
export interface TableAction {
  id: string;
  label: string;
  ariaLabel?: string;
  placement?: TableActionPlacement;
  tone?: ButtonTone;
  disabled?: boolean;
  icon?:React.ReactNode;
  description?:string;
  shortcut?:string;
  /** Resolve when the next surface closes: the row may have changed width in the meantime. */
  onAction: (returnFocus: () => HTMLButtonElement | null) => void;
}
export interface TableActionOverflow {
  label: string;
  ariaLabel?: string;
  /** Auto actions move together below this row width. Accepts a CSS length (including rem or a token). */
  collapseBelow?: string;
  /** Fit keeps as many leading auto actions inline as their rendered labels allow. */
  strategy?: 'threshold' | 'fit';
}
type LayoutProps = React.ComponentProps<'div'>;
export type TableActionsProps = LayoutProps & {items?: readonly TableAction[]; overflow?: TableActionOverflow};

function ActionButton({action, ref, returnFocus}: {
  action: TableAction;
  ref?: React.Ref<HTMLButtonElement>;
  returnFocus?: () => HTMLButtonElement | null;
}) {
  return <Button {...compoundPart('tableActions', 'inlineAction')} ref={ref} variant="text" size="xs" tone={action.tone}
    aria-label={action.ariaLabel} disabled={action.disabled} onClick={event => {
      const button = event.currentTarget;
      action.onAction(returnFocus ?? (() => button.isConnected ? button : null));
    }}><ActionLabel action={action}/></Button>;
}
function ActionLabel({action}:{action:TableAction}){return <>{action.icon&&<span aria-hidden="true" className="xui-icon-container">{action.icon}</span>}{action.label}</>;}
function ActionMenuItem({action,onFocus,returnFocus}:{action:TableAction;onFocus:()=>void;returnFocus:()=>HTMLButtonElement|null}){
  const id=React.useId();
  return <Menu.Item disabled={action.disabled} tone={action.tone} aria-label={action.ariaLabel??action.label} aria-describedby={action.description?id:undefined} onFocus={onFocus} onClick={()=>action.onAction(returnFocus)}>
    {action.icon&&<Menu.Icon>{action.icon}</Menu.Icon>}<span className="xui-menu-copy"><Menu.Label>{action.label}</Menu.Label>{action.description&&<Menu.Description id={id}>{action.description}</Menu.Description>}</span>{action.shortcut&&<Menu.Shortcut>{action.shortcut}</Menu.Shortcut>}
  </Menu.Item>;
}

/** Children remain inline. Only configured actions participate in the overflow policy. */
export function TableActions({items, overflow, children, className, ...props}: TableActionsProps) {
  const layout = {...props, ...compoundPart('tableActions', 'root'), className: cx('xui-table-actions', className)};
  if (items && new Set(items.map(item => item.id)).size !== items.length)
    throw new TypeError('TableActions requires distinct action IDs');
  if (overflow && items)
    return <OverflowActions {...layout} items={items} overflow={overflow}>{children}</OverflowActions>;
  return <div {...layout}>{children}{items?.map(item => <ActionButton key={item.id} action={item}/>)}</div>;
}

function OverflowActions({items, overflow, children, ...props}: LayoutProps & {items: readonly TableAction[]; overflow: TableActionOverflow}) {
  const [capacity, setCapacity] = React.useState(Infinity);
  const lastCapacity = React.useRef(Infinity);
  const [open, setOpen] = React.useState(false);
  // Freeze the representation through menu dismissal and focus restoration.
  const [menuLayout, setMenuLayout] = React.useState<number | null>(null);
  const auto = items.filter(item => item.placement === 'auto');
  const folded = new Set(auto.slice(menuLayout ?? capacity).map(item => item.id));
  const inMenu = (item: TableAction) => item.placement === 'menu' || folded.has(item.id);
  const inline = items.filter(item => !inMenu(item)), menu = items.filter(inMenu);
  const buttons = React.useRef(new Map<string, HTMLButtonElement>());
  const more = React.useRef<HTMLButtonElement>(null), popup = React.useRef<HTMLDivElement>(null);
  const measure = React.useRef<HTMLSpanElement>(null), ruler = React.useRef<HTMLSpanElement>(null);
  const activeAction = React.useRef<string | null>(null);
  const pendingFocus = React.useRef<string | null>(null);
  const resolveButton = (id: string) => buttons.current.get(id) ?? more.current;

  React.useLayoutEffect(() => {
    const available = measure.current, threshold = ruler.current;
    if (!available || !threshold) return;
    const group = available.parentElement!;
    const fit = overflow.strategy === 'fit';
    const probes = Array.from(threshold.children) as HTMLElement[];
    const fixedChildren = Array.from(group.children).filter(node =>
      node !== available && !node.hasAttribute('data-xui-actions-part'));
    const outerWidth = (node: Element) => {
      const css = getComputedStyle(node);
      return node.getBoundingClientRect().width + (parseFloat(css.marginInlineStart) || 0) + (parseFloat(css.marginInlineEnd) || 0);
    };
    const fitCount = () => {
      const style = getComputedStyle(group), gap = parseFloat(style.columnGap) || 0;
      const space = group.clientWidth - parseFloat(style.paddingInlineStart) - parseFloat(style.paddingInlineEnd);
      let used = fixedChildren.filter(node => node.getClientRects().length).reduce((total, node) => total + outerWidth(node) + gap, 0);
      const candidates: number[] = [];
      items.forEach((item, index) => {
        if (item.placement === 'auto') candidates.push(outerWidth(probes[index]) + gap);
        else if (item.placement !== 'menu') used += outerWidth(probes[index]) + gap;
      });
      if (!items.some(item => item.placement === 'menu') && used + candidates.reduce((a,b) => a+b, 0) - gap <= space)
        return candidates.length;
      used += outerWidth(probes[items.length]);
      let count = 0;
      for (const width of candidates) {
        if (used + width > space) break;
        used += width;
        count++;
      }
      return count;
    };
    const sync = () => {
      const next = fit ? fitCount() : available.getBoundingClientRect().width < threshold.getBoundingClientRect().width ? 0 : Infinity;
      if (next === lastCapacity.current) return;
      lastCapacity.current = next;
      const active = available.ownerDocument.activeElement;
      for (const [id, button] of buttons.current) {
        if (button === active) activeAction.current = id;
      }
      if (active && (active === more.current || active === buttons.current.get(activeAction.current ?? '')))
        pendingFocus.current = activeAction.current ?? '';
      setCapacity(next);
    };
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(available);
    observer.observe(threshold);
    if (fit) {
      observer.observe(group);
      for (const node of [...probes, ...fixedChildren]) observer.observe(node);
    }
    return () => observer.disconnect();
  }, [items, overflow, children]);

  React.useLayoutEffect(() => {
    const doc = measure.current?.ownerDocument, id = pendingFocus.current;
    pendingFocus.current = null;
    if (id !== null && doc?.activeElement === doc?.body)
      (resolveButton(id) ?? buttons.current.values().next().value)?.focus();
    if (!menu.length && open) { setOpen(false); setMenuLayout(null); }
  });

  const finalFocus = () => {
    const doc = measure.current?.ownerDocument, active = doc?.activeElement;
    if (active && active !== doc?.body && active !== more.current && !popup.current?.contains(active)) return false;
    return more.current ?? buttons.current.get(activeAction.current ?? '') ?? buttons.current.values().next().value ?? false;
  };

  return <div {...props} data-action-overflow="">
    <span ref={measure} className="xui-table-actions-measure" aria-hidden="true">
      {overflow.strategy === 'fit' ? <span ref={ruler} inert className="xui-actions-fit-ruler">
        {items.map(item => <Button key={item.id} {...compoundPart('tableActions','inlineAction')} variant="text" size="xs" tone={item.tone} disabled={item.disabled} tabIndex={-1}><ActionLabel action={item}/></Button>)}
        <Button {...compoundPart('tableActions','overflowTrigger')} {...compoundPart('menu','trigger')} variant="text" size="xs" tabIndex={-1}>{overflow.label}</Button>
      </span> : <span ref={ruler} style={{inlineSize: overflow.collapseBelow ?? 'var(--layout-field-min)'}}/>}
    </span>
    {children}
    {inline.map(item => <ActionButton key={item.id} action={item} returnFocus={()=>resolveButton(item.id)}
      ref={node => {if (node) buttons.current.set(item.id, node); else buttons.current.delete(item.id);}}/>)}
    <Menu.Root open={open && menu.length > 0} onOpenChange={next => {
      if (next) setMenuLayout(capacity);
      setOpen(next);
    }} onOpenChangeComplete={next => {
      if (!next) {
        // The popup may already be detached, while the peer's focus return is
        // queued. Carry its action through the render that removes the trigger.
        const doc = measure.current?.ownerDocument, active = doc?.activeElement;
        if (active && (active === doc?.body || active === more.current || popup.current?.contains(active)))
          pendingFocus.current = activeAction.current ?? '';
        setMenuLayout(null);
      }
    }}>
      {menu.length > 0 && <Menu.Trigger {...compoundPart('tableActions', 'overflowTrigger')} ref={more} render={<Button variant="text" size="xs"/>}
        aria-label={overflow.ariaLabel}>{overflow.label}</Menu.Trigger>}
      <Menu.Content ref={popup} finalFocus={finalFocus} positionerProps={{align:'end'}}>
        {menu.map(item => <ActionMenuItem key={item.id} action={item} onFocus={()=>{activeAction.current=item.id;}} returnFocus={()=>resolveButton(item.id)}/>)}
      </Menu.Content>
    </Menu.Root>
  </div>;
}
