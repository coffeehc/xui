import * as React from 'react';
import {Field,Input} from './forms.js';
import {FormRepeater} from './form-repeater.js';
import {useControlledFormDefaults} from './controlled-form.js';

/** id 标识编辑行，key/value 原文与顺序保留；name 提交完整行数组 JSON。 */
export interface KeyValueEntry {id:string;key:string;value:string}
export interface KeyValueEditorProps {
  label:string;value:readonly KeyValueEntry[];onValueChange:(value:KeyValueEntry[])=>void;createId:()=>string;name?:string;disabled?:boolean;
}
export function KeyValueEditor({label,value,onValueChange,createId,name,disabled}:KeyValueEditorProps) {
  const root=React.useRef<HTMLDivElement>(null);useControlledFormDefaults(root);
  const counts=new Map<string,number>();for(const row of value){const key=row.key.trim();counts.set(key,(counts.get(key)??0)+1);}
  const invalid=(key:string)=>!key.trim()?'请填写键名':(counts.get(key.trim())??0)>1?'键名重复，请修改':'';
  React.useLayoutEffect(()=>{
    root.current?.querySelectorAll<HTMLInputElement>('input[data-pair-key]').forEach(input=>input.setCustomValidity(invalid(input.value)));
  });
  const change=(id:string,part:'key'|'value',text:string)=>onValueChange(value.map(row=>row.id===id?{...row,[part]:text}:row));
  return <div ref={root}><FormRepeater label={label} items={value} itemKey={row=>row.id} disabled={disabled}
    onAdd={()=>onValueChange([...value,{id:createId(),key:'',value:''}])} onRemove={id=>onValueChange(value.filter(row=>row.id!==id))}
    renderItem={(row,index)=><div className="xui-key-value-fields">
      <Field label={`${label} 键 ${index+1}`} error={invalid(row.key)} required><Input data-pair-key="" value={row.key} disabled={disabled} onChange={event=>change(row.id,'key',event.target.value)}/></Field>
      <Field label={`${label} 值 ${index+1}`}><Input value={row.value} disabled={disabled} onChange={event=>change(row.id,'value',event.target.value)}/></Field>
    </div>}/>{name&&<input type="hidden" name={name} value={JSON.stringify(value)} disabled={disabled}/>}</div>;
}
