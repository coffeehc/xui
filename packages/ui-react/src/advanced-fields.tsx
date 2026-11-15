import * as React from 'react';
import {Field, Fieldset, Input, NativeSelect, Checkbox, Textarea} from './forms.js';
import {Button} from './button.js';

/** 原生 reset 保留宿主当前受控值，并使同步读取 FormData 与显示值一致。 */
function useControlledFormDefaults(root:React.RefObject<HTMLElement|null>) {
  React.useLayoutEffect(()=>{
    const node=root.current;if(!node)return;
    const sync=()=>node.querySelectorAll<HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement>('input,select,textarea').forEach(control=>{
      if(control.tagName==='SELECT') {
        for(const option of Array.from((control as HTMLSelectElement).options))option.defaultSelected=option.selected;
      } else {
        const input=control as HTMLInputElement;
        if(input.type==='checkbox'||input.type==='radio')input.defaultChecked=input.checked;
        else input.defaultValue=input.value;
      }
    });
    sync();
    const reset=(event:Event)=>{if(event.target===node.closest('form'))sync();};
    node.ownerDocument.addEventListener('reset',reset,true);
    return()=>node.ownerDocument.removeEventListener('reset',reset,true);
  });
}

/** 级联选项的 ID 在同级内唯一，禁用父级时整条路径不可继续选择。 */
export interface CascaderOption {id:string; label:string; disabled?:boolean; children?:readonly CascaderOption[]}
/** 宿主持有完整路径，只有选到有效叶子时才提交 name 对应的值。 */
export interface CascaderProps {
  label:string; options:readonly CascaderOption[]; value:readonly string[];
  onValueChange:(path:string[])=>void; name?:string; required?:boolean; disabled?:boolean;
}
export function Cascader({label,options,value,onValueChange,name,required,disabled}:CascaderProps) {
  const id=React.useId(), root=React.useRef<HTMLFieldSetElement>(null);
  useControlledFormDefaults(root);
  const levels:{options:readonly CascaderOption[];selected?:CascaderOption}[]=[];
  let candidates=options, blocked=false;
  for (let depth=0; candidates.length; depth++) {
    const selected=candidates.find(option=>option.id===value[depth]);
    levels.push({options:candidates,selected});
    blocked ||= !!selected?.disabled;
    if (!selected?.children?.length) break;
    candidates=selected.children;
  }
  const leaf=levels.at(-1)?.selected;
  const submitted=!blocked && leaf && !leaf.children?.length && levels.length===value.length ? leaf.id : '';
  return <Fieldset ref={root} legend={label} disabled={disabled} layout="stack">
    <div className="xui-cascade-levels">
      {levels.map((level,depth)=><NativeSelect key={depth} id={depth===0?id:`${id}-${depth}`}
        required={required}
        aria-label={`${label} ${depth+1}`} disabled={disabled||levels.slice(0,depth).some(item=>item.selected?.disabled)}
        value={level.selected?.id??''} onChange={event=>onValueChange([...value.slice(0,depth),...(event.target.value?[event.target.value]:[])])}>
        <option value="">请选择</option>{level.options.map(option=><option key={option.id} value={option.id} disabled={option.disabled}>{option.label}</option>)}
      </NativeSelect>)}
    </div>
    <input type="text" className="xui-selector-value" aria-hidden="true" tabIndex={-1} name={name}
      value={submitted} onChange={()=>{}} required={required} disabled={disabled}
      onInvalid={event=>{event.preventDefault();root.current?.querySelectorAll('select').item(levels.length-1)?.focus();}}/>
  </Fieldset>;
}

/** 穿梭框按稳定 ID 选择，过滤不删除隐藏的勾选，禁用项和未知已选 ID 保留。 */
export interface TransferProps {
  label:string; options:readonly {id:string;label:string;disabled?:boolean}[];
  value:readonly string[]; onValueChange:(value:string[])=>void; name?:string; disabled?:boolean;
  sourceLabel?:string; targetLabel?:string;
}
export function Transfer({label,options,value,onValueChange,name,disabled,sourceLabel='可选',targetLabel='已选'}:TransferProps) {
  const [checked,setChecked]=React.useState<Set<string>>(new Set()), [search,setSearch]=React.useState(['','']);
  const root=React.useRef<HTMLFieldSetElement>(null);
  useControlledFormDefaults(root);
  const move=(toSelected:boolean)=>{
    const moving=options.filter(option=>!option.disabled&&checked.has(option.id)&&value.includes(option.id)!==toSelected).map(option=>option.id);
    if (!moving.length) return;
    // 移动会卸载勾选节点，先把焦点交回仍存在的动作入口。
    onValueChange(toSelected?[...new Set([...value,...moving])]:value.filter(id=>!moving.includes(id)));
    setChecked(new Set());
  };
  const canMove=(toSelected:boolean)=>options.some(option=>!option.disabled&&checked.has(option.id)&&value.includes(option.id)!==toSelected);
  return <Fieldset ref={root} legend={label} disabled={disabled} layout="stack" className="xui-transfer">
    <div className="xui-transfer-columns">
      {[false,true].map((selected,side)=><section key={side} className="xui-transfer-panel" aria-label={`${label} ${selected?targetLabel:sourceLabel}`}>
        <h3 className="xui-label">{selected?targetLabel:sourceLabel}</h3>
        <Input type="search" aria-label={`筛选${selected?targetLabel:sourceLabel}`} disabled={disabled} value={search[side]}
          onChange={event=>setSearch(current=>current.map((text,index)=>index===side?event.target.value:text))}/>
        <div className="xui-transfer-options">{options.filter(option=>value.includes(option.id)===selected&&option.label.toLocaleLowerCase().includes(search[side].toLocaleLowerCase())).map(option=><Checkbox key={option.id}
          label={option.label} disabled={disabled||option.disabled} checked={checked.has(option.id)} onChange={event=>setChecked(current=>{
            const next=new Set(current);if(event.target.checked) next.add(option.id);else next.delete(option.id);return next;
          })}/>)}</div>
      </section>)}
    </div>
    <div className="xui-inline-actions">
      <Button variant="secondary" disabled={disabled||!canMove(true)} onClick={()=>move(true)}>添加到{targetLabel}</Button>
      <Button variant="secondary" disabled={disabled||!canMove(false)} onClick={()=>move(false)}>移回{sourceLabel}</Button>
    </div>
    {name&&value.map(id=><input type="hidden" key={id} name={name} value={id} disabled={disabled}/>)}
  </Fieldset>;
}

/** 使用浏览器颜色选择器，value 与色板均为六位十六进制 sRGB。 */
export interface ColorPickerProps {
  label:string; value:string; onValueChange:(value:string)=>void; name?:string;
  swatches?:readonly string[]; disabled?:boolean;
}
export function ColorPicker({label,value,onValueChange,name,swatches=[],disabled}:ColorPickerProps) {
  if (![value,...swatches].every(color=>/^#[\da-f]{6}$/i.test(color))) throw new TypeError('ColorPicker expects six-digit hex colors');
  const id=React.useId(),root=React.useRef<HTMLDivElement>(null);
  useControlledFormDefaults(root);
  return <Field label={label} controlId={id}><div ref={root} className="xui-inline-actions">
    <Input id={id} type="color" name={name} value={value} disabled={disabled} onChange={event=>onValueChange(event.target.value)}/>
    <output htmlFor={id}>{value}</output>
    {swatches.map(color=><Button key={color} variant="outline" aria-label={`${label} ${color}`} aria-pressed={color.toLowerCase()===value.toLowerCase()}
      disabled={disabled} onClick={()=>onValueChange(color)}>{color}</Button>)}
  </div></Field>;
}

/** 整数评分复用原生单选的方向键与表单语义，0 表示未评分。 */
export interface RatingProps {label:string; value:number; onValueChange:(value:number)=>void; max?:number; name?:string; disabled?:boolean; readOnly?:boolean}
export function Rating({label,value,onValueChange,max=5,name,disabled,readOnly}:RatingProps) {
  if (!Number.isInteger(max)||max<1||max>10||!Number.isInteger(value)||value<0||value>max) throw new RangeError('Rating expects an integer value within 0..max (max 1..10)');
  const id=React.useId(),root=React.useRef<HTMLFieldSetElement>(null);
  useControlledFormDefaults(root);
  return <Fieldset ref={root} legend={label} disabled={disabled} className="xui-rating" aria-readonly={readOnly||undefined}>
    {Array.from({length:max+1},(_,score)=><label key={score} data-active={score>0&&score<=value||undefined}>
      <input type="radio" name={name??id} value={score} checked={score===value} disabled={disabled}
        aria-label={score?`${score} / ${max}`:'未评分'} onClick={event=>{if(readOnly)event.preventDefault();}}
        onKeyDown={event=>{if(readOnly&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(event.key))event.preventDefault();}}
        onChange={()=>{if(!readOnly)onValueChange(score);}}/>
      <span aria-hidden="true">{score?'★':'清除'}</span>
    </label>)}
  </Fieldset>;
}

/** 一个原生输入保留自动填充、粘贴与表单能力，分格只负责显示。 */
export interface OTPInputProps {
  label:string; value:string; onValueChange:(value:string)=>void; length?:number; name?:string;
  disabled?:boolean; required?:boolean; onComplete?:(value:string)=>void;
}
export function OTPInput({label,value,onValueChange,length=6,name,disabled,required,onComplete}:OTPInputProps) {
  if (!Number.isInteger(length)||length<1||length>12) throw new RangeError('OTPInput length must be 1..12');
  if (!/^\d*$/.test(value)||value.length>length) throw new TypeError('OTPInput value must contain at most length ASCII digits');
  const id=React.useId(),root=React.useRef<HTMLDivElement>(null);
  useControlledFormDefaults(root);
  return <Field label={label} controlId={id} required={required}><div ref={root} className="xui-otp">
    <Input id={id} name={name} type="text" inputMode="numeric" autoComplete="one-time-code" value={value} maxLength={length}
      pattern={`[0-9]{${length}}`} required={required} disabled={disabled} onChange={event=>{
        const next=event.target.value.replace(/\D/g,'').slice(0,length);onValueChange(next);
        if(next.length===length&&next!==value) onComplete?.(next);
      }}/>
    <div className="xui-otp-slots" aria-hidden="true">{Array.from({length},(_,index)=><span key={index} data-current={index===Math.min(value.length,length-1)||undefined}>{value[index]??'·'}</span>)}</div>
  </div></Field>;
}

/** 显式保存才通知宿主，Escape 放弃草稿并回到原入口，支持输入法组合。 */
export interface EditableTextProps {label:string; value:string; onValueChange:(value:string)=>void; disabled?:boolean; placeholder?:string}
export function EditableText({label,value,onValueChange,disabled,placeholder='编辑'}:EditableTextProps) {
  const [editing,setEditing]=React.useState(false),[draft,setDraft]=React.useState(value);
  const input=React.useRef<HTMLInputElement>(null), trigger=React.useRef<HTMLButtonElement>(null);
  const root=React.useRef<HTMLDivElement>(null);
  useControlledFormDefaults(root);
  React.useEffect(()=>{if(disabled)setEditing(false);},[disabled]);
  React.useLayoutEffect(()=>{if(editing)input.current?.select();},[editing]);
  const finish=(save:boolean)=>{if(save&&!disabled)onValueChange(draft);setEditing(false);requestAnimationFrame(()=>trigger.current?.focus());};
  return <div ref={root} className="xui-editable-text">{editing?<div className="xui-inline-actions">
    <Input ref={input} aria-label={label} value={draft} disabled={disabled} onChange={event=>setDraft(event.target.value)} onKeyDown={event=>{
      if(event.nativeEvent.isComposing||event.keyCode===229)return;
      if(event.key==='Enter'||event.key==='Escape'){event.preventDefault();finish(event.key==='Enter');}
    }}/><Button onClick={()=>finish(true)} disabled={disabled}>保存</Button><Button variant="secondary" onClick={()=>finish(false)}>取消</Button>
  </div>:<Button ref={trigger} variant="text" aria-label={`编辑${label}`} disabled={disabled} onClick={()=>{setDraft(value);setEditing(true);}}>{value||placeholder}</Button>}</div>;
}

/** 在光标前的 @ 查询中插入候选标签，宿主持有正文和候选身份。 */
export interface MentionsInputProps {
  label:string; value:string; onValueChange:(value:string)=>void;
  options:readonly {id:string;label:string}[]; name?:string; disabled?:boolean;
}
export function MentionsInput({label,value,onValueChange,options,name,disabled}:MentionsInputProps) {
  const id=React.useId(),listId=id+'-suggestions',input=React.useRef<HTMLTextAreaElement>(null);
  const root=React.useRef<HTMLDivElement>(null);
  useControlledFormDefaults(root);
  const [cursor,setCursor]=React.useState(0),[active,setActive]=React.useState(0),[dismissed,setDismissed]=React.useState(false);
  const match=value.slice(0,cursor).match(/(?:^|\s)@([^\s@]*)$/u);
  const choices=match&&!dismissed&&!disabled?options.filter(option=>option.label.toLocaleLowerCase().includes(match[1].toLocaleLowerCase())):[];
  const index=Math.min(active,Math.max(0,choices.length-1));
  const select=(option:{id:string;label:string})=>{
    if(!match||disabled)return;
    const start=cursor-match[1].length-1,insert='@'+option.label+' ';
    onValueChange(value.slice(0,start)+insert+value.slice(cursor));setDismissed(true);
    requestAnimationFrame(()=>{input.current?.focus();input.current?.setSelectionRange(start+insert.length,start+insert.length);});
  };
  return <Field label={label} controlId={id}><div ref={root} className="xui-mentions">
    <Textarea ref={input} id={id} name={name} value={value} disabled={disabled} aria-autocomplete="list"
      aria-controls={choices.length?listId:undefined} aria-activedescendant={choices.length?`${listId}-${index}`:undefined}
      onBlur={()=>setDismissed(true)} onSelect={event=>setCursor(event.currentTarget.selectionStart)} onChange={event=>{
        onValueChange(event.target.value);setCursor(event.target.selectionStart);setActive(0);setDismissed(false);
      }} onKeyDown={event=>{
        if(!choices.length||event.nativeEvent.isComposing||event.keyCode===229)return;
        if(event.key==='Escape'){event.preventDefault();setDismissed(true);}
        else if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();setActive((index+(event.key==='ArrowDown'?1:-1)+choices.length)%choices.length);}
        else if(event.key==='Enter'){event.preventDefault();select(choices[index]);}
      }}/>
    {!!choices.length&&<ul id={listId} role="listbox" aria-label={`${label} 提及建议`} className="xui-mention-options">
      {choices.map((option,position)=><li id={`${listId}-${position}`} key={option.id} role="option" aria-selected={position===index}
        onMouseDown={event=>event.preventDefault()} onClick={()=>select(option)}>{option.label}</li>)}
    </ul>}
  </div></Field>;
}
