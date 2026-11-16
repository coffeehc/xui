import {useComponentPresentation,type ComponentPresentationProps} from './component-presentation.js';
import * as React from 'react';
import {Field,Textarea,type FieldProps} from './forms.js';
import {Button} from './button.js';
import {Toolbar} from './layout.js';
import {useControlledFormDefaults,isFirstInvalid} from './controlled-form.js';

/** 保留原始 JSON 草稿，解析失败阻止原生提交，显式应用才交出解析值。 */
export interface JsonEditorProps extends ComponentPresentationProps<'div'> {
  label:string;value:string;onValueChange:(value:string)=>void;onApply?:(parsed:unknown)=>void;name?:string;disabled?:boolean;readOnly?:boolean;required?:boolean;
  rows?:number;indent?:number;formatLabel?:string;applyLabel?:string;
  fieldProps?:Omit<FieldProps,'label'|'children'|'error'|'required'>;
}
export function JsonEditor({controlSize,rootProps,label,value,onValueChange,onApply,name,disabled,readOnly,required,rows=8,indent=2,formatLabel='格式化 JSON',applyLabel='应用 JSON',fieldProps}:JsonEditorProps) {
  const presentation=useComponentPresentation('jsonEditor',controlSize);
  if(!Number.isInteger(indent)||indent<0||indent>10||!Number.isInteger(rows)||rows<1)throw new RangeError('JsonEditor requires indent 0..10 and positive integer rows');
  const input=React.useRef<HTMLTextAreaElement>(null),root=React.useRef<HTMLDivElement>(null);useControlledFormDefaults(root);
  const result=React.useMemo(()=>{
    if(!value.trim())return {parsed:undefined,error:''};
    try {return {parsed:JSON.parse(value) as unknown,error:''};}
    catch(error) {return {parsed:undefined,error:error instanceof Error?error.message:'JSON 格式无效'};}
  },[value]);
  const error=result.error||(required&&(value.length>0||readOnly)&&!value.trim()?'请填写有效 JSON':'');
  React.useLayoutEffect(()=>{input.current?.setCustomValidity(error);},[error]);
  const valid=!!value.trim()&&!error;
  return presentation.wrap(<div ref={root} {...presentation.root(rootProps,"xui-json-editor")} data-disabled={disabled||undefined} data-readonly={readOnly||undefined}><Field {...fieldProps} {...presentation.part('field')} label={label} error={error} required={required}>
    <Textarea {...presentation.part('input')} ref={input} name={name} value={value} disabled={disabled} readOnly={readOnly} required={required} spellCheck={false} rows={rows} onChange={event=>{if(!readOnly&&!disabled)onValueChange(event.target.value);}}/>
  </Field>{readOnly&&<input className="xui-selector-value" aria-hidden="true" tabIndex={-1} required disabled={disabled} value={error?'':'ok'} onChange={()=>{}}
    onInvalid={event=>{event.preventDefault();if(isFirstInvalid(event.currentTarget))input.current?.focus();}}/>}<Toolbar {...presentation.part('actions')}><Button {...presentation.part('format')} variant="secondary" disabled={disabled||readOnly||!valid} onClick={()=>onValueChange(JSON.stringify(result.parsed,null,indent))}>{formatLabel.trim()||'格式化 JSON'}</Button>
    {onApply&&<Button {...presentation.part('apply')} disabled={disabled||readOnly||!valid} onClick={()=>onApply(result.parsed)}>{applyLabel.trim()||'应用 JSON'}</Button>}</Toolbar></div>);
}
