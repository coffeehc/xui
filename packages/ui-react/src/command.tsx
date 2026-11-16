import {ControlledComboboxRoot} from './combobox-context.js';
import {createSelectionController,type SelectionController} from '@coffeehc/xui-runtime/interaction';
import {useOwnedController,type ControllerProps} from './controller.js';
import * as React from 'react';
import {Combobox} from './combobox.js';
import {Button} from './button.js';
import {cx} from './shared.js';
import {compoundPart,ControlSizeProvider,useControlSize,type ControlSize} from './foundation.js';
export interface CommandItem {id:string;label:string;group?:string;keywords?:string;disabled?:boolean}
/** 内容回调只返回非交互呈现，查询与选择继续由原 Controller 管理。 */
interface CommandPickerSlots {
 items:readonly CommandItem[];mode?:'single'|'multiple'|'action';onAction?:(id:string)=>void;disabled?:boolean;readOnly?:boolean;
 label:string;emptyLabel?:string;className?:string;controlSize?:ControlSize;placeholder?:string;selectedLabel?:string;
 removeLabel?:(id:string,label:string)=>string;renderItem?:(item:CommandItem)=>React.ReactNode;renderSelected?:(id:string,item:CommandItem|undefined)=>React.ReactNode;renderGroup?:(group:string)=>React.ReactNode;
 /** null 接受宿主已过滤的候选；不改变已有选中身份。 */
 filterItem?:((item:CommandItem,query:string)=>boolean)|null;
 rootProps?:Omit<React.ComponentProps<'div'>,'children'|'className'>;
}
export type CommandPickerProps=CommandPickerSlots&ControllerProps<SelectionController<readonly string[]>,{value?:readonly string[];defaultValue?:readonly string[];onValueChange?:(value:readonly string[])=>void}>;
/** 行内命令或选择器；只读锁定编辑、移除及动作，过滤不删除已选身份。 */
export function CommandPicker({controller:injected,items,mode='single',value,defaultValue=[],onValueChange,onAction,disabled,readOnly,label,emptyLabel='没有匹配项',className,controlSize,placeholder,selectedLabel='已选择',removeLabel,renderItem,renderSelected,renderGroup,filterItem,rootProps}:CommandPickerProps){
 const latest=React.useRef(onValueChange);latest.current=onValueChange;
 const controller=useOwnedController(injected,()=>createSelectionController<readonly string[]>({value,defaultValue,open:true,onValueChange:next=>latest.current?.(next)}));
 const state=React.useSyncExternalStore(controller.subscribe,controller.getState,controller.getState),query=state.inputValue,selected=state.value,highlighted=state.highlightedValue;
 React.useLayoutEffect(()=>{if(!injected)controller.update({value});},[controller,injected,value]);
 const phase={active:state.keyboardActive,setActive:(next:React.SetStateAction<boolean>)=>controller.setKeyboardActive(typeof next==='function'?next(controller.getState().keyboardActive):next)};
 const input=React.useRef<HTMLInputElement>(null),chips=React.useRef<HTMLDivElement>(null),removing=React.useRef<{id:string;index:number;node:HTMLElement}|null>(null),size=useControlSize(controlSize),locked=disabled||readOnly;
 const ids=items.map(item=>item.id),byId=new Map(items.map(item=>[item.id,item]));if(new Set(ids).size!==ids.length)throw new TypeError('Command ids must be unique');
 const filtered=filterItem===null?items:items.filter(item=>filterItem?filterItem(item,query):(item.label+' '+(item.keywords??'')).toLocaleLowerCase().includes(query.toLocaleLowerCase()));
 React.useLayoutEffect(()=>{const pending=removing.current;if(!pending)return;const active=document.activeElement;if(active!==pending.node&&(pending.node.isConnected||active!==document.body)){removing.current=null;return;}if(!selected.includes(pending.id)){removing.current=null;const buttons=Array.from(chips.current?.querySelectorAll<HTMLButtonElement>('button')??[]);(buttons[Math.min(pending.index,buttons.length-1)]??input.current)?.focus();}});
 const change=(next:readonly string[])=>{if(!locked)controller.setValue(next);};
 const part=(part:'root'|'input'|'empty'|'list'|'group'|'item'|'indicator'|'selected'|'token')=>({...compoundPart('commandPicker',part),'data-control-size':size});
 return <ControlSizeProvider size={size}><div {...rootProps} {...part('root')} className={cx('xui-command',className)} data-readonly={readOnly||undefined} data-disabled={disabled||undefined}>
  <ControlledComboboxRoot<string,boolean> phase={phase} inline open loopFocus multiple={mode==='multiple'} items={ids} filteredItems={filtered.map(item=>item.id)} filter={null} value={mode==='action'?null:mode==='multiple'?[...selected]:selected[0]??null} inputValue={query} onInputValueChange={next=>{if(locked)return;controller.recordHighlight(null,false);controller.setInputValue(next);}} onItemHighlighted={(next,details)=>controller.recordHighlight(next??null,details.reason==='keyboard')} itemToStringLabel={id=>byId.get(id)?.label??id} disabled={disabled} readOnly={readOnly} onValueChange={next=>{if(mode==='action')return;change(next===null?[]:Array.isArray(next)?next:[next]);}}>
   <Combobox.Input {...part('input')} ref={input} aria-label={label} placeholder={placeholder} readOnly={readOnly} onKeyDown={event=>{if(event.nativeEvent.isComposing||event.keyCode===229){if(event.key==='Enter')event.preventBaseUIHandler();return;}if(mode==='action'&&event.key==='Enter'&&typeof highlighted==='string'){event.preventDefault();event.preventBaseUIHandler();const item=byId.get(highlighted);if(item&&!item.disabled&&!locked)onAction?.(item.id);}}}/>
   <Combobox.Empty {...part('empty')}>{emptyLabel}</Combobox.Empty><Combobox.List {...part('list')} aria-label={label}>{filtered.map((item,index)=><React.Fragment key={item.id}>
    {item.group&&item.group!==filtered[index-1]?.group&&<div {...part('group')} className="xui-command-group" role="presentation">{renderGroup?renderGroup(item.group):item.group}</div>}
    <Combobox.Item {...part('item')} value={item.id} aria-label={item.label} disabled={item.disabled} onClick={event=>{if(mode==='action'){event.preventDefault();event.preventBaseUIHandler();if(!item.disabled&&!locked)onAction?.(item.id);}}}>{renderItem?renderItem(item):item.label}{mode!=='action'&&<Combobox.ItemIndicator {...part('indicator')} aria-hidden="true"> ✓</Combobox.ItemIndicator>}</Combobox.Item>
   </React.Fragment>)}</Combobox.List>
  </ControlledComboboxRoot>{mode!=='action'&&<div {...part('selected')} ref={chips} className="xui-command-selected" aria-label={selectedLabel}>{selected.map(id=><Button {...part('token')} key={id} variant="outline" disabled={locked} aria-label={removeLabel?.(id,byId.get(id)?.label??id)??`移除 ${byId.get(id)?.label??id}`} onClick={event=>{if(locked)return;removing.current={id,index:selected.indexOf(id),node:event.currentTarget};change(selected.filter(value=>value!==id));}}>{renderSelected?renderSelected(id,byId.get(id)):byId.get(id)?.label??id} ×</Button>)}</div>}
 </div></ControlSizeProvider>;
}
