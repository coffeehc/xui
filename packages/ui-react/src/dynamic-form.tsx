import * as React from 'react';
import {Field,Fieldset,Input,Textarea} from './forms.js';
import {Button} from './button.js';
import {Toolbar} from './layout.js';
import {useControlledFormDefaults} from './controlled-form.js';

/** 行身份与数据归宿主，组件负责数量约束、增加删除入口及操作后的焦点。 */
export interface FormRepeaterProps<T> {
  label:string;items:readonly T[];itemKey:(item:T)=>string;renderItem:(item:T,index:number)=>React.ReactNode;
  onAdd:()=>void;onRemove:(id:string)=>void;disabled?:boolean;min?:number;max?:number;
}
export function FormRepeater<T>({label,items,itemKey,renderItem,onAdd,onRemove,disabled,min=0,max}:FormRepeaterProps<T>) {
  if(!Number.isInteger(min)||min<0||max!==undefined&&(!Number.isInteger(max)||max<min))throw new RangeError('FormRepeater requires integer bounds 0 <= min <= max');
  const root=React.useRef<HTMLFieldSetElement>(null),add=React.useRef<HTMLButtonElement>(null),keys=items.map(itemKey);
  if(new Set(keys).size!==keys.length)throw new TypeError('FormRepeater requires distinct row IDs');
  useControlledFormDefaults(root);
  const valid=items.length>=min&&(max===undefined||items.length<=max);
  const error=items.length<min?`至少需要 ${min} 项`:max!==undefined&&items.length>max?`最多允许 ${max} 项`:undefined;
  const getRows=()=>Array.from(root.current?.children??[]).filter(node=>node.hasAttribute('data-repeat-row')) as HTMLElement[];
  return <Fieldset ref={root} legend={label} disabled={disabled} layout="stack" error={error} tabIndex={-1} className="xui-form-repeater">
    {items.map((item,index)=><div key={itemKey(item)} data-repeat-row={itemKey(item)} className="xui-repeat-row" tabIndex={-1} role="group" aria-label={`${label} 第 ${index+1} 项`}>
      <div className="xui-repeat-content">{renderItem(item,index)}</div>
      <Button variant="text" tone="danger" disabled={disabled||items.length<=min} aria-label={`删除${label}第 ${index+1} 项`} onClick={()=>{
        onRemove(itemKey(item));requestAnimationFrame(()=>{
          const rows=getRows(),next=rows[Math.min(index,rows.length-1)];if(next)next.focus();else if(!add.current?.disabled)add.current?.focus();else root.current?.focus();
        });
      }}>删除</Button>
    </div>)}
    <Button ref={add} variant="secondary" disabled={disabled||max!==undefined&&items.length>=max} onClick={()=>{
      onAdd();requestAnimationFrame(()=>{
        const rows=getRows();
        const added=rows.find(row=>!keys.includes(row.dataset.repeatRow??''));
        if(added)(added.querySelector<HTMLElement>('input:not(:disabled),textarea:not(:disabled),select:not(:disabled),button:not(:disabled),[tabindex="0"]')??added).focus();
      });
    }}>新增{label}</Button>
    <input className="xui-selector-value" type="text" aria-hidden="true" tabIndex={-1} value={valid?'ok':''} onChange={()=>{}} required disabled={disabled}
      onInvalid={event=>{event.preventDefault();if(!add.current?.disabled)add.current?.focus();else root.current?.focus();}}/>
  </Fieldset>;
}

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
