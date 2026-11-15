import * as React from 'react';
import {Dialog} from './dialog.js';
import {Button} from './button.js';
import {Field} from './forms.js';

export interface ComplexSelectorProps {
  label:string; displayValue:React.ReactNode; value:string|null; name?:string;
  onValueChange:(id:string)=>void; required?:boolean; disabled?:boolean; error?:string;
  children:(controls:{value:string|null;select:(id:string)=>void;close:()=>void})=>React.ReactNode;
}
export function ComplexSelector({label,displayValue,value,name,onValueChange,required,disabled,error,children}:ComplexSelectorProps) {
  const [open,setOpen] = React.useState(false);
  const id = React.useId();
  const trigger = React.useRef<HTMLButtonElement>(null);
  React.useEffect(() => { if (disabled) setOpen(false); }, [disabled]);
  return <Field label={label} controlId={id} required={required} error={error}>
    <Dialog.Root open={open && !disabled} onOpenChange={setOpen}>
      <Dialog.Trigger id={id} ref={trigger} aria-invalid={error ? true : undefined} aria-describedby={[id+'-value',error && id+'-error'].filter(Boolean).join(' ')}
        disabled={disabled} render={<Button variant="outline"/>}><span id={id+'-value'}>{displayValue}</span></Dialog.Trigger>
      <Dialog.Content><Dialog.Header><Dialog.Title>{label}</Dialog.Title></Dialog.Header>
        <Dialog.Body>{children({value,select:next => {onValueChange(next);setOpen(false);},close:() => setOpen(false)})}</Dialog.Body>
      </Dialog.Content>
    </Dialog.Root>
    <input className="xui-selector-value" type="text" name={name} aria-hidden="true" tabIndex={-1}
      required={required} disabled={disabled} value={value ?? ''} onChange={() => {}}
      onInvalid={event => {event.preventDefault();trigger.current?.focus();setOpen(true);}}/>
  </Field>;
}
