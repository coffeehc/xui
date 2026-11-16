import * as React from 'react';
import {Select} from '@coffeehc/xui-react/select';
import {Combobox} from '@coffeehc/xui-react/combobox';
import {GroupedCombobox} from '@coffeehc/xui-react/grouped-combobox';
import {CommandPicker} from '@coffeehc/xui-react/command';
import {ComplexSelector} from '@coffeehc/xui-react/selector';
import {Accordion} from '@coffeehc/xui-react/accordion';
import {ToggleGroup} from '@coffeehc/xui-react/toggle-group';
import {Avatar,AvatarGroup} from '@coffeehc/xui-react/avatar';
import {Card} from '@coffeehc/xui-react/display';
import {CardGroup} from '@coffeehc/xui-react/card-group';
import {ScrollArea} from '@coffeehc/xui-react/scroll-area';
import {Toast} from '@coffeehc/xui-react/toast';
import {compileComponentTheme} from '@coffeehc/xui-react/layout';
const target=React.createRef<HTMLDivElement>(),card=React.createRef<HTMLElement>();
const tree=<><Select.Root<string> value="id" controlSize="lg"><Select.Trigger/><Select.Content portalProps={{container:target}}><Select.Item value="id"/></Select.Content></Select.Root>
 <Combobox.Root<string,true> multiple value={['id']} controlSize="sm"><Combobox.Input/><Combobox.Content portalProps={{container:target,keepMounted:true}}/></Combobox.Root>
 <GroupedCombobox label="分组" groups={[]} inputValue="" controlSize="lg" readOnly renderItem={item=><strong>{item.label}</strong>} renderGroupLabel={group=>group.label}/>
 <CommandPicker label="分配" items={[]} controlSize="lg" readOnly renderSelected={(id,item)=>item?.label??id} filterItem={null}/>
 <ComplexSelector label="选择" value={null} displayValue="未选" onValueChange={()=>{}} form="record" readOnly required fieldProps={{help:'说明'}}>{controls=><button onClick={()=>controls.select('id')}>选择</button>}</ComplexSelector>
 <Accordion.Root<string> value={['id']} controlSize="lg"/><ToggleGroup.Root controlSize="sm"><ToggleGroup.Item value="id" controlSize="lg"/></ToggleGroup.Root>
 <Avatar.Root size="lg" controlSize="sm"/><AvatarGroup label="成员" members={[]} controlSize="lg" renderMember={member=>member.name}/>
 <Card ref={card} title="记录" description={0} renderTitle={title=><strong>{title}</strong>} controlSize="lg"/>
 <CardGroup ref={card} label="记录" rows={[]} rowKey={row=>(row as {id:string}).id} renderCard={()=>({title:'记录'})} controlSize="sm" style={{minInlineSize:0}}/>
 <ScrollArea.Root controlSize="lg"><ScrollArea.Viewport controlSize="sm"/></ScrollArea.Root>
 <Toast.Provider controlSize="lg"><Toast.View controlSize="sm"/></Toast.Provider></>;
compileComponentTheme('typed',[
 {component:'select',part:'item',state:'selected',size:'sm',style:{color:'inherit'}},
 {component:'combobox',part:'item',state:'active',style:{color:'inherit'}},
 {component:'accordion',part:'trigger',state:'expanded',style:{color:'inherit'}},
 {component:'toggleGroup',part:'item',state:'checked',style:{color:'inherit'}},
 {component:'toast',part:'root',state:'expanded',style:{color:'inherit'}},
]);
// @ts-expect-error 容器必须为 DOM 节点或 ref，不能使用选择器字符串。
const invalid=<Select.Content portalProps={{container:'#record'}}/>;
// @ts-expect-error 只有候选部件支持选中态。
compileComponentTheme('invalid',[{component:'select',part:'groupLabel',state:'selected',style:{}}]);
void tree;void invalid;
