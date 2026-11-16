import * as React from 'react';
import {Dialog} from './dialog.js';
import {Button} from './button.js';
import {Field} from './forms.js';
import {compoundPart,ControlSizeProvider,useControlSize,type ControlSize} from './foundation.js';
import {useCompoundValidity,type CompoundFieldPresentation} from './compound-field.js';
import {useControlledFormDefaults} from './controlled-form.js';
/** 宿主定义候选结构与确认值；字段只负责展开、提交身份与校验回焦。 */
export interface ComplexSelectorProps {
 label:string;displayValue:React.ReactNode;value:string|null;name?:string;form?:string;
 onValueChange:(id:string)=>void;required?:boolean;disabled?:boolean;readOnly?:boolean;error?:string;controlSize?:ControlSize;requiredMessage?:string;
 fieldProps?:CompoundFieldPresentation;triggerProps?:Pick<React.ComponentProps<'button'>,'className'|'style'|'title'>;
 contentProps?:Omit<React.ComponentProps<typeof Dialog.Content>,'children'|'finalFocus'>;
 children:(controls:{value:string|null;select:(id:string)=>void;close:()=>void})=>React.ReactNode;
}
export function ComplexSelector({label,displayValue,value,name,form,onValueChange,required,disabled,readOnly,error,children,controlSize,requiredMessage='请选择一项',fieldProps,triggerProps,contentProps}:ComplexSelectorProps){
 const [open,setOpen]=React.useState(false),id=React.useId(),trigger=React.useRef<HTMLButtonElement>(null),root=React.useRef<HTMLDivElement>(null),size=useControlSize(controlSize),locked=disabled||readOnly;
 useControlledFormDefaults(root);React.useEffect(()=>{if(locked)setOpen(false);},[locked]);
 const validity=useCompoundValidity(required&&!value?requiredMessage:'',disabled,form,()=>{if(!locked){trigger.current?.focus();setOpen(true);}else root.current?.focus();});
 const part=(part:'root'|'trigger'|'value'|'popup'|'title'|'body')=>({...compoundPart('complexSelector',part),'data-control-size':size});
 return <ControlSizeProvider size={size}><Field {...fieldProps} {...part('root')} ref={root} tabIndex={fieldProps?.tabIndex??-1} label={label} controlId={id} required={required} error={error??fieldProps?.error??validity.error} data-readonly={readOnly||undefined} data-disabled={disabled||undefined}>
  <Dialog.Root open={open&&!locked} onOpenChange={next=>{if(!locked)setOpen(next);}}>
   <Dialog.Trigger {...triggerProps} {...part('trigger')} id={id} ref={trigger} aria-invalid={error||validity.error?true:undefined} aria-describedby={[id+'-value',(error||fieldProps?.error||validity.error)&&id+'-error'].filter(Boolean).join(' ')} disabled={locked} render={<Button variant="outline"/>}><span {...part('value')} id={id+'-value'}>{displayValue}</span></Dialog.Trigger>
   <Dialog.Content {...contentProps} {...part('popup')} finalFocus={trigger}><Dialog.Header><Dialog.Title {...part('title')}>{label}</Dialog.Title></Dialog.Header><Dialog.Body {...part('body')}>{children({value,select:next=>{if(locked)return;onValueChange(next);setOpen(false);},close:()=>setOpen(false)})}</Dialog.Body></Dialog.Content>
  </Dialog.Root><input type="hidden" name={name} form={form} value={value??''} disabled={disabled}/>{validity.control}
 </Field></ControlSizeProvider>;
}
