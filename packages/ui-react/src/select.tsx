import {ControlSizeProvider,useControlSize,type ControlSize} from './foundation.js';
import * as React from 'react';
import {useSelection,type WithController,type SelectionController} from './interaction-hooks.js';
import {Select as Base} from '@base-ui/react/select';
import {assertControllerProps} from './controller.js';
import {SelectTrigger,SelectItem,SelectList,SelectGroupLabel,SelectContent,SelectPopup,SelectValue,SelectIcon,SelectItemText,SelectItemIndicator,SelectGroup,SelectSeparator,SelectArrow,SelectScrollUpArrow,SelectScrollDownArrow} from './select-parts.js';
export const Select={...Base,Root,Trigger:SelectTrigger,Item:SelectItem,List:SelectList,GroupLabel:SelectGroupLabel,Content:SelectContent,Popup:SelectPopup,Value:SelectValue,Icon:SelectIcon,ItemText:SelectItemText,ItemIndicator:SelectItemIndicator,Group:SelectGroup,Separator:SelectSeparator,Arrow:SelectArrow,ScrollUpArrow:SelectScrollUpArrow,ScrollDownArrow:SelectScrollDownArrow};

type Selected<V,M extends boolean|undefined>=(M extends true?V[]:V)|(M extends true?never:null);
export type SelectRootProps<V,M extends boolean|undefined=false>=WithController<React.ComponentProps<typeof Base.Root<V,M>>,'value'|'defaultValue'|'onValueChange'|'open'|'defaultOpen'|'onOpenChange',SelectionController<Selected<V,M>>>&{controlSize?:ControlSize};
function Root<V,M extends boolean|undefined=false>({controller,value,defaultValue,onValueChange,open,defaultOpen,onOpenChange,controlSize,...props}:SelectRootProps<V,M>){
 assertControllerProps(controller,{defaultValue},['defaultValue']);
 const state=useSelection<Selected<V,M>,Base.Root.ChangeEventDetails>({controller,value:value as Selected<V,M>|undefined,defaultValue:(defaultValue??(props.multiple?[]:null)) as Selected<V,M>,onValueChange,onOpenChange,open,defaultOpen});
 const size=useControlSize(controlSize);
 return <ControlSizeProvider size={size}><Base.Root<V,M> {...props} value={state.state.value} open={state.state.open} onValueChange={state.onValueChange} onOpenChange={state.onOpenChange}/></ControlSizeProvider>;
}

export type {SelectContentProps} from './select-parts.js';
