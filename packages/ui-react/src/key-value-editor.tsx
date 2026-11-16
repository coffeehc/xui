import {useComponentPresentation,type ComponentPresentationProps} from './component-presentation.js';
import * as React from 'react';
import {Field,Input} from './forms.js';
import {FormRepeater} from './form-repeater.js';
import {useControlledFormDefaults,isFirstInvalid} from './controlled-form.js';

/** id 标识编辑行，key/value 原文与顺序保留；name 提交完整行数组 JSON。 */
export interface KeyValueEntry {id:string;key:string;value:string}
export interface KeyValueEditorProps extends ComponentPresentationProps<'div'> {
  label:string;value:readonly KeyValueEntry[];onValueChange:(value:KeyValueEntry[])=>void;createId:()=>string;name?:string;disabled?:boolean;readOnly?:boolean;min?:number;max?:number;
  labels?:{key?:string;value?:string;add?:string;remove?:(index:number)=>string;emptyKey?:string;duplicateKey?:string};
}
export function KeyValueEditor({controlSize,rootProps,label,value,onValueChange,createId,name,disabled,readOnly,min,max,labels}:KeyValueEditorProps) {
  const presentation=useComponentPresentation('keyValueEditor',controlSize);
  const root=React.useRef<HTMLDivElement>(null);useControlledFormDefaults(root);
  const counts=new Map<string,number>();for(const row of value){const key=row.key.trim();counts.set(key,(counts.get(key)??0)+1);}
  const invalid=(key:string)=>{
    if(!key.trim())return labels?.emptyKey?.trim()||'请填写键名';
    if((counts.get(key.trim())??0)>1)return labels?.duplicateKey?.trim()||'键名重复，请修改';
    return '';
  };
  React.useLayoutEffect(()=>{
    root.current?.querySelectorAll<HTMLInputElement>('input[data-pair-key]').forEach(input=>input.setCustomValidity(invalid(input.value)));
  });
  const change=(id:string,part:'key'|'value',text:string)=>{if(!disabled&&!readOnly)onValueChange(value.map(row=>row.id===id?{...row,[part]:text}:row));};
  return presentation.wrap(<div {...presentation.root(rootProps,undefined)} data-disabled={disabled||undefined} data-readonly={readOnly||undefined} ref={root}><FormRepeater label={label} items={value} itemKey={row=>row.id} disabled={disabled} readOnly={readOnly} min={min} max={max} addLabel={labels?.add} removeLabel={labels?.remove?(_row,index)=>labels.remove!(index):undefined}
    onAdd={()=>onValueChange([...value,{id:createId(),key:'',value:''}])} onRemove={id=>onValueChange(value.filter(row=>row.id!==id))}
    renderItem={(row,index)=><div {...presentation.part('fields')} className="xui-key-value-fields">
      <Field label={`${label} ${labels?.key??'键'} ${index+1}`} error={invalid(row.key)} required><Input {...presentation.part('key')} data-pair-key="" value={row.key} disabled={disabled} readOnly={readOnly} onChange={event=>change(row.id,'key',event.target.value)}/></Field>
      <Field label={`${label} ${labels?.value??'值'} ${index+1}`}><Input {...presentation.part('value')} value={row.value} disabled={disabled} readOnly={readOnly} onChange={event=>change(row.id,'value',event.target.value)}/></Field>
    </div>}/>{readOnly&&<input className="xui-selector-value" aria-hidden="true" tabIndex={-1} required disabled={disabled} value={value.some(row=>invalid(row.key))?'':'ok'} onChange={()=>{}}
      onInvalid={event=>{event.preventDefault();if(!isFirstInvalid(event.currentTarget))return;Array.from(root.current?.querySelectorAll<HTMLInputElement>('input[data-pair-key]')??[]).find(input=>invalid(input.value))?.focus();}}/>}
    {name&&<input type="hidden" name={name} value={JSON.stringify(value)} disabled={disabled}/>}</div>);
}
