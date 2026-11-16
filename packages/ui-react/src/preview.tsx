import * as React from 'react';
import {PreviewCard} from '@base-ui/react/preview-card';
import {Button} from './button.js';
import {Popover,type PopoverContentProps} from './popover.js';
import {compoundPart,ControlSizeProvider,useControlSize,usePortalTheme,type ControlSize} from './foundation.js';
import {branded} from './shared.js';
function Popup({className,...props}:React.ComponentProps<typeof PreviewCard.Popup>){const theme=usePortalTheme();return <PreviewCard.Popup {...theme} {...props} {...compoundPart('hoverCard','popup')} style={{...theme.style,...props.style}} className={branded('xui-layer xui-floating xui-popover-popup',className)}/>;}
export const HoverCard={
 ...PreviewCard,Popup,
 Root:function Root<Payload>({controlSize,...props}:React.ComponentProps<typeof PreviewCard.Root<Payload>>&{controlSize?:ControlSize}){const size=useControlSize(controlSize);return <ControlSizeProvider size={size}><PreviewCard.Root<Payload> {...props}/></ControlSizeProvider>;},
 Trigger:function Trigger<Payload>({tabIndex=0,...props}:React.ComponentProps<typeof PreviewCard.Trigger<Payload>>){const size=useControlSize();return <PreviewCard.Trigger<Payload> {...props} {...compoundPart('hoverCard','trigger')} data-control-size={size} tabIndex={tabIndex}/>;},
 Arrow:function Arrow(props:React.ComponentProps<typeof PreviewCard.Arrow>){const size=useControlSize();return <PreviewCard.Arrow {...props} {...compoundPart('hoverCard','arrow')} data-control-size={size}/>;},
 Content:function Content({positionerProps,portalProps,...props}:React.ComponentProps<typeof PreviewCard.Popup>&{positionerProps?:React.ComponentProps<typeof PreviewCard.Positioner>;portalProps?:Omit<React.ComponentProps<typeof PreviewCard.Portal>,'children'>}){
  return <PreviewCard.Portal {...portalProps}><PreviewCard.Positioner {...positionerProps} className={branded('xui-positioner',positionerProps?.className)}><Popup {...props}/></PreviewCard.Positioner></PreviewCard.Portal>;
 },
};
/** 轻量说明沿用 Popover，支持交互内容；图标与文案不接管开关和焦点。 */
export interface InfoTipProps {
 label:string;children:React.ReactNode;controlSize?:ControlSize;openOnHover?:boolean;icon?:React.ReactNode;
 triggerProps?:Pick<React.ComponentProps<typeof Popover.Trigger>,'className'|'style'|'id'|'title'|'aria-describedby'>;
 contentProps?:Omit<PopoverContentProps,'children'>;
}
export function InfoTip({label,children,controlSize,openOnHover=true,icon='ⓘ',triggerProps,contentProps}:InfoTipProps){
 const size=useControlSize(controlSize);
 return <Popover.Root controlSize={size}><Popover.Trigger {...triggerProps} {...compoundPart('infoTip','trigger')} openOnHover={openOnHover} aria-label={label} render={<Button variant="text"/>}><span {...compoundPart('infoTip','icon')} data-control-size={size} aria-hidden="true">{icon}</span></Popover.Trigger>
  <Popover.Content aria-label={label} {...contentProps} {...compoundPart('infoTip','content')}>{children}</Popover.Content>
 </Popover.Root>;
}
