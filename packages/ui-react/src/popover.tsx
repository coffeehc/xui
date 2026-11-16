import {compoundPart,ControlSizeProvider,useControlSize,usePortalTheme,type ControlSize} from './foundation.js';
import {useOverlay,type WithController,type OverlayController} from './interaction-hooks.js';
import * as React from 'react';
import {Popover as Base} from '@base-ui/react/popover';
import {branded} from './shared.js';
/** 一个公共浮层：内容、定位和 Portal 参数保持各自职责，尺寸仅影响呈现。 */
export type PopoverContentProps=React.ComponentProps<typeof Base.Popup>&{
 positionerProps?:React.ComponentProps<typeof Base.Positioner>;
 /** 显式容器默认保持挂载，避免嵌套模态层移除节点与回焦竞争。 */
 portalProps?:Omit<React.ComponentProps<typeof Base.Portal>,'children'>;
};
function Popup({className,...props}:React.ComponentProps<typeof Base.Popup>){const theme=usePortalTheme();return <Base.Popup {...theme} {...props} {...compoundPart('popover','popup')} style={{...theme.style,...props.style}} className={branded('xui-layer xui-floating xui-popover-popup',className)}/>;}
export const Popover={
 ...Base,Root,Popup,
 Trigger:function Trigger<Payload>(props:React.ComponentProps<typeof Base.Trigger<Payload>>){const size=useControlSize();return <Base.Trigger<Payload> {...props} {...compoundPart('popover','trigger')} data-control-size={size}/>;},
 Title:function Title({className,...props}:React.ComponentProps<typeof Base.Title>){const size=useControlSize();return <Base.Title {...props} {...compoundPart('popover','title')} data-control-size={size} className={branded('xui-dialog-title',className)}/>;},
 Description:function Description({className,...props}:React.ComponentProps<typeof Base.Description>){const size=useControlSize();return <Base.Description {...props} {...compoundPart('popover','description')} data-control-size={size} className={branded('xui-dialog-description',className)}/>;},
 Arrow:function Arrow(props:React.ComponentProps<typeof Base.Arrow>){const size=useControlSize();return <Base.Arrow {...props} {...compoundPart('popover','arrow')} data-control-size={size}/>;},
 Content:function Content({positionerProps,portalProps,...props}:PopoverContentProps){
  const {keepMounted=portalProps?.container!=null,...portalOptions}=portalProps??{};
  return <Base.Portal {...portalOptions} keepMounted={keepMounted}><Base.Positioner side="bottom" align="center" {...positionerProps} className={branded('xui-positioner',positionerProps?.className)}><Popup {...props}/></Base.Positioner></Base.Portal>;
 },
};
/** 开关继续归现有 Controller 或 peer，controlSize 为局部子树默认值。 */
export type PopoverRootProps<Payload=unknown>=WithController<React.ComponentProps<typeof Base.Root<Payload>>,'open'|'defaultOpen'|'onOpenChange',OverlayController>&{controlSize?:ControlSize};
function Root<Payload>({controlSize,controller,open,defaultOpen,onOpenChange,...rest}:PopoverRootProps<Payload>){
 const state=useOverlay({controller,open,defaultOpen,onOpenChange}),size=useControlSize(controlSize);
 return <ControlSizeProvider size={size}><Base.Root<Payload> {...rest} open={state.open} onOpenChange={state.onOpenChange}/></ControlSizeProvider>;
}
