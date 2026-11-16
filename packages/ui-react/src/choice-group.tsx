import * as React from 'react';
import {choiceGroupState,selectAllChoices,toggleChoice,type ChoiceGroupOption} from '@coffeehc/xui-runtime/choice-group';
import {Checkbox,Radio,Fieldset,type FieldsetProps} from './forms.js';
import {compoundPart,ControlSizeProvider,useControlSize,type ControlSize} from './foundation.js';
import {isFirstInvalid} from './controlled-form.js';
import {hasContent} from './shared.js';
export type {ChoiceGroupOption};
/** options 保留纯数据身份，渲染回调只提供非交互的标签与说明。 */
type Common=Omit<FieldsetProps,'children'|'onChange'> & {
 options:readonly ChoiceGroupOption[];name?:string;readOnly?:boolean;required?:boolean;
 controlSize?:ControlSize;orientation?:'horizontal'|'vertical';
 renderLabel?:(option:ChoiceGroupOption)=>React.ReactNode;
 renderDescription?:(option:ChoiceGroupOption)=>React.ReactNode;
 /** 空文案回落到默认值；必填只接受可提交的已知选项，包含只读选项。 */
 requiredMessage?:string;
 unknownSelection?:(keys:readonly string[])=>React.ReactNode;
};
export type CheckboxGroupProps=Common & {value:readonly string[];onValueChange:(value:string[])=>void;selectAll?:string};
export type RadioGroupProps=Common & {value:string|null;onValueChange:(value:string)=>void};
function useGroupFocus(root:React.RefObject<HTMLFieldSetElement|null>){const focused=React.useRef<HTMLInputElement|null>(null);React.useLayoutEffect(()=>{if(focused.current&&!focused.current.isConnected){const doc=root.current?.ownerDocument;if(doc?.activeElement===doc?.body)root.current?.querySelector<HTMLInputElement>('input[data-option]:not(:disabled)')?.focus();focused.current=null;}});return (event:React.FocusEvent<HTMLFieldSetElement>)=>{if(event.target.tagName==='INPUT')focused.current=event.target as unknown as HTMLInputElement;};}
function useControlledReset(root:React.RefObject<HTMLFieldSetElement|null>,value:readonly string[],options:readonly ChoiceGroupOption[]){
 const current=React.useRef({value,options});current.current={value,options};
 const sync=()=>root.current?.querySelectorAll<HTMLInputElement>('input[data-option],input[data-select-all]').forEach(input=>{const {value,options}=current.current;if(input.hasAttribute('data-select-all')){const state=choiceGroupState(options,value);input.checked=state.all;input.defaultChecked=state.all;input.indeterminate=state.mixed;}else {input.checked=value.includes(input.value);input.defaultChecked=input.checked;}});
 // 同步默认值来自宿主确认值，不另建 reset 初始值 owner。
 React.useLayoutEffect(sync);
 React.useEffect(()=>{const doc=root.current?.ownerDocument;let timer:ReturnType<typeof setTimeout>|undefined;const reset=(event:Event)=>{if(event.target!==root.current?.form)return;clearTimeout(timer);timer=setTimeout(sync,0);};doc?.addEventListener('reset',reset,true);return()=>{clearTimeout(timer);doc?.removeEventListener('reset',reset,true);};},[]);
}
type GroupProps=({kind:'checkbox'}&CheckboxGroupProps)|({kind:'radio'}&RadioGroupProps);
/** 选择规则仍归 runtime；这里共用呈现、原生校验和焦点接线。 */
function ChoiceGroupView(allProps:GroupProps){
 const {kind,options,name,readOnly,required,disabled,ref,controlSize,orientation='horizontal',renderLabel,renderDescription,requiredMessage,unknownSelection,...props}=allProps;
 const value=kind==='checkbox'?allProps.value:allProps.value===null?[]:[allProps.value];
 const root=React.useRef<HTMLFieldSetElement>(null),all=React.useRef<HTMLInputElement>(null),proxy=React.useRef<HTMLInputElement>(null),generated=React.useId();
 const [attempted,setAttempted]=React.useState(false),focus=useGroupFocus(root),state=choiceGroupState(options,value),size=useControlSize(controlSize);
 const locked=!!readOnly||kind==='radio'&&options.some(option=>value.includes(option.key)&&option.readOnly);
 const valid=!required||options.some(option=>!option.disabled&&value.includes(option.key)),message=requiredMessage||'Select at least one option.';
 const family=kind==='checkbox'?'checkboxGroup':'radioGroup';
 useControlledReset(root,value,options);React.useImperativeHandle(ref,()=>root.current!);
 React.useLayoutEffect(()=>{if(all.current)all.current.indeterminate=state.mixed;proxy.current?.setCustomValidity(valid?'':message);});
 const {value:_value,onValueChange:_onValueChange,selectAll:_selectAll,...fieldsetProps}=props as typeof props&{selectAll?:string};
 const select=(key:string,checked:boolean)=>{if(disabled||locked)return;if(allProps.kind==='checkbox')allProps.onValueChange(toggleChoice(value,key,checked));else allProps.onValueChange(key);};
 const part=(name:'root'|'options'|'unknown')=>({...compoundPart(family,name),'data-control-size':size});
 return <ControlSizeProvider size={size}><Fieldset {...fieldsetProps} {...part('root')} className={['xui-choice-group',props.className].filter(Boolean).join(' ')} ref={root} tabIndex={props.tabIndex??-1} disabled={disabled} layout={props.layout??(orientation==='vertical'?'stack':'inline')}
  data-orientation={orientation} aria-required={required||undefined} aria-readonly={locked||undefined} error={hasContent(props.error)?props.error:(attempted&&!valid?message:undefined)}
  onInvalidCapture={event=>{props.onInvalidCapture?.(event);setAttempted(true);}}
  onFocusCapture={event=>{props.onFocusCapture?.(event);focus(event);}}>
 {allProps.kind==='checkbox'&&allProps.selectAll!==undefined&&<Checkbox {...compoundPart('checkboxGroup','selectAll')} data-select-all="" ref={all} label={allProps.selectAll} checked={state.all} disabled={disabled||!state.editable.length} readOnly={locked} onChange={event=>{event.currentTarget.indeterminate=state.mixed;allProps.onValueChange(selectAllChoices(options,value,event.target.checked));}}/>}
 <div {...part('options')} className="xui-choice-group-options">{options.map(option=>{
  const Control=kind==='checkbox'?Checkbox:Radio;
  return <Control key={option.key} data-option="" name={name??(kind==='radio'?generated:undefined)} form={props.form} value={option.key} label={renderLabel?renderLabel(option):option.label} description={renderDescription?.(option)} checked={value.includes(option.key)}
   required={kind==='radio'&&required&&!locked} disabled={disabled||option.disabled} readOnly={locked||option.readOnly} onChange={event=>select(option.key,event.target.checked)}/>;
 })}</div>
 {state.unknown.length>0&&<div {...part('unknown')} className="xui-help">{unknownSelection?unknownSelection(state.unknown):`Unknown selection${kind==='checkbox'?'s':''}: ${state.unknown.join(', ')}`}</div>}
 {/* 原生 readonly 和空选项都可能跳过约束；无名代理只负责校验，不参与 FormData。 */}
 {required&&<input ref={proxy} className="xui-selector-value" aria-hidden="true" tabIndex={-1} form={props.form} required disabled={disabled} value={valid?'ok':''} onChange={()=>{}}
  onInvalid={event=>{event.preventDefault();if(isFirstInvalid(event.currentTarget))(root.current?.querySelector<HTMLInputElement>('input[data-option]:not(:disabled)')??root.current)?.focus();}}/>}
 </Fieldset></ControlSizeProvider>;
}
export function CheckboxGroup(props:CheckboxGroupProps){return <ChoiceGroupView {...props} kind="checkbox"/>;}
export function RadioGroup(props:RadioGroupProps){return <ChoiceGroupView {...props} kind="radio"/>;}
