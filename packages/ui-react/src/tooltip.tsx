import {compoundPart,ControlSizeProvider,useControlSize,usePortalTheme,type ControlSize} from './foundation.js';
import {useOverlay,type WithController,type OverlayController} from './interaction-hooks.js';
import * as React from 'react';
import {Tooltip as Base} from '@base-ui/react/tooltip';
import {branded} from './shared.js';
const DescriptionId=React.createContext<string|undefined>(undefined);
function Popup({className,id,...props}:React.ComponentProps<typeof Base.Popup>){const descriptionId=React.useContext(DescriptionId),theme=usePortalTheme();return <Base.Popup role="tooltip" {...theme} {...props} {...compoundPart('tooltip','popup')} id={descriptionId??id} style={{...theme.style,...props.style}} className={branded('xui-layer xui-floating xui-tooltip-popup',className)}/>;}
export const Tooltip={
 ...Base,
 Root:function Root<Payload>({contentId,controlSize,controller,open,defaultOpen,onOpenChange,...props}:WithController<React.ComponentProps<typeof Base.Root<Payload>>,'open'|'defaultOpen'|'onOpenChange',OverlayController>&{contentId?:string;controlSize?:ControlSize}){
  const id=React.useId(),state=useOverlay({controller,open,defaultOpen,onOpenChange}),size=useControlSize(controlSize);
  return <ControlSizeProvider size={size}><DescriptionId.Provider value={contentId??id}><Base.Root<Payload> {...props} open={state.open} onOpenChange={state.onOpenChange}/></DescriptionId.Provider></ControlSizeProvider>;
 },
 Trigger:function Trigger<Payload>({'aria-describedby':described,...props}:React.ComponentProps<typeof Base.Trigger<Payload>>){const id=React.useContext(DescriptionId),size=useControlSize();return <Base.Trigger<Payload> {...props} {...compoundPart('tooltip','trigger')} data-control-size={size} aria-describedby={[described,id].filter(Boolean).join(' ')||undefined}/>;},
 Arrow:function Arrow(props:React.ComponentProps<typeof Base.Arrow>){const size=useControlSize();return <Base.Arrow {...props} {...compoundPart('tooltip','arrow')} data-control-size={size}/>;},
 Popup,
 Content:function Content({positionerProps,portalProps,...props}:React.ComponentProps<typeof Base.Popup>&{positionerProps?:React.ComponentProps<typeof Base.Positioner>;portalProps?:Omit<React.ComponentProps<typeof Base.Portal>,'children'>}){
  return <Base.Portal keepMounted {...portalProps}><Base.Positioner side="top" align="center" {...positionerProps} className={branded('xui-positioner',positionerProps?.className)}><Popup {...props}/></Base.Positioner></Base.Portal>;
 },
};
