import {useSelection,type WithController,type SelectionController} from './interaction-hooks.js';
import * as React from 'react';
import {compoundPart,ControlSizeProvider,useControlSize,usePortalTheme,type ControlSize} from './foundation.js';
import { Combobox as Base } from '@base-ui/react/combobox';
import {branded} from './shared.js';
import {assertControllerProps} from './controller.js';

import {KeyboardPhase,ControlledComboboxRoot} from './combobox-context.js';
function usePart(part:'input'|'trigger'|'clear'|'inputGroup'|'popup'|'list'|'item'|'itemIndicator'|'group'|'groupLabel'|'empty'|'chips'|'chip'|'chipRemove'|'arrow',size?:ControlSize){return {...compoundPart('combobox',part),'data-control-size':useControlSize(size)};}
const navigationKeys = new Set(['ArrowDown','ArrowUp','ArrowLeft','ArrowRight','Home','End']);

export const Combobox = {
 ...Base,
 Root: function Root<Value,Multiple extends boolean|undefined=false>({controller,onItemHighlighted,onOpenChange,onValueChange,onInputValueChange,value,defaultValue,open,defaultOpen,inputValue,defaultInputValue,controlSize,...props}:ComboboxRootProps<Value,Multiple>){
  assertControllerProps(controller,{defaultValue},['defaultValue']);
  const model=useSelection<Selected<Value,Multiple>,Base.Root.ChangeEventDetails>({controller,value:value as Selected<Value,Multiple>|undefined,defaultValue:(defaultValue??(props.multiple?[]:null)) as Selected<Value,Multiple>,open,defaultOpen,inputValue:inputValue===undefined?undefined:String(inputValue),defaultInputValue:defaultInputValue===undefined?undefined:String(defaultInputValue),onOpenChange,onValueChange,onInputValueChange});
  const active=model.state.keyboardActive,setActive=React.useCallback((value:React.SetStateAction<boolean>)=>model.controller.setKeyboardActive(typeof value==='function'?value(model.controller.getState().keyboardActive):value),[model.controller]),phase=React.useMemo(()=>({active,setActive}),[active,setActive]);
  React.useLayoutEffect(()=>{if(!props.inline&&!model.state.open||props.disabled)model.controller.setKeyboardActive(false);},[props.inline,model.state.open,props.disabled,model.controller]);
  const size=useControlSize(controlSize);
  return <ControlSizeProvider size={size}><ControlledComboboxRoot<Value,Multiple> phase={phase} {...props} value={model.state.value} inputValue={model.state.inputValue} open={model.state.open} onValueChange={model.onValueChange} onInputValueChange={model.onInputValueChange} onItemHighlighted={(value,details)=>{model.controller.recordHighlight(value??null,details.reason==='keyboard');onItemHighlighted?.(value,details);}} onOpenChange={model.onOpenChange}/></ControlSizeProvider>;
 },
 Input: function Input({className,onKeyDownCapture,onPointerMoveCapture,onPointerDownCapture,onBlurCapture,controlSize,...props}:React.ComponentProps<typeof Base.Input>&{controlSize?:ControlSize}){
  const size=useControlSize(controlSize);
  const phase=React.useContext(KeyboardPhase);
  return <Base.Input data-xui-component="input" data-xui-part="control" {...props} {...usePart('input',size)} className={branded('xui-input',className)} onKeyDownCapture={event=>{onKeyDownCapture?.(event);if(!event.defaultPrevented&&!event.ctrlKey&&!event.shiftKey&&!event.altKey&&!event.metaKey&&!event.nativeEvent.isComposing&&(event.key==='ArrowDown'||event.key==='ArrowUp'))phase?.setActive(true);}} onPointerMoveCapture={event=>{phase?.setActive(false);onPointerMoveCapture?.(event);}} onPointerDownCapture={event=>{phase?.setActive(false);onPointerDownCapture?.(event);}} onBlurCapture={event=>{phase?.setActive(false);onBlurCapture?.(event);}}/>;
 },
 Item: function Item({className,...props}:React.ComponentProps<typeof Base.Item>){const phase=React.useContext(KeyboardPhase);return <Base.Item {...props} {...usePart('item')} data-keyboard-active={phase?.active?'':undefined} className={branded('xui-menu-item xui-combobox-item',className)}/>;},
 List: function List({className,onKeyDownCapture,onPointerMoveCapture,onPointerDownCapture,onBlurCapture,...props}:React.ComponentProps<typeof Base.List>){
  const phase=React.useContext(KeyboardPhase);
  return <Base.List {...props} {...usePart('list')} className={branded('xui-option-list',className)} onKeyDownCapture={event=>{onKeyDownCapture?.(event);if(!event.defaultPrevented&&navigationKeys.has(event.key))phase?.setActive(true);}} onPointerMoveCapture={event=>{phase?.setActive(false);onPointerMoveCapture?.(event);}} onPointerDownCapture={event=>{phase?.setActive(false);onPointerDownCapture?.(event);}} onBlurCapture={event=>{phase?.setActive(false);onBlurCapture?.(event);}}/>;
 },
 Empty: function Empty({className,...props}:React.ComponentProps<typeof Base.Empty>){return <Base.Empty {...props} {...usePart('empty')} className={branded('xui-state',className)}/>;},
 InputGroup: function InputGroup({className,...props}:React.ComponentProps<typeof Base.InputGroup>){return <Base.InputGroup {...props} {...usePart('inputGroup')} className={branded('xui-toolbar',className)}/>;},
 Popup,
 Trigger:function Trigger(props:React.ComponentProps<typeof Base.Trigger>){return <Base.Trigger {...props} {...usePart('trigger')}/>;},
 Clear:function Clear(props:React.ComponentProps<typeof Base.Clear>){return <Base.Clear {...props} {...usePart('clear')}/>;},
 Group:function Group(props:React.ComponentProps<typeof Base.Group>){return <Base.Group {...props} {...usePart('group')}/>;},
 GroupLabel:function GroupLabel({className,...props}:React.ComponentProps<typeof Base.GroupLabel>){return <Base.GroupLabel {...props} {...usePart('groupLabel')} className={branded('xui-help',className)}/>;},
 ItemIndicator:function ItemIndicator(props:React.ComponentProps<typeof Base.ItemIndicator>){return <Base.ItemIndicator {...props} {...usePart('itemIndicator')}/>;},
 Chips:function Chips(props:React.ComponentProps<typeof Base.Chips>){return <Base.Chips {...props} {...usePart('chips')}/>;},
 Chip:function Chip(props:React.ComponentProps<typeof Base.Chip>){return <Base.Chip {...props} {...usePart('chip')}/>;},
 ChipRemove:function ChipRemove(props:React.ComponentProps<typeof Base.ChipRemove>){return <Base.ChipRemove {...props} {...usePart('chipRemove')}/>;},
 Arrow:function Arrow(props:React.ComponentProps<typeof Base.Arrow>){return <Base.Arrow {...props} {...usePart('arrow')}/>;},
 Content:function Content({positionerProps,portalProps,...props}:ComboboxContentProps){const {keepMounted=portalProps?.container!=null,...portalOptions}=portalProps??{};return <Base.Portal {...portalOptions} keepMounted={keepMounted}><Base.Positioner side="bottom" align="start" {...positionerProps} className={branded('xui-positioner',positionerProps?.className)}><Popup {...props}/></Base.Positioner></Base.Portal>;},
};

type Selected<V,M extends boolean|undefined>=(M extends true?V[]:V)|(M extends true?never:null);
export type ComboboxRootProps<V,M extends boolean|undefined=false>=WithController<React.ComponentProps<typeof Base.Root<V,M>>,'value'|'defaultValue'|'onValueChange'|'open'|'defaultOpen'|'onOpenChange'|'inputValue'|'defaultInputValue'|'onInputValueChange',SelectionController<Selected<V,M>>>&{controlSize?:ControlSize};

/** 组合内容只配置自身定位与 Portal，不增加选择状态 owner。 */
export type ComboboxContentProps=React.ComponentProps<typeof Base.Popup>&{positionerProps?:React.ComponentProps<typeof Base.Positioner>;portalProps?:Omit<React.ComponentProps<typeof Base.Portal>,'children'>};
function Popup({className,...props}:React.ComponentProps<typeof Base.Popup>){const theme=usePortalTheme();return <Base.Popup {...theme} {...props} {...usePart('popup')} style={{...theme.style,...props.style}} className={branded('xui-layer xui-floating xui-combobox-popup',className)}/>;}
