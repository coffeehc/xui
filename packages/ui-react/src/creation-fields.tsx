import * as React from 'react';
import {Field,Fieldset,Input,Checkbox} from './forms.js';
import {Button} from './button.js';
import {Tag} from './display.js';
import {Dialog} from './dialog.js';
import {Disclosure} from './navigation.js';
import {useControlledFormDefaults} from './controlled-form.js';
import type {CascaderOption} from './advanced-fields.js';

/** 自由文本标签由宿主持有；提交草稿时去除首尾空白，并按完整文本去重。 */
export interface TagInputProps {
  label:string;value:readonly string[];onValueChange:(value:string[])=>void;
  name?:string;disabled?:boolean;placeholder?:string;
}
export function TagInput({label,value,onValueChange,name,disabled,placeholder}:TagInputProps) {
  const [draft,setDraft]=React.useState(''),input=React.useRef<HTMLInputElement>(null),root=React.useRef<HTMLDivElement>(null);
  useControlledFormDefaults(root);
  const commit=()=>{
    const text=draft.trim();if(!text||disabled)return;
    onValueChange([...new Set([...value,text])]);setDraft('');input.current?.focus();
  };
  const remove=(index:number)=>{onValueChange(value.filter((_,position)=>index!==position));input.current?.focus();};
  return <Field label={label}><div ref={root} className="xui-tag-input">
    {value.map((text,index)=><Tag key={index} label={text} disabled={disabled} removeLabel={`移除 ${text}`} onRemove={()=>remove(index)}/>)}
    <Input ref={input} value={draft} disabled={disabled} placeholder={placeholder} onChange={event=>setDraft(event.target.value)}
      onKeyDown={event=>{
        if(event.nativeEvent.isComposing||event.keyCode===229||disabled)return;
        if(event.key==='Enter'||event.key===','){event.preventDefault();commit();}
        else if(event.key==='Backspace'&&!draft&&value.length){event.preventDefault();remove(value.length-1);}
      }}/>
    <Button variant="secondary" disabled={disabled||!draft.trim()} onClick={commit}>添加标签</Button>
    {name&&value.map((text,index)=><input key={index} type="hidden" name={name} value={text} disabled={disabled}/>)}
  </div></Field>;
}

/** 总秒数可以超过一天；分钟、秒保持 0 至 59，原生表单只提交总秒数。 */
export interface DurationInputProps {
  label:string;value:number|null;onValueChange:(value:number|null)=>void;name?:string;disabled?:boolean;required?:boolean;
}
export function DurationInput({label,value,onValueChange,name,disabled,required}:DurationInputProps) {
  if(value!==null&&(!Number.isSafeInteger(value)||value<0))throw new RangeError('DurationInput expects nonnegative integer seconds');
  const root=React.useRef<HTMLFieldSetElement>(null);useControlledFormDefaults(root);
  const split=(seconds:number|null)=>seconds===null?['','','']:[String(Math.floor(seconds/3600)),String(Math.floor(seconds/60)%60),String(seconds%60)];
  const [parts,setParts]=React.useState(()=>split(value)),expected=React.useRef(value);
  React.useEffect(()=>{if(value!==expected.current){setParts(split(value));expected.current=value;}},[value]);
  React.useLayoutEffect(()=>{
    const total=Number(parts[0])*3600+Number(parts[1])*60+Number(parts[2]);
    const message=parts.some(Boolean)&&!parts.every(Boolean)?'请完整填写时长':!Number.isSafeInteger(total)?'时长超出可精确提交的范围':'';
    root.current?.querySelectorAll<HTMLInputElement>('input[type="number"]').forEach(input=>input.setCustomValidity(message));
  },[parts]);
  const change=(position:number,text:string)=>{
    const number=Number(text);if(text&&(!Number.isSafeInteger(number)||number<0||position>0&&number>59))return;
    const next=[...parts];next[position]=text;setParts(next);
    const total=next.every(Boolean)?Number(next[0])*3600+Number(next[1])*60+Number(next[2]):null;
    const seconds=total!==null&&Number.isSafeInteger(total)?total:null;
    expected.current=seconds;onValueChange(seconds);
  };
  return <Fieldset legend={label} ref={root} disabled={disabled} layout="stack"><div className="xui-duration-fields">
    {['小时','分钟','秒'].map((unit,index)=><label key={unit}><span className="xui-label">{unit}</span><Input
      aria-label={`${label} ${unit}`} type="number" min={0} max={index?59:undefined} step={1} required={required}
      disabled={disabled} value={parts[index]} onChange={event=>change(index,event.target.value)}/></label>)}
    <input type="hidden" name={name} disabled={disabled} value={value??''}/>
  </div></Fieldset>;
}

/** 树形多选保存叶子 ID，父节点对可编辑叶子批量选择，禁用及未知的已选 ID 保留。 */
export interface TreeMultiSelectProps {
  label:string;options:readonly CascaderOption[];value:readonly string[];onValueChange:(value:string[])=>void;name?:string;disabled?:boolean;
}
export function TreeMultiSelect({label,options,value,onValueChange,name,disabled}:TreeMultiSelectProps) {
  const [open,setOpen]=React.useState(false),trigger=React.useRef<HTMLButtonElement>(null);
  React.useEffect(()=>{if(disabled)setOpen(false);},[disabled]);
  const ids=new Set<string>(),labels=new Map<string,string>();
  function index(nodes:readonly CascaderOption[]) {
    for(const node of nodes){
      if(!node.id||ids.has(node.id))throw new TypeError('TreeMultiSelect requires distinct nonempty IDs');
      ids.add(node.id);labels.set(node.id,node.label);if(node.children?.length)index(node.children);
    }
  }
  index(options);
  function editableLeaves(node:CascaderOption,blocked=false):string[] {
    if(blocked||node.disabled)return [];
    return node.children?.length?node.children.flatMap(child=>editableLeaves(child)): [node.id];
  }
  const toggle=(leaves:readonly string[],checked:boolean)=>onValueChange(checked?[...new Set([...value,...leaves])]:value.filter(id=>!leaves.includes(id)));
  function renderNodes(nodes:readonly CascaderOption[],blocked=false):React.ReactNode {
    return <ul className="xui-tree-choices">{nodes.map(node=>{
      const locked=blocked||!!node.disabled,leaves=editableLeaves(node,blocked),selected=leaves.filter(id=>value.includes(id)).length;
      const leafSelected=!node.children?.length&&value.includes(node.id);
      return <li key={node.id}><Checkbox label={node.label} disabled={disabled||locked||!leaves.length}
        checked={leafSelected||leaves.length>0&&selected===leaves.length} ref={input=>{if(input)input.indeterminate=selected>0&&selected<leaves.length;}}
        onChange={event=>toggle(leaves,event.target.checked)}/>
        {node.children?.length?<Disclosure title={`展开 ${node.label}`} defaultOpen>{renderNodes(node.children,locked)}</Disclosure>:null}
      </li>;
    })}</ul>;
  }
  return <div className="xui-tree-multiselect"><Dialog.Root open={open&&!disabled} onOpenChange={setOpen}>
    <Dialog.Trigger ref={trigger} disabled={disabled} render={<Button variant="outline"/>}>{label}（{value.length}）</Dialog.Trigger>
    <Dialog.Content finalFocus={trigger}><Dialog.Header><Dialog.Title>{label}</Dialog.Title></Dialog.Header>
      <Dialog.Body>{renderNodes(options)}</Dialog.Body><Dialog.Footer><Dialog.Close render={<Button/>}>完成选择</Dialog.Close></Dialog.Footer>
    </Dialog.Content></Dialog.Root>
    <output aria-label={`${label} 已选`}>{value.map(id=>labels.get(id)??id).join('、')||'未选择'}</output>
    {name&&value.map(id=><input type="hidden" key={id} name={name} value={id} disabled={disabled}/>)}
  </div>;
}
