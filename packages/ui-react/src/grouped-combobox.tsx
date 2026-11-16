import {compoundPart,ControlSizeProvider,useControlSize,type ControlSize} from './foundation.js';
import {assertControllerProps} from './controller.js';
import {ControlledComboboxRoot} from './combobox-context.js';
import {createSelectionController,type SelectionController} from '@coffeehc/xui-runtime/interaction';
import {useOwnedController,type ControllerProps} from './controller.js';
import * as React from 'react';
import {getGroupedComboboxItems,type GroupedComboboxOptions,type GroupedComboboxItem,type GroupedComboboxGroup} from '@coffeehc/xui-runtime/grouped-combobox';
import {Combobox} from './combobox.js';
import {DisclosureIndicator,Pagination} from './navigation.js';
import {cx} from './shared.js';
export type {GroupedComboboxItem,GroupedComboboxGroup,GroupedComboboxPagination} from '@coffeehc/xui-runtime/grouped-combobox';
export type GroupedComboboxProps=Omit<GroupedComboboxOptions,'value'|'defaultValue'|'onValueChange'|'inputValue'|'onInputValueChange'>&{className?:string;controlSize?:ControlSize;readOnly?:boolean;placeholder?:string;renderItem?:(item:GroupedComboboxItem)=>React.ReactNode;renderGroupLabel?:(group:GroupedComboboxGroup)=>React.ReactNode;rootProps?:Omit<React.ComponentProps<'div'>,'children'|'className'>}&ControllerProps<SelectionController<string|null>,Pick<GroupedComboboxOptions,'value'|'defaultValue'|'onValueChange'|'inputValue'|'onInputValueChange'>>;
/** One input and one listbox. Disclosure/pagination controls are siblings of the listbox. */
export function GroupedCombobox(allProps:GroupedComboboxProps){const {controller:injected,groups,label,inputValue,onInputValueChange,value,defaultValue=null,onValueChange,onGroupOpenChange,onPageChange,disabled,emptyLabel='没有匹配项',controlsLabel='显示分组',className,controlSize,readOnly,placeholder,renderItem,renderGroupLabel,rootProps}=allProps;assertControllerProps(injected,allProps,['value','defaultValue','onValueChange','inputValue','onInputValueChange']);
  const callbacks=React.useRef({onValueChange,onInputValueChange});callbacks.current={onValueChange,onInputValueChange};
  const controller=useOwnedController(injected,()=>createSelectionController<string|null>({value,defaultValue,inputValue,open:true,onValueChange:next=>callbacks.current.onValueChange?.(next),onInputValueChange:next=>callbacks.current.onInputValueChange?.(next)}));
  const state=React.useSyncExternalStore(controller.subscribe,controller.getState,controller.getState);
  React.useLayoutEffect(()=>{if(!injected)controller.update({value,inputValue});},[controller,injected,value,inputValue]);
  const phase={active:state.keyboardActive,setActive:(next:React.SetStateAction<boolean>)=>controller.setKeyboardActive(typeof next==='function'?next(controller.getState().keyboardActive):next)};
  const id=React.useId(),input=React.useRef<HTMLInputElement>(null),groupIds=React.useRef(new Map<string,string>()),buttons=React.useRef(new Map<string,HTMLButtonElement>()),lastControlFocus=React.useRef<{id:string;node:HTMLElement}|null>(null);
  React.useLayoutEffect(()=>{const pending=lastControlFocus.current;if(!pending)return;if(!pending.node.isConnected&&pending.node.ownerDocument.activeElement===pending.node.ownerDocument.body){const trigger=buttons.current.get(pending.id);(trigger&&!trigger.disabled?trigger:input.current)?.focus();}if(!pending.node.isConnected||pending.node.ownerDocument.activeElement!==pending.node)lastControlFocus.current=null;});
  const {items,visible}=getGroupedComboboxItems(groups),byId=new Map(items.map(item=>[item.id,item]));
  const selected=state.value,size=useControlSize(controlSize),part=(part:'root'|'input'|'controls'|'groupTrigger'|'groupLabel'|'list'|'group'|'item'|'feedback'|'pages')=>({...compoundPart('groupedCombobox',part),'data-control-size':size});
  const groupId=(key:string)=>{let value=groupIds.current.get(key);if(!value){value=`${id}-group-${groupIds.current.size+1}`;groupIds.current.set(key,value);}return value;};
  return <ControlSizeProvider size={size}><div {...rootProps} {...part('root')} className={cx('xui-grouped-combobox',className)} data-readonly={readOnly||undefined} data-disabled={disabled||undefined}>
    <ControlledComboboxRoot<string> phase={phase} inline open loopFocus autoHighlight={false} highlightItemOnHover={false} filter={null} items={items.map(item=>item.id)} filteredItems={visible.filter(item=>!item.disabled).map(item=>item.id)} value={selected} inputValue={state.inputValue} itemToStringLabel={key=>byId.get(key)?.label??key} disabled={disabled} readOnly={readOnly} onItemHighlighted={(next,details)=>controller.recordHighlight(next??null,details.reason==='keyboard')}
      onInputValueChange={(next,details)=>{if(details.reason==='input-change'||details.reason==='input-clear')controller.setInputValue(next,details);else details.cancel();}}
      onValueChange={(next,details)=>{if(readOnly||disabled||details.reason!=='item-press'||next===selected){details.cancel();return;}if(next!==null&&visible.some(item=>item.id===next&&!item.disabled)){controller.setValue(next,details);}}}>
      <Combobox.Input {...part('input')} ref={input} aria-label={label} placeholder={placeholder} readOnly={readOnly}/>
      {groups.some(group=>group.open!==undefined)&&<div {...part('controls')} className="xui-grouped-combobox-controls" role="group" aria-label={controlsLabel}>{groups.filter(group=>group.open!==undefined).map(group=><button {...part('groupTrigger')} data-expanded={group.open} data-control-size={size} key={group.id} ref={node=>{if(node)buttons.current.set(group.id,node);else buttons.current.delete(group.id);}} type="button" onFocus={event=>{lastControlFocus.current={id:group.id,node:event.currentTarget};}} onBlur={event=>{if(event.currentTarget.isConnected)lastControlFocus.current=null;}} className="xui-disclosure-trigger" aria-expanded={group.open} aria-controls={groupId(group.id)} disabled={disabled||group.disabled} onClick={()=>onGroupOpenChange?.(group.id,!group.open)}><span {...part('groupLabel')} className="xui-disclosure-label">{renderGroupLabel?renderGroupLabel(group):group.label}</span><DisclosureIndicator open={!!group.open}/></button>)}</div>}
      <Combobox.List {...part('list')} aria-label={label}>
        {groups.map(group=><Combobox.Group {...part('group')} key={group.id} id={groupId(group.id)} hidden={group.open===false} aria-busy={group.busy||undefined}>
          <Combobox.GroupLabel {...part('groupLabel')} className="xui-command-group">{renderGroupLabel?renderGroupLabel(group):group.label}</Combobox.GroupLabel>
          {group.open!==false&&group.items.map((item,index)=>group.disabled||item.disabled
            // 禁用选项保持可见，但不进入 peer 的可选择注册表。
            ?<div {...part('item')} key={item.id} aria-label={item.label} id={`${groupId(group.id)}-disabled-${index}`} className="xui-menu-item" role="option" aria-disabled="true" aria-selected={selected===item.id}>{renderItem?renderItem(item):item.label}</div>
            :<Combobox.Item {...part('item')} key={item.id} value={item.id} aria-label={item.label}>{renderItem?renderItem(item):item.label}</Combobox.Item>)}
        </Combobox.Group>)}
      </Combobox.List>
      {visible.length===0&&!groups.some(group=>group.open!==false&&(group.busy||group.emptyLabel))&&<p {...part('feedback')} className="xui-state" role="status">{emptyLabel}</p>}
    </ControlledComboboxRoot>
    <div {...part('pages')} className="xui-grouped-combobox-pages">{groups.filter(group=>group.open!==false).map(group=><React.Fragment key={group.id}>
      {group.items.length===0&&group.emptyLabel&&<p {...part('feedback')} role="status">{group.label}：{group.emptyLabel}</p>}
      {group.pagination&&<Pagination onBlurCapture={event=>{if((event.target as HTMLElement).isConnected)lastControlFocus.current=null;}} onFocusCapture={event=>{lastControlFocus.current={id:group.id,node:event.target as HTMLElement};}} aria-label={`${group.label}分页`} page={group.pagination.page} pageCount={group.pagination.pageCount} previousLabel={group.pagination.previousLabel??`${group.label}上一页`} nextLabel={group.pagination.nextLabel??`${group.label}下一页`} disabled={disabled||group.disabled||group.pagination.disabled} onPageChange={page=>onPageChange?.(group.id,page)}/>}
    </React.Fragment>)}</div>
  </div></ControlSizeProvider>;
}
