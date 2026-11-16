import {selectionState,setSelection} from './selection.js';
/** Shared controlled choice facts. Keys are opaque strings, never entity numbers. */
export interface ChoiceGroupOption { key:string; label:string; disabled?:boolean; readOnly?:boolean }
export interface ChoiceGroupCommon { options:readonly ChoiceGroupOption[]; legend:string; name?:string; help?:string; error?:string; disabled?:boolean; readOnly?:boolean; required?:boolean }
export interface CheckboxGroupOptions extends ChoiceGroupCommon { value:readonly string[]; onValueChange:(value:string[])=>void; selectAll?:string }
export interface RadioGroupOptions extends ChoiceGroupCommon { value:string|null; onValueChange:(value:string)=>void }
export function validateChoiceOptions(options:readonly ChoiceGroupOption[]):void {const keys=new Set<string>();for(const option of options){if(typeof option.key!=='string'||typeof option.label!=='string'||keys.has(option.key))throw new TypeError('Choice options require unique string keys and string labels');keys.add(option.key);}}
export function choiceGroupState(options:readonly ChoiceGroupOption[],value:readonly string[]) {validateChoiceOptions(options);const selected=new Set(value),keys=new Set(options.map(option=>option.key)),editable=options.filter(option=>!option.disabled&&!option.readOnly).map(option=>option.key),state=selectionState(editable,value);return {editable,all:state.all,mixed:state.mixed,unknown:[...selected].filter(key=>!keys.has(key)),hasSelection:options.some(option=>selected.has(option.key))};}
export function toggleChoice(value:readonly string[],key:string,checked:boolean):string[]{return setSelection(value,[key],checked);}
export function selectAllChoices(options:readonly ChoiceGroupOption[],value:readonly string[],checked:boolean):string[]{const {editable}=choiceGroupState(options,value);return setSelection(value,editable,checked);}
