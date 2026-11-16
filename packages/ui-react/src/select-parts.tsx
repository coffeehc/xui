import * as React from 'react';
import {Select as Base} from '@base-ui/react/select';
import {branded} from './shared.js';
import {useControlSize,usePortalTheme,type ControlSize} from './foundation.js';
function usePart(part:'control'|'value'|'icon'|'popup'|'list'|'item'|'itemText'|'itemIndicator'|'group'|'groupLabel'|'separator'|'arrow'|'scrollUpArrow'|'scrollDownArrow',controlSize?:ControlSize){return {'data-xui-component':'select','data-xui-part':part,'data-control-size':useControlSize(controlSize)};}
export function SelectTrigger({className,controlSize,...props}:React.ComponentProps<typeof Base.Trigger>&{controlSize?:ControlSize}){return <Base.Trigger {...props} {...usePart('control',controlSize)} className={branded('xui-select',className)}/>;}
export function SelectItem({className,...props}:React.ComponentProps<typeof Base.Item>){return <Base.Item {...props} {...usePart('item')} className={branded('xui-menu-item',className)}/>;}
export function SelectList({className,...props}:React.ComponentProps<typeof Base.List>){return <Base.List {...props} {...usePart('list')} className={branded('xui-option-list',className)}/>;}
export function SelectGroupLabel({className,...props}:React.ComponentProps<typeof Base.GroupLabel>){return <Base.GroupLabel {...props} {...usePart('groupLabel')} className={branded('xui-help',className)}/>;}
function usePopup({className,...props}:React.ComponentProps<typeof Base.Popup>){const theme=usePortalTheme();return <Base.Popup {...theme} {...props} data-xui-component="select" data-xui-part="popup" style={{...theme.style,...props.style}} className={branded('xui-layer xui-floating xui-select-popup',className)}/>;}
/** 内容拥有单个定位器和 Portal，挂载和回焦继续由 peer 管理。 */
export type SelectContentProps=React.ComponentProps<typeof Base.Popup>&{positionerProps?:React.ComponentProps<typeof Base.Positioner>;portalProps?:Omit<React.ComponentProps<typeof Base.Portal>,'children'>};
export function SelectPopup(props:React.ComponentProps<typeof Base.Popup>){return usePopup(props);}
export function SelectContent({positionerProps,portalProps,...props}:SelectContentProps){const popup=usePopup(props);return <Base.Portal {...portalProps}><Base.Positioner side="bottom" align="start" alignItemWithTrigger={false} {...positionerProps} className={branded('xui-positioner',positionerProps?.className)}>{popup}</Base.Positioner></Base.Portal>;}
export function SelectValue(props:React.ComponentProps<typeof Base.Value>){return <Base.Value {...props} {...usePart('value')}/>;}
export function SelectIcon(props:React.ComponentProps<typeof Base.Icon>){return <Base.Icon {...props} {...usePart('icon')}/>;}
export function SelectItemText(props:React.ComponentProps<typeof Base.ItemText>){return <Base.ItemText {...props} {...usePart('itemText')}/>;}
export function SelectItemIndicator(props:React.ComponentProps<typeof Base.ItemIndicator>){return <Base.ItemIndicator {...props} {...usePart('itemIndicator')}/>;}
export function SelectGroup(props:React.ComponentProps<typeof Base.Group>){return <Base.Group {...props} {...usePart('group')}/>;}
export function SelectSeparator(props:React.ComponentProps<typeof Base.Separator>){return <Base.Separator {...props} {...usePart('separator')}/>;}
export function SelectArrow(props:React.ComponentProps<typeof Base.Arrow>){return <Base.Arrow {...props} {...usePart('arrow')}/>;}
export function SelectScrollUpArrow(props:React.ComponentProps<typeof Base.ScrollUpArrow>){return <Base.ScrollUpArrow {...props} {...usePart('scrollUpArrow')}/>;}
export function SelectScrollDownArrow(props:React.ComponentProps<typeof Base.ScrollDownArrow>){return <Base.ScrollDownArrow {...props} {...usePart('scrollDownArrow')}/>;}
