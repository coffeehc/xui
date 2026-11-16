import * as React from 'react';
import type {FieldProps,FieldsetProps} from './forms.js';
import {isFirstInvalid} from './controlled-form.js';

/** 组合字段只开放呈现参数，身份、值、禁用与校验仍由组件和宿主管理。 */
export type CompoundFieldPresentation=Omit<FieldProps,'children'|'label'|'controlId'|'required'|'ref'>;
export type CompoundFieldsetPresentation=Omit<FieldsetProps,'children'|'legend'|'disabled'|'name'|'ref'|'form'|'onChange'>;

/** 无名代理补足原生只读控件和聚合值的约束；不持有或提交字段值。 */
export function useCompoundValidity(message:string,disabled:boolean|undefined,form:string|undefined,focus:()=>void){
 const proxy=React.useRef<HTMLInputElement>(null),[attempted,setAttempted]=React.useState(false);
 React.useLayoutEffect(()=>{proxy.current?.setCustomValidity(message);},[message]);
 React.useLayoutEffect(()=>{
  const node=proxy.current;if(!node)return;
  // 浏览器会跳过已取消的代理错误并聚焦后续原生错误；首个聚合错误已回焦时取消这次后续默认动作。
  const invalid=(event:Event)=>{const control=event.target as HTMLInputElement;if(control!==node&&node.form&&control.form===node.form&&node.willValidate&&!node.validity.valid&&isFirstInvalid(node))event.preventDefault();};
  node.ownerDocument.addEventListener('invalid',invalid,true);
  return()=>node.ownerDocument.removeEventListener('invalid',invalid,true);
 },[]);
 const control=<input ref={proxy} className="xui-selector-value" aria-hidden="true" tabIndex={-1} form={form} disabled={disabled} required value={message?'':'ok'} onChange={()=>{}}
  onInvalid={event=>{event.preventDefault();setAttempted(true);if(isFirstInvalid(event.currentTarget))focus();}}/>;
 return {control,error:attempted&&message?message:undefined};
}
