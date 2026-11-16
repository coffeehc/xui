import * as React from 'react';
import {cx} from './shared.js';
import {compoundPart,ControlSizeProvider,useControlSize,type ControlSize} from './foundation.js';
/** gutter 为外部焦点留空，inset 在支持 @scope 的引擎中向内绘制。 */
export type ScrollAreaFocusMode='gutter'|'inset';
export type ScrollAreaViewportProps=React.ComponentProps<'div'>&{focusMode?:ScrollAreaFocusMode;controlSize?:ControlSize};
export const ScrollArea={
 Root:function Root({className,controlSize,children,...props}:React.ComponentProps<'div'>&{controlSize?:ControlSize}){const size=useControlSize(controlSize);return <ControlSizeProvider size={size}><div {...props} {...compoundPart('scrollArea','root')} data-control-size={size} className={cx('xui-scroll-area',className)}>{children}</div></ControlSizeProvider>;},
 Viewport:function Viewport({className,tabIndex=0,focusMode='gutter',controlSize,children,...props}:ScrollAreaViewportProps){const size=useControlSize(controlSize);return <ControlSizeProvider size={size}><div role="region" {...props} {...compoundPart('scrollArea','viewport')} data-control-size={size} tabIndex={tabIndex} data-focus-mode={focusMode} className={cx('xui-scroll-viewport',className)}>{children}</div></ControlSizeProvider>;},
 Content:function Content({className,...props}:React.ComponentProps<'div'>){const size=useControlSize();return <div {...props} {...compoundPart('scrollArea','content')} data-control-size={size} className={cx('xui-scroll-content',className)}/>;},
};
