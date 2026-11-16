import * as React from 'react';
import {Field,Textarea} from './forms.js';
import {Button} from './button.js';
import {Toolbar} from './layout.js';
import {useControlledFormDefaults} from './controlled-form.js';

/** 保留原始 JSON 草稿，解析失败阻止原生提交，显式应用才交出解析值。 */
export interface JsonEditorProps {
  label:string;value:string;onValueChange:(value:string)=>void;onApply?:(parsed:unknown)=>void;name?:string;disabled?:boolean;required?:boolean;
}
export function JsonEditor({label,value,onValueChange,onApply,name,disabled,required}:JsonEditorProps) {
  const input=React.useRef<HTMLTextAreaElement>(null),root=React.useRef<HTMLDivElement>(null);useControlledFormDefaults(root);
  const result=React.useMemo(()=>{
    if(!value.trim())return {parsed:undefined,error:''};
    try {return {parsed:JSON.parse(value) as unknown,error:''};}
    catch(error) {return {parsed:undefined,error:error instanceof Error?error.message:'JSON 格式无效'};}
  },[value]);
  const error=result.error||(required&&value.length>0&&!value.trim()?'请填写有效 JSON':'');
  React.useLayoutEffect(()=>{input.current?.setCustomValidity(error);},[error]);
  const valid=!!value.trim()&&!error;
  return <div ref={root} className="xui-json-editor"><Field label={label} error={error} required={required}>
    <Textarea ref={input} name={name} value={value} disabled={disabled} required={required} spellCheck={false} rows={8} onChange={event=>onValueChange(event.target.value)}/>
  </Field><Toolbar><Button variant="secondary" disabled={disabled||!valid} onClick={()=>onValueChange(JSON.stringify(result.parsed,null,2))}>格式化 JSON</Button>
    {onApply&&<Button disabled={disabled||!valid} onClick={()=>onApply(result.parsed)}>应用 JSON</Button>}</Toolbar></div>;
}
