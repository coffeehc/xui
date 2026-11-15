import * as React from 'react';
import {spaceValue, type Space} from './foundation.js';
import {cx, hasContent} from './shared.js';

export type ContentWorkspaceProps = React.ComponentProps<'div'> & {
  inspector?: React.ReactNode;
  layout?: 'responsive' | 'columns' | 'stack';
  proportion?: 'main-wide' | 'balanced';
  gap?: Space;
  /** Fill a bounded parent. Each pane's content owns its scrolling. */
  fill?: boolean;
};

/** Primary content precedes its optional inspector at every container width. */
export function ContentWorkspace({
  children, inspector, layout = 'responsive', proportion = 'main-wide',
  fill = false, gap, className, ...props
}: ContentWorkspaceProps) {
  const hasInspector = hasContent(inspector);
  return <div {...props} className={cx('xui-content-workspace', className)}
    data-xui-component="contentWorkspace" data-xui-part="root" data-fill={fill}>
    <div className="xui-content-panes" data-xui-component="contentWorkspace" data-xui-part="panes"
      data-layout={layout} data-proportion={proportion} data-inspector={hasInspector} style={gap ? {gap: spaceValue(gap)} : undefined}>
      <div className="xui-content-pane" data-xui-component="contentWorkspace" data-xui-part="main">{children}</div>
      {hasInspector && <div className="xui-content-pane" data-xui-component="contentWorkspace" data-xui-part="inspector">{inspector}</div>}
    </div>
  </div>;
}
