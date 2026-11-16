import * as React from 'react';
import {Field,Fieldset,Input,Checkbox} from './forms.js';
import {Button} from './button.js';
import {Tag} from './display.js';
import {Dialog} from './dialog.js';
import {Disclosure} from './navigation.js';
import {useControlledFormDefaults} from './controlled-form.js';
import {compoundPart,ControlSizeProvider,useControlSize,type ControlSize} from './foundation.js';
import {useCompoundValidity,type CompoundFieldPresentation,type CompoundFieldsetPresentation} from './compound-field.js';
import type {CascaderOption} from './advanced-fields.js';

/** 标签由宿主持有。新增请求经宿主确认才清空草稿，未知已有文本原样保留。 */
export interface TagInputProps {
 label:string;value:readonly string[];onValueChange:(value:string[])=>void;name?:string;form?:string;disabled?:boolean;readOnly?:boolean;required?:boolean;placeholder?:string;controlSize?:ControlSize;
 addLabel?:React.ReactNode;removeLabel?:(text:string)=>string;requiredMessage?:string;fieldProps?:CompoundFieldPresentation;
}
export function TagInput({label,value,onValueChange,name,form,disabled,readOnly,required,placeholder,controlSize,addLabel='添加标签',removeLabel,requiredMessage='请添加至少一个标签',fieldProps}:TagInputProps){
 const [draft,setDraft]=React.useState(''),input=React.useRef<HTMLInputElement>(null),root=React.useRef<HTMLDivElement>(null),pending=React.useRef<string|null>(null),id=React.useId(),size=useControlSize(controlSize),locked=disabled||readOnly;
 useControlledFormDefaults(root);
 React.useEffect(()=>{if(pending.current&&value.includes(pending.current)){pending.current=null;setDraft('');}},[value]);
 const validity=useCompoundValidity(required&&!value.some(text=>text.trim())?requiredMessage:'',disabled,form,()=>input.current?.focus());
 const commit=()=>{const text=draft.trim();if(!text||locked)return;if(value.includes(text)){pending.current=null;setDraft('');}else{pending.current=text;onValueChange([...value,text]);}input.current?.focus();};
 const remove=(index:number)=>{if(locked)return;onValueChange(value.filter((_,position)=>index!==position));input.current?.focus();};
 const part=(part:'root'|'tags'|'tag'|'input'|'add')=>({...compoundPart('tagInput',part),'data-control-size':size});
 return <ControlSizeProvider size={size}><Field {...fieldProps} label={label} controlId={id} required={required} error={fieldProps?.error??validity.error}><div {...part('root')} ref={root} className="xui-tag-input" data-readonly={readOnly||undefined} data-disabled={disabled||undefined}>
  <div {...part('tags')} className="xui-inline-actions">{value.map((text,index)=>readOnly?<Tag {...part('tag')} key={index} label={text} disabled={disabled}/>:<Tag {...part('tag')} key={index} label={text} disabled={disabled} removeLabel={removeLabel?.(text)??`移除 ${text}`} onRemove={()=>remove(index)}/>)}</div>
  <Input {...part('input')} id={id} ref={input} required={false} value={draft} disabled={disabled} readOnly={readOnly} placeholder={placeholder} onChange={event=>{pending.current=null;setDraft(event.target.value);}}
   onKeyDown={event=>{if(event.nativeEvent.isComposing||event.keyCode===229||locked)return;if(event.key==='Enter'||event.key===','){event.preventDefault();commit();}else if(event.key==='Backspace'&&!draft&&value.length){event.preventDefault();remove(value.length-1);}}}/>
  <Button {...part('add')} variant="secondary" disabled={locked||!draft.trim()} onClick={commit}>{addLabel}</Button>
  {name&&value.map((text,index)=><input key={index} type="hidden" name={name} form={form} value={text} disabled={disabled}/>)}{validity.control}
 </div></Field></ControlSizeProvider>;
}

/** 总秒数可超过一天；原生表单只提交宿主确认的总秒数。未完成或尚未确认的草稿阻止提交。 */
export interface DurationInputProps {
 label:string;value:number|null;onValueChange:(value:number|null)=>void;name?:string;form?:string;disabled?:boolean;readOnly?:boolean;required?:boolean;controlSize?:ControlSize;
 units?:readonly [string,string,string];requiredMessage?:string;incompleteMessage?:string;overflowMessage?:string;unconfirmedMessage?:string;fieldsetProps?:CompoundFieldsetPresentation;
}
export function DurationInput({label,value,onValueChange,name,form,disabled,readOnly,required,controlSize,units=['小时','分钟','秒'],requiredMessage='请填写时长',incompleteMessage='请完整填写时长',overflowMessage='时长超出可精确提交的范围',unconfirmedMessage='时长尚未确认',fieldsetProps}:DurationInputProps){
 if(value!==null&&(!Number.isSafeInteger(value)||value<0))throw new RangeError('DurationInput expects nonnegative integer seconds');
 const root=React.useRef<HTMLFieldSetElement>(null),size=useControlSize(controlSize);useControlledFormDefaults(root);
 const split=(seconds:number|null)=>seconds===null?['','','']:[String(Math.floor(seconds/3600)),String(Math.floor(seconds/60)%60),String(seconds%60)];
 const [parts,setParts]=React.useState(()=>split(value)),expected=React.useRef(value);
 React.useEffect(()=>{if(value!==expected.current){setParts(split(value));expected.current=value;}},[value]);
 const total=parts.every(Boolean)?Number(parts[0])*3600+Number(parts[1])*60+Number(parts[2]):null;
 const message=parts.some(Boolean)&&!parts.every(Boolean)?incompleteMessage:total!==null&&!Number.isSafeInteger(total)?overflowMessage:total!==value?unconfirmedMessage:required&&value===null?requiredMessage:'';
 React.useLayoutEffect(()=>{root.current?.querySelectorAll<HTMLInputElement>('input[type="number"]').forEach(input=>input.setCustomValidity(message));},[message]);
 const validity=useCompoundValidity(message,disabled,form,()=>{(root.current?.querySelector<HTMLInputElement>('input[type="number"]')??root.current)?.focus();});
 const change=(position:number,text:string)=>{
  if(disabled||readOnly)return;const number=Number(text);if(text&&(!Number.isSafeInteger(number)||number<0||position>0&&number>59))return;
  const next=[...parts];next[position]=text;setParts(next);const total=next.every(Boolean)?Number(next[0])*3600+Number(next[1])*60+Number(next[2]):null,seconds=total!==null&&Number.isSafeInteger(total)?total:null;
  expected.current=seconds;onValueChange(seconds);
 };
 const part=(part:'root'|'fields'|'unit'|'label'|'input')=>({...compoundPart('durationInput',part),'data-control-size':size});
 return <ControlSizeProvider size={size}><Fieldset {...fieldsetProps} {...part('root')} legend={label} ref={root} tabIndex={fieldsetProps?.tabIndex??-1} disabled={disabled} form={form} layout={fieldsetProps?.layout??'stack'} aria-readonly={readOnly||undefined} aria-required={required||undefined} error={fieldsetProps?.error??validity.error}><div {...part('fields')} className="xui-duration-fields">
  {units.map((unit,index)=><label {...part('unit')} key={index}><span {...part('label')} className="xui-label">{unit}</span><Input {...part('input')} aria-label={`${label} ${unit}`} type="number" min={0} max={index?59:undefined} step={1} disabled={disabled} readOnly={readOnly} value={parts[index]} onChange={event=>change(index,event.target.value)}/></label>)}
  <input type="hidden" name={name} form={form} disabled={disabled} value={value??''}/>{validity.control}
 </div></Fieldset></ControlSizeProvider>;
}

/** 树多选按叶子 ID 修改。禁用分支、未知值保留提交，但不能满足必填条件。 */
export interface TreeMultiSelectProps {
 label:string;options:readonly CascaderOption[];value:readonly string[];onValueChange:(value:string[])=>void;name?:string;form?:string;disabled?:boolean;readOnly?:boolean;required?:boolean;controlSize?:ControlSize;
 triggerLabel?:(count:number)=>React.ReactNode;selectedLabel?:string;emptyLabel?:React.ReactNode;doneLabel?:React.ReactNode;expandLabel?:(node:CascaderOption)=>React.ReactNode;requiredMessage?:string;
 renderLabel?:(node:CascaderOption)=>React.ReactNode;renderValue?:(ids:readonly string[])=>React.ReactNode;rootProps?:Omit<React.ComponentProps<'div'>,'children'|'ref'>;
 contentProps?:Omit<React.ComponentProps<typeof Dialog.Content>,'children'|'finalFocus'>;
}
export function TreeMultiSelect({label,options,value,onValueChange,name,form,disabled,readOnly,required,controlSize,triggerLabel,selectedLabel,emptyLabel='未选择',doneLabel='完成选择',expandLabel,requiredMessage='请选择至少一个有效叶子',renderLabel,renderValue,rootProps,contentProps}:TreeMultiSelectProps){
 const [open,setOpen]=React.useState(false),trigger=React.useRef<HTMLButtonElement>(null),root=React.useRef<HTMLDivElement>(null),errorId=React.useId(),size=useControlSize(controlSize),locked=disabled||readOnly;
 useControlledFormDefaults(root);React.useEffect(()=>{if(locked)setOpen(false);},[locked]);
 const ids=new Set<string>(),labels=new Map<string,string>();
 function index(nodes:readonly CascaderOption[]){for(const node of nodes){if(!node.id||ids.has(node.id))throw new TypeError('TreeMultiSelect requires distinct nonempty IDs');ids.add(node.id);labels.set(node.id,node.label);if(node.children?.length)index(node.children);}}
 index(options);
 function editableLeaves(node:CascaderOption,blocked=false):string[]{if(blocked||node.disabled)return [];return node.children?.length?node.children.flatMap(child=>editableLeaves(child)):[node.id];}
 const validity=useCompoundValidity(required&&!options.some(node=>editableLeaves(node).some(id=>value.includes(id)))?requiredMessage:'',disabled,form,()=>{(trigger.current&&!trigger.current.disabled?trigger.current:root.current)?.focus();});
 const toggle=(leaves:readonly string[],checked:boolean)=>{if(!locked)onValueChange(checked?[...new Set([...value,...leaves])]:value.filter(id=>!leaves.includes(id)));};
 const part=(part:'root'|'trigger'|'value'|'popup'|'tree'|'item'|'option'|'done')=>({...compoundPart('treeMultiSelect',part),'data-control-size':size});
 function renderNodes(nodes:readonly CascaderOption[],blocked=false):React.ReactNode{return <ul {...part('tree')} className="xui-tree-choices">{nodes.map(node=>{
  const protectedNode=blocked||!!node.disabled,leaves=editableLeaves(node,blocked),selected=leaves.filter(id=>value.includes(id)).length,leafSelected=!node.children?.length&&value.includes(node.id);
  return <li {...part('item')} key={node.id}><Checkbox {...part('option')} label={renderLabel?renderLabel(node):node.label} disabled={disabled||protectedNode||!leaves.length} readOnly={readOnly} checked={leafSelected||leaves.length>0&&selected===leaves.length} ref={input=>{if(input)input.indeterminate=selected>0&&selected<leaves.length;}} onChange={event=>toggle(leaves,event.target.checked)}/>
   {node.children?.length?<Disclosure title={expandLabel?.(node)??`展开 ${node.label}`} defaultOpen>{renderNodes(node.children,protectedNode)}</Disclosure>:null}
  </li>;
 })}</ul>;}
 return <ControlSizeProvider size={size}><div {...rootProps} {...part('root')} ref={root} tabIndex={rootProps?.tabIndex??-1} className={['xui-tree-multiselect',rootProps?.className].filter(Boolean).join(' ')} data-readonly={readOnly||undefined} data-disabled={disabled||undefined} role="group" aria-label={label} aria-describedby={validity.error?errorId:undefined} aria-invalid={!!validity.error||undefined}><Dialog.Root open={open&&!locked} onOpenChange={next=>{if(!locked)setOpen(next);}}>
  <Dialog.Trigger {...part('trigger')} ref={trigger} disabled={locked} aria-required={required||undefined} render={<Button variant="outline"/>}>{triggerLabel?.(value.length)??`${label}（${value.length}）`}</Dialog.Trigger>
  <Dialog.Content {...contentProps} {...part('popup')} finalFocus={trigger}><Dialog.Header><Dialog.Title>{label}</Dialog.Title></Dialog.Header><Dialog.Body>{renderNodes(options)}</Dialog.Body><Dialog.Footer><Dialog.Close {...part('done')} render={<Button/>}>{doneLabel}</Dialog.Close></Dialog.Footer></Dialog.Content>
 </Dialog.Root><output {...part('value')} aria-label={selectedLabel??`${label} 已选`}>{renderValue?renderValue(value):value.length?value.map(id=>labels.get(id)??id).join('、'):emptyLabel}</output>
 {name&&value.map(id=><input type="hidden" key={id} name={name} form={form} value={id} disabled={disabled}/>)}{validity.control}{validity.error&&<p id={errorId} role="alert" className="xui-error">{validity.error}</p>}</div></ControlSizeProvider>;
}
