import * as React from 'react';
import { cx } from './shared.js';
import {compoundPart} from './foundation.js';

export interface TreeListNode {
  id: string;
  label: string;
  children?: readonly TreeListNode[];
}
export interface TreeListProps extends Omit<React.ComponentProps<'div'>, 'children' | 'onSelect'> {
  label: string;
  items: readonly TreeListNode[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  expandedIds: readonly string[];
  onExpandedChange: (ids: string[]) => void;
}

function indexTree(items: readonly TreeListNode[], expanded: Set<string>) {
  const parents = new Map<string, string | null>();
  const visible: TreeListNode[] = [];
  function visit(nodes: readonly TreeListNode[], parent: string | null, shown: boolean) {
    for (const node of nodes) {
      if (!node.id.trim() || !node.label.trim() || parents.has(node.id)) {
        throw new TypeError('TreeList requires distinct nonempty IDs and nonempty labels');
      }
      parents.set(node.id, parent);
      if (shown) visible.push(node);
      if (node.children) visit(node.children, node.id, shown && expanded.has(node.id));
    }
  }
  visit(items, null, true);
  return { parents, visible };
}

export function TreeList({ label, items, selectedId, onSelect, expandedIds, onExpandedChange,
  className, ref, onKeyDown, onBlur, ...props }: TreeListProps) {
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!, []);
  const prefix = React.useId();
  const rowId = (id: string) => prefix + '-item-' + encodeURIComponent(id);
  const [cursor, setCursor] = React.useState<string | null>(null);
  const search = React.useRef({ text: '', at: 0 });
  const expanded = new Set(expandedIds);
  const { parents, visible } = indexTree(items, expanded);
  const visibleIds = new Set(visible.map(node => node.id));
  function nearestVisible(id: string | null) {
    while (id !== null && !visibleIds.has(id)) id = parents.get(id) ?? null;
    return id;
  }
  const active = nearestVisible(cursor) ?? nearestVisible(selectedId) ?? visible[0]?.id ?? null;
  React.useLayoutEffect(() => {
    if (cursor !== null && cursor !== active) setCursor(active);
    const element = root.current;
    if (element && active !== null && element.ownerDocument.activeElement === element) {
      element.ownerDocument.getElementById(prefix + '-item-' + encodeURIComponent(active))?.firstElementChild?.scrollIntoView({block:'nearest', inline:'nearest'});
    }
  }, [cursor, active, prefix]);

  function toggle(id: string) {
    const next = new Set(expanded);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onExpandedChange([...next]);
  }
  function handleKey(event: React.KeyboardEvent<HTMLDivElement>) {
    onKeyDown?.(event);
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.nativeEvent.isComposing || active === null) return;
    const index = visible.findIndex(node => node.id === active);
    const node = visible[index];
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
    switch (event.key) {
      case 'ArrowDown': setCursor(visible[Math.min(index + 1, visible.length - 1)].id); break;
      case 'ArrowUp': setCursor(visible[Math.max(index - 1, 0)].id); break;
      case 'Home': setCursor(visible[0].id); break;
      case 'End': setCursor(visible[visible.length - 1].id); break;
      case rtl ? 'ArrowLeft' : 'ArrowRight':
        if (node.children?.length) {
          if (expanded.has(active)) setCursor(node.children[0].id);
          else toggle(active);
        }
        break;
      case rtl ? 'ArrowRight' : 'ArrowLeft':
        if (node.children?.length && expanded.has(active)) toggle(active);
        else setCursor(parents.get(active) ?? active);
        break;
      case 'Enter':
      case ' ': onSelect(active); break;
      default: {
        if (event.key.length !== 1) return;
        const now = Date.now();
        const key = event.key.toLocaleLowerCase();
        const previous = now - search.current.at < 600 ? search.current.text : '';
        const query = previous === key ? key : previous + key;
        search.current = { text:query, at:now };
        const start = query.length === 1 ? index + 1 : index;
        const ordered = [...visible.slice(start), ...visible.slice(0, start)];
        const match = ordered.find(item => item.label.toLocaleLowerCase().startsWith(query));
        if (match) setCursor(match.id);
      }
    }
    event.preventDefault();
  }
  function renderNodes(nodes: readonly TreeListNode[]): React.ReactNode {
    return nodes.map(node => {
      const branch = Boolean(node.children?.length);
      const open = branch && expanded.has(node.id);
      const id = rowId(node.id);
      const labelId = prefix + '-label-' + encodeURIComponent(node.id);
      const part=(name:'item'|'row'|'toggle'|'label')=>({...compoundPart('treeList',name),'data-selected':selectedId===node.id||undefined,'data-expanded':branch?open:undefined});
      return <div {...part('item')} key={node.id} id={id} role="treeitem" aria-labelledby={labelId}
        aria-expanded={branch ? open : undefined} aria-selected={selectedId === node.id}>
        <div {...part('row')} className="xui-tree-row" data-active={active === node.id} onClick={event => {
          root.current?.focus({preventScroll:true});
          setCursor(node.id);
          if (branch && (event.target as Element).closest('[data-tree-toggle]')) toggle(node.id);
          else onSelect(node.id);
        }}>
          <span {...part('toggle')} className="xui-tree-toggle" data-tree-toggle="" aria-hidden="true"/>
          <span {...part('label')} id={labelId}>{node.label}</span>
        </div>
        {open && <div {...compoundPart('treeList','group')} role="group">{renderNodes(node.children!)}</div>}
      </div>;
    });
  }
  return <div {...props} {...compoundPart('treeList','root')} ref={root} className={cx('xui-tree-list',className)} role="tree" tabIndex={0}
    aria-label={label} aria-activedescendant={active === null ? undefined : rowId(active)}
    onKeyDown={handleKey} onBlur={event => { search.current.text = ''; onBlur?.(event); }}>
    {renderNodes(items)}
  </div>;
}
