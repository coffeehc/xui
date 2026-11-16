import * as React from 'react';
import {Field,Fieldset,Input,NativeSelect,Checkbox,Textarea} from './forms.js';
import {Button} from './button.js';
import {compoundPart,ControlSizeProvider,useControlSize,type ControlSize} from './foundation.js';
import {useControlledFormDefaults} from './controlled-form.js';
import {useCompoundValidity,type CompoundFieldPresentation,type CompoundFieldsetPresentation} from './compound-field.js';

/** 级联选项的 ID 在同级内唯一，禁用父级时整条路径不可继续选择。 */
export interface CascaderOption {id:string;label:string;disabled?:boolean;children?:readonly CascaderOption[]}
/** 宿主持有完整路径，只有选到有效叶子时才提交 name 对应的值。只读保留提交与必填校验。 */
export interface CascaderProps {
 label:string;options:readonly CascaderOption[];value:readonly string[];onValueChange:(path:string[])=>void;
 name?:string;form?:string;required?:boolean;disabled?:boolean;readOnly?:boolean;controlSize?:ControlSize;
 placeholder?:string;requiredMessage?:string;levelLabel?:(depth:number)=>string;fieldsetProps?:CompoundFieldsetPresentation;
}
export function Cascader({label,options,value,onValueChange,name,form,required,disabled,readOnly,controlSize,placeholder='请选择',requiredMessage='请选择完整路径',levelLabel,fieldsetProps}:CascaderProps){
 const id=React.useId(),root=React.useRef<HTMLFieldSetElement>(null),size=useControlSize(controlSize);
 useControlledFormDefaults(root);
 const levels:{options:readonly CascaderOption[];selected?:CascaderOption}[]=[];
 let candidates=options,blocked=false;
 for(let depth=0;candidates.length;depth++){
  const selected=candidates.find(option=>option.id===value[depth]);levels.push({options:candidates,selected});blocked ||= !!selected?.disabled;
  if(!selected?.children?.length)break;candidates=selected.children;
 }
 const leaf=levels.at(-1)?.selected,submitted=!blocked&&leaf&&!leaf.children?.length&&levels.length===value.length?leaf.id:'';
 const validity=useCompoundValidity(required&&!submitted?requiredMessage:'',disabled,form,()=>{
  const selects=Array.from(root.current?.querySelectorAll<HTMLSelectElement>('select:not(:disabled)')??[]);(selects.at(-1)??root.current)?.focus();
 });
 const part=(part:'root'|'levels'|'select')=>({...compoundPart('cascader',part),'data-control-size':size});
 return <ControlSizeProvider size={size}><Fieldset {...fieldsetProps} {...part('root')} ref={root} className={['xui-cascader',fieldsetProps?.className].filter(Boolean).join(' ')} tabIndex={fieldsetProps?.tabIndex??-1} legend={label} form={form} disabled={disabled} layout={fieldsetProps?.layout??'stack'} aria-readonly={readOnly||undefined} aria-required={required||undefined} error={fieldsetProps?.error??validity.error}>
  <div {...part('levels')} className="xui-cascade-levels">{levels.map((level,depth)=><NativeSelect {...part('select')} key={depth} id={depth===0?id:`${id}-${depth}`} required={required&&!readOnly} aria-label={levelLabel?.(depth)??`${label} ${depth+1}`} disabled={disabled||readOnly||levels.slice(0,depth).some(item=>item.selected?.disabled)}
   value={level.selected?.id??''} onChange={event=>{if(!disabled&&!readOnly)onValueChange([...value.slice(0,depth),...(event.target.value?[event.target.value]:[])]);}}>
   <option value="">{placeholder}</option>{level.options.map(option=><option key={option.id} value={option.id} disabled={option.disabled}>{option.label}</option>)}
  </NativeSelect>)}</div>
  <input type="hidden" name={name} form={form} value={submitted} disabled={disabled}/>{validity.control}
 </Fieldset></ControlSizeProvider>;
}

/** 穿梭框按稳定 ID 选择，过滤不删除隐藏的勾选，禁用项和未知已选 ID 保留。 */
export interface TransferOption {id:string;label:string;disabled?:boolean}
export interface TransferProps {
 label:string;options:readonly TransferOption[];value:readonly string[];onValueChange:(value:string[])=>void;
 name?:string;form?:string;disabled?:boolean;readOnly?:boolean;required?:boolean;controlSize?:ControlSize;
 sourceLabel?:string;targetLabel?:string;searchLabel?:(side:string)=>string;addLabel?:string;removeLabel?:string;emptyLabel?:React.ReactNode;requiredMessage?:string;
 renderLabel?:(option:TransferOption)=>React.ReactNode;renderDescription?:(option:TransferOption)=>React.ReactNode;fieldsetProps?:CompoundFieldsetPresentation;
}
export function Transfer({label,options,value,onValueChange,name,form,disabled,readOnly,required,controlSize,sourceLabel='可选',targetLabel='已选',searchLabel,addLabel,removeLabel,emptyLabel='没有匹配项',requiredMessage='请选择至少一项',renderLabel,renderDescription,fieldsetProps}:TransferProps){
 const [checked,setChecked]=React.useState<Set<string>>(new Set()),[search,setSearch]=React.useState(['','']);
 const root=React.useRef<HTMLFieldSetElement>(null),size=useControlSize(controlSize),locked=disabled||readOnly;
 useControlledFormDefaults(root);
 const validity=useCompoundValidity(required&&!options.some(option=>!option.disabled&&value.includes(option.id))?requiredMessage:'',disabled,form,()=>{(root.current?.querySelector<HTMLInputElement>('input[type="checkbox"]:not(:disabled)')??root.current)?.focus();});
 const move=(toSelected:boolean)=>{
  if(locked)return;
  const moving=options.filter(option=>!option.disabled&&checked.has(option.id)&&value.includes(option.id)!==toSelected).map(option=>option.id);
  if(!moving.length)return;
  onValueChange(toSelected?[...new Set([...value,...moving])]:value.filter(id=>!moving.includes(id)));setChecked(new Set());
 };
 const canMove=(toSelected:boolean)=>options.some(option=>!option.disabled&&checked.has(option.id)&&value.includes(option.id)!==toSelected);
 const part=(part:'root'|'columns'|'panel'|'heading'|'search'|'options'|'option'|'actions'|'add'|'remove'|'empty')=>({...compoundPart('transfer',part),'data-control-size':size});
 return <ControlSizeProvider size={size}><Fieldset {...fieldsetProps} {...part('root')} ref={root} tabIndex={fieldsetProps?.tabIndex??-1} legend={label} form={form} disabled={disabled} layout={fieldsetProps?.layout??'stack'} className={['xui-transfer',fieldsetProps?.className].filter(Boolean).join(' ')} aria-readonly={readOnly||undefined} aria-required={required||undefined} error={fieldsetProps?.error??validity.error}>
  <div {...part('columns')} className="xui-transfer-columns">{[false,true].map((selected,side)=>{
   const sideLabel=selected?targetLabel:sourceLabel,visible=options.filter(option=>value.includes(option.id)===selected&&option.label.toLocaleLowerCase().includes(search[side].toLocaleLowerCase()));
   return <section {...part('panel')} key={side} className="xui-transfer-panel" aria-label={`${label} ${sideLabel}`}>
    <h3 {...part('heading')} className="xui-label">{sideLabel}</h3><Input {...part('search')} type="search" aria-label={searchLabel?.(sideLabel)??`筛选${sideLabel}`} disabled={disabled} value={search[side]} onChange={event=>setSearch(current=>current.map((text,index)=>index===side?event.target.value:text))}/>
    <div {...part('options')} className="xui-transfer-options">{visible.map(option=><Checkbox {...part('option')} key={option.id} label={renderLabel?renderLabel(option):option.label} description={renderDescription?.(option)} disabled={disabled||option.disabled} readOnly={readOnly} checked={checked.has(option.id)} onChange={event=>{if(locked)return;setChecked(current=>{const next=new Set(current);if(event.target.checked)next.add(option.id);else next.delete(option.id);return next;});}}/>)}{!visible.length&&<p {...part('empty')} className="xui-help">{emptyLabel}</p>}</div>
   </section>;
  })}</div>
  <div {...part('actions')} className="xui-inline-actions"><Button {...part('add')} variant="secondary" disabled={locked||!canMove(true)} onClick={()=>move(true)}>{addLabel??`添加到${targetLabel}`}</Button><Button {...part('remove')} variant="secondary" disabled={locked||!canMove(false)} onClick={()=>move(false)}>{removeLabel??`移回${sourceLabel}`}</Button></div>
  {name&&value.map(id=><input type="hidden" key={id} name={name} form={form} value={id} disabled={disabled}/>)}{validity.control}
 </Fieldset></ControlSizeProvider>;
}

/** 使用原生 sRGB 颜色选择器。只读时关闭编辑入口，由隐藏值保留表单提交。 */
export interface ColorPickerProps {
 label:string;value:string;onValueChange:(value:string)=>void;name?:string;form?:string;swatches?:readonly string[];disabled?:boolean;readOnly?:boolean;controlSize?:ControlSize;
 swatchLabel?:(color:string)=>string;renderSwatch?:(color:string)=>React.ReactNode;fieldProps?:CompoundFieldPresentation;
}
export function ColorPicker({label,value,onValueChange,name,form,swatches=[],disabled,readOnly,controlSize,swatchLabel,renderSwatch,fieldProps}:ColorPickerProps){
 if(![value,...swatches].every(color=>/^#[\da-f]{6}$/i.test(color)))throw new TypeError('ColorPicker expects six-digit hex colors');
 const id=React.useId(),root=React.useRef<HTMLDivElement>(null),size=useControlSize(controlSize);useControlledFormDefaults(root);
 const part=(part:'root'|'controls'|'input'|'value'|'swatch')=>({...compoundPart('colorPicker',part),'data-control-size':size});
 return <ControlSizeProvider size={size}><Field {...fieldProps} {...part('root')} label={label} controlId={id} data-disabled={disabled||undefined} aria-readonly={readOnly||undefined}><div {...part('controls')} ref={root} className="xui-inline-actions">
  <Input {...part('input')} id={id} type="color" name={readOnly?undefined:name} form={form} value={value} disabled={disabled||readOnly} onChange={event=>{if(!disabled&&!readOnly)onValueChange(event.target.value);}}/>
  {readOnly&&<input type="hidden" name={name} form={form} value={value} disabled={disabled}/>}<output {...part('value')} htmlFor={id}>{value}</output>
  {swatches.map(color=><Button {...part('swatch')} key={color} variant="outline" aria-label={swatchLabel?.(color)??`${label} ${color}`} aria-pressed={color.toLowerCase()===value.toLowerCase()} disabled={disabled||readOnly} onClick={()=>{if(!disabled&&!readOnly)onValueChange(color);}}>{renderSwatch?renderSwatch(color):color}</Button>)}
 </div></Field></ControlSizeProvider>;
}

/** 整数评分沿用原生单选；0 表示未评分，required 时不满足约束。渲染图形不改变分值。 */
export interface RatingProps {
 label:string;value:number;onValueChange:(value:number)=>void;max?:number;name?:string;form?:string;disabled?:boolean;readOnly?:boolean;required?:boolean;controlSize?:ControlSize;
 clearLabel?:string;scoreLabel?:(score:number,max:number)=>string;renderIcon?:(score:number,active:boolean)=>React.ReactNode;requiredMessage?:string;fieldsetProps?:CompoundFieldsetPresentation;
}
export function Rating({label,value,onValueChange,max=5,name,form,disabled,readOnly,required,controlSize,clearLabel='未评分',scoreLabel,renderIcon,requiredMessage='请完成评分',fieldsetProps}:RatingProps){
 if(!Number.isInteger(max)||max<1||max>10||!Number.isInteger(value)||value<0||value>max)throw new RangeError('Rating expects an integer value within 0..max (max 1..10)');
 const id=React.useId(),root=React.useRef<HTMLFieldSetElement>(null),size=useControlSize(controlSize);useControlledFormDefaults(root);
 const validity=useCompoundValidity(required&&value===0?requiredMessage:'',disabled,form,()=>{(root.current?.querySelector<HTMLInputElement>('input[type="radio"]:checked:not(:disabled)')??root.current)?.focus();});
 const part=(part:'root'|'item'|'control'|'icon')=>({...compoundPart('rating',part),'data-control-size':size});
 return <ControlSizeProvider size={size}><Fieldset {...fieldsetProps} {...part('root')} ref={root} tabIndex={fieldsetProps?.tabIndex??-1} legend={label} disabled={disabled} form={form} className={['xui-rating',fieldsetProps?.className].filter(Boolean).join(' ')} aria-readonly={readOnly||undefined} aria-required={required||undefined} error={fieldsetProps?.error??validity.error}>
  {Array.from({length:max+1},(_,score)=><label {...part('item')} key={score} data-active={score>0&&score<=value||undefined}>
   <input {...part('control')} type="radio" name={name??id} form={form} value={score} checked={score===value} disabled={disabled} aria-readonly={readOnly||undefined} aria-label={score?(scoreLabel?.(score,max)??`${score} / ${max}`):clearLabel}
    onClick={event=>{if(readOnly)event.preventDefault();}} onKeyDown={event=>{if(readOnly&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(event.key))event.preventDefault();}} onChange={()=>{if(!disabled&&!readOnly)onValueChange(score);}}/>
   <span {...part('icon')} aria-hidden="true">{renderIcon?renderIcon(score,score>0&&score<=value):score?'★':'清除'}</span>
  </label>)}{validity.control}
 </Fieldset></ControlSizeProvider>;
}

/** 一个原生输入保留粘贴与自动填充。分格只展示宿主值，完整草稿触发 onComplete 请求。 */
export interface OTPInputProps {
 label:string;value:string;onValueChange:(value:string)=>void;length?:number;name?:string;form?:string;disabled?:boolean;readOnly?:boolean;required?:boolean;onComplete?:(value:string)=>void;
 controlSize?:ControlSize;placeholder?:string;emptySlot?:React.ReactNode;invalidMessage?:string;fieldProps?:CompoundFieldPresentation;
}
export function OTPInput({label,value,onValueChange,length=6,name,form,disabled,readOnly,required,onComplete,controlSize,placeholder,emptySlot='·',invalidMessage='请输入完整验证码',fieldProps}:OTPInputProps){
 if(!Number.isInteger(length)||length<1||length>12)throw new RangeError('OTPInput length must be 1..12');
 if(!/^\d*$/.test(value)||value.length>length)throw new TypeError('OTPInput value must contain at most length ASCII digits');
 const id=React.useId(),root=React.useRef<HTMLDivElement>(null),input=React.useRef<HTMLInputElement>(null),size=useControlSize(controlSize);useControlledFormDefaults(root);
 const validity=useCompoundValidity((required||!!value)&&value.length!==length?invalidMessage:'',disabled,form,()=>input.current?.focus());
 const part=(part:'root'|'input'|'slots'|'slot')=>({...compoundPart('otpInput',part),'data-control-size':size});
 return <ControlSizeProvider size={size}><Field {...fieldProps} label={label} controlId={id} required={required} error={fieldProps?.error??validity.error}><div {...part('root')} ref={root} className="xui-otp" data-readonly={readOnly||undefined} data-disabled={disabled||undefined}>
  <Input {...part('input')} ref={input} id={id} name={name} form={form} type="text" inputMode="numeric" autoComplete="one-time-code" value={value} maxLength={length} placeholder={placeholder} pattern={`[0-9]{${length}}`} required={required} disabled={disabled} readOnly={readOnly} onChange={event=>{
   if(disabled||readOnly)return;const next=event.target.value.replace(/\D/g,'').slice(0,length);onValueChange(next);if(next.length===length&&next!==value)onComplete?.(next);
  }}/><div {...part('slots')} className="xui-otp-slots" aria-hidden="true">{Array.from({length},(_,index)=><span {...part('slot')} key={index} data-current={index===Math.min(value.length,length-1)||undefined}>{value[index]??emptySlot}</span>)}</div>{validity.control}
 </div></Field></ControlSizeProvider>;
}

/** 显式保存才请求修改；只读或禁用会退出编辑，Escape 放弃草稿，支持输入法组合。 */
export interface EditableTextProps {
 label:string;value:string;onValueChange:(value:string)=>void;disabled?:boolean;readOnly?:boolean;placeholder?:string;controlSize?:ControlSize;
 editLabel?:string;saveLabel?:React.ReactNode;cancelLabel?:React.ReactNode;rootProps?:Omit<React.ComponentProps<'div'>,'children'|'ref'>;
}
export function EditableText({label,value,onValueChange,disabled,readOnly,placeholder='编辑',controlSize,editLabel,saveLabel='保存',cancelLabel='取消',rootProps}:EditableTextProps){
 const [editing,setEditing]=React.useState(false),[draft,setDraft]=React.useState(value),input=React.useRef<HTMLInputElement>(null),trigger=React.useRef<HTMLButtonElement>(null),root=React.useRef<HTMLDivElement>(null),size=useControlSize(controlSize);
 useControlledFormDefaults(root);
 const locked=disabled||readOnly;
 React.useEffect(()=>{if(locked)setEditing(false);},[locked]);React.useLayoutEffect(()=>{if(editing)input.current?.select();},[editing]);
 const finish=(save:boolean)=>{if(save&&!locked)onValueChange(draft);setEditing(false);requestAnimationFrame(()=>{const active=root.current?.ownerDocument.activeElement;if(active===root.current?.ownerDocument.body)trigger.current?.focus();});};
 const part=(part:'root'|'editor'|'input'|'trigger'|'save'|'cancel')=>({...compoundPart('editableText',part),'data-control-size':size});
 return <ControlSizeProvider size={size}><div {...rootProps} {...part('root')} ref={root} className={['xui-editable-text',rootProps?.className].filter(Boolean).join(' ')} data-readonly={readOnly||undefined} data-disabled={disabled||undefined}>{editing?<div {...part('editor')} className="xui-inline-actions">
  <Input {...part('input')} ref={input} aria-label={label} value={draft} disabled={disabled} readOnly={readOnly} onChange={event=>setDraft(event.target.value)} onKeyDown={event=>{if(event.nativeEvent.isComposing||event.keyCode===229)return;if(event.key==='Enter'||event.key==='Escape'){event.preventDefault();finish(event.key==='Enter');}}}/>
  <Button {...part('save')} onClick={()=>finish(true)} disabled={locked}>{saveLabel}</Button><Button {...part('cancel')} variant="secondary" onClick={()=>finish(false)}>{cancelLabel}</Button>
 </div>:<Button {...part('trigger')} ref={trigger} variant="text" aria-label={editLabel??`编辑${label}`} disabled={locked} onClick={()=>{setDraft(value);setEditing(true);}}>{value||placeholder}</Button>}</div></ControlSizeProvider>;
}

/** 在光标前的 @ 查询中插入候选标签；renderOption 只提供非交互内容，身份与正文归宿主。 */
export interface MentionOption {id:string;label:string}
export interface MentionsInputProps {
 label:string;value:string;onValueChange:(value:string)=>void;options:readonly MentionOption[];name?:string;form?:string;disabled?:boolean;readOnly?:boolean;required?:boolean;
 controlSize?:ControlSize;placeholder?:string;suggestionsLabel?:string;requiredMessage?:string;renderOption?:(option:MentionOption)=>React.ReactNode;fieldProps?:CompoundFieldPresentation;
}
export function MentionsInput({label,value,onValueChange,options,name,form,disabled,readOnly,required,controlSize,placeholder,suggestionsLabel,requiredMessage='请填写内容',renderOption,fieldProps}:MentionsInputProps){
 const id=React.useId(),listId=id+'-suggestions',input=React.useRef<HTMLTextAreaElement>(null),root=React.useRef<HTMLDivElement>(null),size=useControlSize(controlSize);useControlledFormDefaults(root);
 const [cursor,setCursor]=React.useState(0),[active,setActive]=React.useState(0),[dismissed,setDismissed]=React.useState(false);
 const match=value.slice(0,cursor).match(/(?:^|\s)@([^\s@]*)$/u),locked=disabled||readOnly;
 const choices=match&&!dismissed&&!locked?options.filter(option=>option.label.toLocaleLowerCase().includes(match[1].toLocaleLowerCase())):[],index=Math.min(active,Math.max(0,choices.length-1));
 const validity=useCompoundValidity(required&&!value?requiredMessage:'',disabled,form,()=>input.current?.focus());
 const select=(option:MentionOption)=>{
  if(!match||locked)return;const start=cursor-match[1].length-1,insert='@'+option.label+' ';
  onValueChange(value.slice(0,start)+insert+value.slice(cursor));setDismissed(true);
  requestAnimationFrame(()=>{const node=input.current;if(!node||node.disabled||node.readOnly)return;node.focus();node.setSelectionRange(start+insert.length,start+insert.length);});
 };
 const part=(part:'root'|'input'|'suggestions'|'option')=>({...compoundPart('mentionsInput',part),'data-control-size':size});
 return <ControlSizeProvider size={size}><Field {...fieldProps} label={label} controlId={id} required={required} error={fieldProps?.error??validity.error}><div {...part('root')} ref={root} className="xui-mentions" data-readonly={readOnly||undefined} data-disabled={disabled||undefined}>
  <Textarea {...part('input')} ref={input} id={id} name={name} form={form} value={value} disabled={disabled} readOnly={readOnly} required={required} placeholder={placeholder} aria-autocomplete="list" aria-controls={choices.length?listId:undefined} aria-activedescendant={choices.length?`${listId}-${index}`:undefined}
   onBlur={()=>setDismissed(true)} onSelect={event=>setCursor(event.currentTarget.selectionStart)} onChange={event=>{if(locked)return;onValueChange(event.target.value);setCursor(event.target.selectionStart);setActive(0);setDismissed(false);}}
   onKeyDown={event=>{if(!choices.length||event.nativeEvent.isComposing||event.keyCode===229)return;if(event.key==='Escape'){event.preventDefault();setDismissed(true);}else if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();setActive((index+(event.key==='ArrowDown'?1:-1)+choices.length)%choices.length);}else if(event.key==='Enter'){event.preventDefault();select(choices[index]);}}}/>
  {!!choices.length&&<ul {...part('suggestions')} id={listId} role="listbox" aria-label={suggestionsLabel??`${label} 提及建议`} className="xui-mention-options">{choices.map((option,position)=><li {...part('option')} id={`${listId}-${position}`} key={option.id} role="option" aria-selected={position===index} onMouseDown={event=>event.preventDefault()} onClick={()=>select(option)}>{renderOption?renderOption(option):option.label}</li>)}</ul>}{validity.control}
 </div></Field></ControlSizeProvider>;
}
