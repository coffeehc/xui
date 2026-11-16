import * as React from 'react';
import {Select} from '@coffeehc/xui-react/select';
import {Combobox} from '@coffeehc/xui-react/combobox';
import {GroupedCombobox} from '@coffeehc/xui-react/grouped-combobox';
import {CommandPicker} from '@coffeehc/xui-react/command';
import {ComplexSelector} from '@coffeehc/xui-react/selector';
import {Accordion} from '@coffeehc/xui-react/accordion';
import {ToggleGroup} from '@coffeehc/xui-react/toggle-group';
import {AvatarGroup} from '@coffeehc/xui-react/avatar';
import {Card} from '@coffeehc/xui-react/display';
import {CardGroup} from '@coffeehc/xui-react/card-group';
import {ScrollArea} from '@coffeehc/xui-react/scroll-area';
import {Toast} from '@coffeehc/xui-react/toast';
import {Button} from '@coffeehc/xui-react/button';
import {Field,Checkbox} from '@coffeehc/xui-react/forms';
import {ControlSizeProvider,ThemeScope,compileComponentTheme,Stack,Toolbar,Grid,type ControlSize} from '@coffeehc/xui-react/layout';
const members=[{id:'lin',label:'林澄'},{id:'chen',label:'陈可'},{id:'sun',label:'孙杉'}];
const memberName=(id:string|null)=>members.find(item=>item.id===id)?.label??(id?`原成员（${id}）`:'尚未分配');
const css=compileComponentTheme('assignment',[
 {component:'select',part:'item',state:'selected',style:{fontWeight:'var(--font-weight-heading)'}},
 {component:'combobox',part:'item',state:'active',style:{color:'var(--action-primary)'}},
 {component:'groupedCombobox',part:'groupLabel',style:{color:'var(--action-primary)'}},
 {component:'commandPicker',part:'token',style:{borderColor:'var(--action-primary)'}},
 {component:'accordion',part:'trigger',state:'expanded',style:{color:'var(--action-primary)'}},
 {component:'card',part:'title',style:{color:'var(--action-primary)'}},
 {component:'avatarGroup',part:'popup',style:{borderColor:'var(--action-primary)'}},
 {component:'complexSelector',part:'popup',style:{borderColor:'var(--action-primary)'}},
 {component:'toast',part:'root',style:{borderColor:'var(--action-primary)'}},
]);
/** 五种公开选择入口修改同一份记录草稿，尺寸和主题只影响呈现。 */
export function RecordAssignment({name,reviewers,onReviewersChange,disabled}:{name:string;reviewers:readonly string[];onReviewersChange:(value:string[])=>void;disabled?:boolean}){
 const [size,setSize]=React.useState<ControlSize>('sm'),[themed,setThemed]=React.useState(true),[readOnly,setReadOnly]=React.useState(false),[query,setQuery]=React.useState(''),[groupOpen,setGroupOpen]=React.useState(true);
 const owner=reviewers[0]??null,change=(next:string|null)=>{if(disabled||readOnly)return;onReviewersChange(next?[next,...reviewers.filter(id=>id!==next)]:reviewers.slice(1));};
 return <><style>{css}</style><ThemeScope name={themed?'assignment':'assignment-default'}><ControlSizeProvider size={size}><Toast.Provider timeout={1600}>
  <Card title="复核分配" description={`为「${name}」选择首席复核人。`} actions={<AvatarGroup label="复核成员" members={reviewers.map(id=>({id,name:memberName(id)}))} maxVisible={1} renderMember={member=><strong>{member.name}</strong>}/>} footerMeta={`首席复核人：${memberName(owner)}`}>
   <Stack gap="content"><Toolbar aria-label="分配呈现"><ToggleGroup.Root aria-label="分配控件尺寸" value={[size]} allowEmpty={false} onValueChange={value=>setSize(value[0] as ControlSize)}>{(['sm','default','lg'] as const).map(value=><ToggleGroup.Item key={value} value={value} aria-label={`分配尺寸 ${value==='sm'?'紧凑':value==='lg'?'宽松':'标准'}`}>{value==='sm'?'紧凑':value==='lg'?'宽松':'标准'}</ToggleGroup.Item>)}</ToggleGroup.Root><Checkbox label="分配主题" checked={themed} onChange={event=>setThemed(event.target.checked)}/><Checkbox label="只读分配" checked={readOnly} onChange={event=>setReadOnly(event.target.checked)}/></Toolbar>
    <Accordion.Root defaultValue={['selection']}><Accordion.Item value="selection"><Accordion.Header><Accordion.Trigger>复核人选择入口</Accordion.Trigger></Accordion.Header><Accordion.Panel><Grid minItemWidth="var(--layout-field-long-min)" gap="content">
     <Field label="首席复核人"><Select.Root value={owner} onValueChange={change} disabled={disabled} readOnly={readOnly} items={members.map(item=>({value:item.id,label:item.label}))}><Select.Trigger aria-label="首席复核人"><Select.Value>{memberName}</Select.Value><Select.Icon aria-hidden="true">⌄</Select.Icon></Select.Trigger><Select.Content><Select.Group><Select.GroupLabel>可用成员</Select.GroupLabel><Select.List aria-label="首席复核人候选">{members.map(item=><Select.Item key={item.id} value={item.id}><Select.ItemText>{item.label}</Select.ItemText><Select.ItemIndicator aria-hidden="true"> ✓</Select.ItemIndicator></Select.Item>)}</Select.List></Select.Group></Select.Content></Select.Root></Field>
     <Field label="搜索复核人"><Combobox.Root<string> items={members.map(item=>item.id)} itemToStringLabel={memberName} value={owner} onValueChange={change} disabled={disabled} readOnly={readOnly}><Combobox.Input aria-label="搜索复核人"/><Combobox.Content><Combobox.Empty>没有匹配成员</Combobox.Empty><Combobox.List aria-label="搜索复核人候选">{id=><Combobox.Item key={id} value={id}>{memberName(id)}<Combobox.ItemIndicator aria-hidden="true"> ✓</Combobox.ItemIndicator></Combobox.Item>}</Combobox.List></Combobox.Content></Combobox.Root></Field>
     <ComplexSelector label="从成员卡片选择" displayValue={memberName(owner)} value={owner} onValueChange={change} readOnly={readOnly} disabled={disabled}>{controls=><Stack>{members.map(member=><Button key={member.id} variant="outline" onClick={()=>controls.select(member.id)}>{member.label}</Button>)}</Stack>}</ComplexSelector>
    </Grid><ScrollArea.Root><ScrollArea.Viewport aria-label="分配候选" style={{maxBlockSize:'var(--layout-scroll-area-height)'}}><Grid minItemWidth="var(--layout-field-long-min)" gap="content">
     <GroupedCombobox label="分组复核人" inputValue={query} onInputValueChange={setQuery} value={owner} onValueChange={change} disabled={disabled} readOnly={readOnly} groups={[{id:'available',label:'复核团队',open:groupOpen,items:members.filter(item=>item.label.includes(query))}]} onGroupOpenChange={(_id,open)=>setGroupOpen(open)} renderItem={item=><strong>{item.label}</strong>}/>
     <CommandPicker label="快捷分配" items={members} value={owner?[owner]:[]} onValueChange={value=>change(value[0]??null)} disabled={disabled} readOnly={readOnly} renderItem={item=><strong>{item.label}</strong>} selectedLabel="首席成员" removeLabel={(_id,label)=>`取消首席 ${label}`}/>
    </Grid></ScrollArea.Viewport></ScrollArea.Root></Accordion.Panel></Accordion.Item></Accordion.Root>
    <CardGroup label="当前复核成员" labels={{count:({rowCount})=>`${rowCount} 位复核成员`}} rows={reviewers.map(id=>({id,name:memberName(id)}))} rowKey={row=>row.id} renderCard={row=>({title:row.name,description:`成员编号：${row.id}`,footerActions:<Button variant="text" disabled={disabled||readOnly} onClick={()=>onReviewersChange(reviewers.filter(id=>id!==row.id))}>移除分配 {row.name}</Button>})}/>
    <AssignmentNotice/>
   </Stack>
  </Card><Toast.View labels={{region:'分配通知',close:'关闭分配通知'}}/>
 </Toast.Provider></ControlSizeProvider></ThemeScope></>;
}
function AssignmentNotice(){const toast=Toast.useToastManager();return <Button variant="outline" onClick={()=>toast.add({title:'分配已更新',description:'当前复核分配已保留在记录草稿中。',type:'success'})}>检查分配草稿</Button>;}
