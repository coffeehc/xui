import * as React from 'react';
import {Fieldset} from './forms.js';
import {Button} from './button.js';
import {hasContent} from './shared.js';
import {useControlledFormDefaults,isFirstInvalid} from './controlled-form.js';

/** 行身份与数据归宿主，组件负责数量约束、增加删除入口及操作后的焦点。 */
export interface FormRepeaterProps<T> {
  label:string;items:readonly T[];itemKey:(item:T)=>string;renderItem:(item:T,index:number,state:{disabled:boolean;readOnly:boolean})=>React.ReactNode;
  onAdd:()=>void;onRemove:(id:string)=>void;disabled?:boolean;readOnly?:boolean;min?:number;max?:number;
  addLabel?:React.ReactNode;removeLabel?:(item:T,index:number)=>string;
}
export function FormRepeater<T>({label,items,itemKey,renderItem,onAdd,onRemove,disabled,readOnly,addLabel,removeLabel,min=0,max}:FormRepeaterProps<T>) {
  if(!Number.isInteger(min)||min<0||max!==undefined&&(!Number.isInteger(max)||max<min))throw new RangeError('FormRepeater requires integer bounds 0 <= min <= max');
  const root=React.useRef<HTMLFieldSetElement>(null),add=React.useRef<HTMLButtonElement>(null),keys=items.map(itemKey);
  if(new Set(keys).size!==keys.length)throw new TypeError('FormRepeater requires distinct row IDs');
  useControlledFormDefaults(root);
  const valid=items.length>=min&&(max===undefined||items.length<=max);
  const error=items.length<min?`至少需要 ${min} 项`:max!==undefined&&items.length>max?`最多允许 ${max} 项`:undefined;
  const getRows=()=>Array.from(root.current?.children??[]).filter(node=>node.hasAttribute('data-repeat-row')) as HTMLElement[];
  return <Fieldset ref={root} legend={label} disabled={disabled} layout="stack" error={error} tabIndex={-1} className="xui-form-repeater">
    {items.map((item,index)=><div key={itemKey(item)} data-repeat-row={itemKey(item)} className="xui-repeat-row" tabIndex={-1} role="group" aria-label={`${label} 第 ${index+1} 项`}>
      <div className="xui-repeat-content">{renderItem(item,index,{disabled:!!disabled,readOnly:!!readOnly})}</div>
      <Button variant="text" tone="danger" disabled={disabled||readOnly||items.length<=min} aria-label={removeLabel?.(item,index).trim()||`删除${label}第 ${index+1} 项`} onClick={()=>{
        onRemove(itemKey(item));requestAnimationFrame(()=>{
          const rows=getRows(),next=rows[Math.min(index,rows.length-1)];if(next)next.focus();else if(!add.current?.disabled)add.current?.focus();else root.current?.focus();
        });
      }}>删除</Button>
    </div>)}
    <Button ref={add} variant="secondary" disabled={disabled||readOnly||max!==undefined&&items.length>=max} onClick={()=>{
      onAdd();requestAnimationFrame(()=>{
        const rows=getRows();
        const added=rows.find(row=>!keys.includes(row.dataset.repeatRow??''));
        if(added)(added.querySelector<HTMLElement>('input:not(:disabled),textarea:not(:disabled),select:not(:disabled),button:not(:disabled),[tabindex="0"]')??added).focus();
      });
    }}>{hasContent(addLabel)?addLabel:`新增${label}`} </Button>
    <input className="xui-selector-value" type="text" aria-hidden="true" tabIndex={-1} value={valid?'ok':''} onChange={()=>{}} required disabled={disabled}
      onInvalid={event=>{event.preventDefault();if(!isFirstInvalid(event.currentTarget))return;if(!add.current?.disabled)add.current?.focus();else root.current?.focus();}}/>
  </Fieldset>;
}
