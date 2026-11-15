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
  /** Resolve when the next surface closes: the row may have changed width in the meantime. */
  onAction: (returnFocus: () => HTMLButtonElement | null) => void;
}
export interface TableActionOverflow {
  label: string;
  ariaLabel?: string;
  /** Auto actions move together below this row width. Accepts a CSS length (including rem or a token). */
  collapseBelow?: string;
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
    }}>{action.label}</Button>;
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
  const [compact, setCompact] = React.useState(false);
  const [open, setOpen] = React.useState(false);
  // Freeze the representation through menu dismissal and focus restoration.
  const [menuLayout, setMenuLayout] = React.useState<boolean | null>(null);
  const folded = menuLayout ?? compact;
  const inMenu = (item: TableAction) => item.placement === 'menu' || (folded && item.placement === 'auto');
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
    let previous: boolean | undefined;
    const sync = () => {
      const next = available.getBoundingClientRect().width < threshold.getBoundingClientRect().width;
      if (next === previous) return;
      previous = next;
      const active = available.ownerDocument.activeElement;
      for (const [id, button] of buttons.current) {
        if (button === active) activeAction.current = id;
      }
      if (active && (active === more.current || active === buttons.current.get(activeAction.current ?? '')))
        pendingFocus.current = activeAction.current ?? '';
      setCompact(next);
    };
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(available);
    observer.observe(threshold);
    return () => observer.disconnect();
  }, []);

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
      <span ref={ruler} style={{inlineSize: overflow.collapseBelow ?? 'var(--layout-field-min)'}}/>
    </span>
    {children}
    {inline.map(item => <ActionButton key={item.id} action={item} returnFocus={()=>resolveButton(item.id)}
      ref={node => {if (node) buttons.current.set(item.id, node); else buttons.current.delete(item.id);}}/>)}
    <Menu.Root open={open && menu.length > 0} onOpenChange={next => {
      if (next) setMenuLayout(compact);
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
        {menu.map(item => <Menu.Item key={item.id} disabled={item.disabled} tone={item.tone} aria-label={item.ariaLabel}
          onFocus={()=>{activeAction.current=item.id;}}
          onClick={()=>item.onAction(()=>resolveButton(item.id))}>{item.label}</Menu.Item>)}
      </Menu.Content>
    </Menu.Root>
  </div>;
}
