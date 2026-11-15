import type * as React from 'react';
import { spaceValue, type Space } from './foundation.js';
import { cx, hasContent } from './shared.js';

export type MetadataListProps = React.ComponentProps<'dl'> & {
  orientation?: 'horizontal' | 'vertical';
  /** Preferred label track (CSS length or percentage). A narrow list stacks each pair. */
  labelWidth?: string;
  gap?: Space;
};

function MetadataRoot({ orientation = 'horizontal', labelWidth, gap, className, style, ...props }: MetadataListProps) {
  return <dl {...props} className={cx('xui-metadata-list', className)}
    data-xui-component="metadataList" data-xui-part="root" data-orientation={orientation}
    style={{
      gridTemplateColumns: labelWidth ? `minmax(0,min(${labelWidth},50%)) minmax(0,1fr)` : undefined,
      rowGap: gap && spaceValue(gap),
      ...style,
    }}/>;
}

export type MetadataEntryProps = React.ComponentProps<'div'> & { label: React.ReactNode };

function MetadataEntry({ label, children, className, ...props }: MetadataEntryProps) {
  return <div {...props} className={cx('xui-metadata-entry', className)} data-xui-component="metadataList" data-xui-part="entry">
    <dt data-xui-component="metadataList" data-xui-part="label">{label}</dt>
    <dd data-xui-component="metadataList" data-xui-part="value">{children}</dd>
  </div>;
}

/** A native description list. Each entry keeps its label and rich value together in reading order. */
export const MetadataList = /* @__PURE__ */ Object.assign(MetadataRoot, { Entry: MetadataEntry });

export type ItemProps = Omit<React.ComponentProps<'div'>, 'title' | 'children'> & {
  title: React.ReactNode;
  leading?: React.ReactNode;
  description?: React.ReactNode;
  metadata?: React.ReactNode;
  actions?: React.ReactNode;
  /** Presentation of the host's selected record. The interactive owner supplies ARIA semantics. */
  selected?: boolean;
  gap?: Space;
  align?: 'start' | 'center' | 'end';
  wrap?: boolean;
};

/** Composes a record inside a cell or list item. Links and buttons supply their own semantics. */
export function Item({ title, leading, description, metadata, actions, selected = false, gap, align, wrap = true, style, className, ...props }: ItemProps) {
  const part = (name: string) => ({
    'data-xui-component': 'item', 'data-xui-part': name, 'data-selected': selected || undefined,
  });
  return <div {...props} className={cx('xui-item', className)} {...part('root')}
    style={{ gap: gap && spaceValue(gap), alignItems: align, flexWrap: wrap ? undefined : 'nowrap', ...style }}>
    <div className="xui-item-content" {...part('content')}>
      {hasContent(leading) && <div {...part('leading')}>{leading}</div>}
      <div className="xui-item-body" {...part('body')}>
        <div {...part('title')}>{title}</div>
        {hasContent(description) && <div className="xui-help" {...part('description')}>{description}</div>}
      </div>
    </div>
    {hasContent(metadata) && <div {...part('metadata')}>{metadata}</div>}
    {hasContent(actions) && <div className="xui-item-actions" {...part('actions')}>{actions}</div>}
  </div>;
}
