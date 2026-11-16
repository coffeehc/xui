import * as React from 'react';
import {Stack,Grid,Toolbar,ControlSizeProvider,ThemeScope,compileComponentTheme,FormLayout} from '@coffeehc/xui-react/layout';
import {Field,Input,SimpleSelect} from '@coffeehc/xui-react/forms';

const styles=compileComponentTheme('brand',[{component:'field',part:'label',style:{fontWeight:600}}]);
export const valid=<ThemeScope name="brand"><ControlSizeProvider size="sm">
  <Stack direction="horizontal" gap="content" wrap>
    <Grid minItemWidth="20rem"><Grid.Item span="full"><Input size={30} controlSize="lg"/></Grid.Item></Grid>
    <Toolbar controlSize="sm"><Toolbar.Group align="end" grow><SimpleSelect controlProps={{className:'picker'}}/></Toolbar.Group></Toolbar>
    <FormLayout orientation="horizontal"><Field.Root controlId="example"><Field.Label>Name</Field.Label><Field.Control><Input id="example"/></Field.Control><Field.Help>Help</Field.Help></Field.Root></FormLayout>
  </Stack>
</ControlSizeProvider><style>{styles}</style></ThemeScope>;
// @ts-expect-error Column count and auto-fit minimum are mutually exclusive.
const conflicting=<Grid columns={2} minItemWidth="20rem"/>;
// @ts-expect-error A component theme only targets its public parts.
compileComponentTheme('brand',[{component:'input',part:'label',style:{}}]);

import {Item, MetadataList} from '@coffeehc/xui-react/display';
export const record = <Item title="Order" description="Review" leading={<span/>} metadata={0} actions={<button>Open</button>} gap="text" align="end" wrap/>;
export const facts = <MetadataList orientation="vertical" gap="section" labelWidth="30%">
  <MetadataList.Entry label="Record">{record}</MetadataList.Entry>
</MetadataList>;
compileComponentTheme('records', [{component:'item',part:'actions',style:{gap:'var(--space-content-gap)'}},
  {component:'metadataList',part:'value',style:{color:'var(--foreground)'}}]);
// @ts-expect-error A read-only value isn't an Item part.
compileComponentTheme('records', [{component:'item',part:'value',style:{}}]);
// @ts-expect-error Read-only entry spacing is expressed with gap.
compileComponentTheme('records', [{component:'metadataList',part:'entry',size:'sm',style:{}}]);

compileComponentTheme('records', [
  {component:'dataTable',part:'cell',state:'selected',style:{fontWeight:600}},
  {component:'menu',part:'item',tone:'danger',state:'disabled',style:{opacity:0.5}},
  {component:'tabs',part:'tab',state:'selected',style:{textDecoration:'underline'}},
]);
// @ts-expect-error The popup itself has no item tone.
compileComponentTheme('records', [{component:'menu',part:'popup',tone:'danger',style:{}}]);
// @ts-expect-error The tab, not its list, owns the selection.
compileComponentTheme('records', [{component:'tabs',part:'list',state:'selected',style:{}}]);

import {DataTable,type DataTableSort,type DataTableSelection} from '@coffeehc/xui-react/data-table';
import type {DataTableSorting as RootSorting,ListItemProps as RootListItem,MenuRadioGroup as RootRadioGroup} from '@coffeehc/xui-react';
import {List,type ListProps} from '@coffeehc/xui-react/lists';
import {Menu,type MenuConfig,type MenuCheckboxItem} from '@coffeehc/xui-react/menu';
import {getDataTableSelectionState,setDataTableSelection} from '@coffeehc/xui-runtime/data-table';
const sort:DataTableSort={columnId:'name',direction:'ascending'};
const sorting:RootSorting={value:sort,onValueChange:next=>void next};
const selection:DataTableSelection<{id:number}>={value:[0,'offpage'],onValueChange:(ids,details)=>{void ids;void details.source;},selectAllLabel:'本页',rowLabel:row=>`选择 ${row.id}`};
export const configuredTable=<DataTable label="记录" rows={[{id:0}]} rowKey={row=>row.id} columns={[{id:'name',header:'名称',sortable:true,align:'end',headerAlign:'center',overflow:'ellipsis',cell:row=>row.id}]} sorting={sorting} selection={selection} columnOrder={['name']} columnVisibility={{name:true}}/>;
const listProps:ListProps={separators:false,gap:'text',padding:'content'},itemProps:RootListItem={selected:true,expanded:true};
export const configuredList=<List.Root {...listProps}><List.Item {...itemProps}><Item title={<List.Action>打开</List.Action>}/></List.Item></List.Root>;
const check:MenuCheckboxItem={kind:'checkbox',id:'show',label:'显示',actionId:'show',checked:false,description:'说明',shortcut:'显示'};
const radio:RootRadioGroup={kind:'radio-group',id:'order',value:null,items:[{kind:'radio',id:'one',value:'one',label:'一',actionId:'order'}]};
const menu:MenuConfig={items:[check,radio]};
export const configuredMenu=<Menu.View config={menu} trigger={<button>设置</button>} onAction={event=>{void event.checked;void event.value;}}/>;
getDataTableSelectionState([0,2],[0]);setDataTableSelection(['offpage',0],[2],true);
compileComponentTheme('records',[{component:'list',part:'item',state:'expanded',style:{color:'inherit'}},{component:'menu',part:'item',state:'checked',style:{fontWeight:600}}]);
// @ts-expect-error 排序方向只接受完整的原生 ARIA 方向名称。
const invalidSort:DataTableSort={columnId:'name',direction:'asc'};

import {DateRangeInput,type DateRangeLabels,type DateFieldProps} from '@coffeehc/xui-react/date-fields';
import {Calendar,type CalendarPresentationProps} from '@coffeehc/xui-react/calendar';
import {Resizable,type ResizableProps} from '@coffeehc/xui-react/panels';
import type {DateRangeLabels as RootDateLabels,CalendarPresentationProps as RootCalendarPresentation} from '@coffeehc/xui-react';
const dateLabels:Partial<DateRangeLabels>={unavailable:'Unavailable'},rootDateLabels:Partial<RootDateLabels>=dateLabels;
const dateField:DateFieldProps={label:'日期',fieldProps:{orientation:'horizontal',help:'日期说明',labelActions:<button>帮助</button>}};
const calendarPresentation:CalendarPresentationProps={controlSize:'sm',renderDay:day=><span>{day.date}</span>},rootCalendarPresentation:RootCalendarPresentation=calendarPresentation;
export const calendarConfig=<Calendar {...rootCalendarPresentation} today="2026-11-16"/>;
export const rangeConfig=<DateRangeInput label="期间" startName="from" endName="to" value={{start:null,end:null}} onValueChange={()=>{}} labels={rootDateLabels} weekStartsOn={0} today="2026-11-16" isDateDisabled={date=>date.endsWith('-01')} startFieldProps={dateField.fieldProps} calendarProps={{renderDay:day=>day.date}}/>;
const resizeProps:ResizableProps={label:'高度',first:'A',second:'B',orientation:'vertical',step:5,disabled:false};
export const resizeConfig=<Resizable {...resizeProps}/>;
compileComponentTheme('plan',[{component:'calendar',part:'day',state:'endpoint',size:'sm',style:{fontWeight:600}},{component:'dateRange',part:'error',style:{color:'inherit'}},{component:'treeList',part:'row',state:'active',style:{color:'inherit'}},{component:'upload',part:'file',state:'invalid',style:{color:'inherit'}},{component:'resizable',part:'handle',state:'disabled',style:{color:'inherit'}}]);
// @ts-expect-error 月标题不承载日期端点状态。
compileComponentTheme('plan',[{component:'calendar',part:'month',state:'endpoint',style:{}}]);


import {Checkbox,SelectableCard} from '@coffeehc/xui-react/forms';
import {CheckboxGroup,RadioGroup} from '@coffeehc/xui-react/choice-group';
import {NumberInput} from '@coffeehc/xui-react/text-inputs';
import {Slider} from '@coffeehc/xui-react/slider';
export const choiceConfig=<Checkbox label="邮件" description={0} rootProps={{className:'host'}} controlSize="sm"/>;
export const cardConfig=<SelectableCard type="radio" label="策略" description="说明"/>;
export const groupConfig=<CheckboxGroup legend="渠道" options={[{key:'email',label:'邮件'}]} value={[]} onValueChange={()=>{}} requiredMessage="请选择" unknownSelection={keys=>keys.join(',')} orientation="vertical" controlSize="sm" renderLabel={option=><b>{option.label}</b>} renderDescription={()=>0}/>;
export const radioConfig=<RadioGroup legend="策略" options={[]} value={null} onValueChange={()=>{}}/>;
export const numberConfig=<NumberInput value={4} onValueChange={()=>{}} controlSize="sm" prefix={<span>最多</span>} suffix="个" hideSteppers rootProps={{className:'root'}} controlProps={{className:'input'}}/>;
export const sliderConfig=<Slider.Root<number[]> value={[2,8]} onValueChange={next=>next.map(Number)} controlSize="sm"><Slider.Control><Slider.Thumb index={0}/><Slider.Thumb index={1}/></Slider.Control></Slider.Root>;
compileComponentTheme('choices',[{component:'checkbox',part:'label',state:'mixed',style:{fontWeight:600}},{component:'radioGroup',part:'options',size:'sm',style:{color:'inherit'}}]);
// @ts-expect-error 单选不表达半选。
compileComponentTheme('choices',[{component:'radio',part:'control',state:'mixed',style:{}}]);

import {Alert,LoadingState,ErrorState,Progress} from '@coffeehc/xui-react/feedback';
import {Result} from '@coffeehc/xui-react/content-display';
import {Stepper,Pagination,type StepperStatus,type PaginationLabels} from '@coffeehc/xui-react/navigation';
export const feedbackConfig=<Alert heading={0} icon={0} actions={<button>操作</button>} controlSize="sm" title="原生提示">正文</Alert>;
export const loadingConfig=<LoadingState controlSize="sm" icon={null}>加载中</LoadingState>;
export const errorConfig=<ErrorState title="失败" icon={0} actions={0} onRetry={()=>{}} controlSize="lg"/>;
export const progressConfig=<Progress value={2} max={8} controlSize="sm"/>;
export const resultConfig=<Result title="结果" description={0} actions={0} controlSize="lg" className="host" ref={React.createRef<HTMLElement>()}/>;
const stepStatus:StepperStatus='error',pageLabels:Partial<PaginationLabels>={page:page=>`第 ${page} 页`};
export const stepperConfig=<Stepper current="first" steps={[{id:'first',label:'第一步',status:stepStatus,description:0}]} onStepChange={()=>{}} orientation="vertical"/>;
export const pageConfig=<Pagination page={2} pageCount={8} labels={pageLabels} onPageChange={()=>{}} showPages showJumper showBoundaryButtons renderSummary={state=>state.page} controlSize="sm" ref={React.createRef<HTMLElement>()}/>;
compileComponentTheme('workflow',[{component:'progress',part:'root',state:'indeterminate',style:{opacity:0.5}},{component:'stepper',part:'label',state:'current',status:'error',style:{fontWeight:600}}]);
// @ts-expect-error 页码容器不表示当前页。
compileComponentTheme('workflow',[{component:'pagination',part:'root',state:'current',style:{}}]);
// @ts-expect-error 状态只属于具体步骤。
compileComponentTheme('workflow',[{component:'stepper',part:'root',status:'error',style:{}}]);
