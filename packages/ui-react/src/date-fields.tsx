import * as React from 'react';
import {parseCalendarDate} from '@coffeehc/xui-runtime/calendar';
import {Calendar,type CalendarProps} from './calendar.js';
import {Field,Fieldset,Input,type InputProps,type FieldProps,type FieldsetProps} from './forms.js';
import {Button} from './button.js';
import {Popover} from './popover.js';
import {compoundPart,ControlSizeProvider,useControlSize,type ControlSize} from './foundation.js';
import {isFirstInvalid} from './controlled-form.js';

/** 输入属性属于原生控件；fieldProps 仅配置外层字段的布局和标签操作。 */
export interface DateFieldProps extends Omit<InputProps,'type'|'children'> {
 label:string;error?:React.ReactNode;help?:React.ReactNode;
 fieldProps?:Omit<FieldProps,'children'|'label'|'error'|'controlId'|'required'>;
}
function TemporalField({label,error,help,fieldProps,type,...props}:DateFieldProps&{type:'date'|'time'}){
 return <Field {...fieldProps} label={label} controlId={props.id} required={props.required} help={help??fieldProps?.help} error={error}><Input {...props} type={type}/></Field>;
}
export function DateInput(props:DateFieldProps){return <TemporalField {...props} type="date"/>;}
export function TimeInput(props:DateFieldProps){return <TemporalField {...props} type="time"/>;}

/** 两端均为 ISO 公历日期，不表示时区或时间戳；草稿允许单端和倒置。 */
export interface DateRangeValue {start:string|null;end:string|null}
/** 文案独立于日期显示 locale；原有单项 label 属性优先于此集合。 */
export interface DateRangeLabels {
 start:string;end:string;clear:string;calendar:string;
 previousMonth:string;nextMonth:string;clearDate:string;
 reversed:string;unavailable:string;
}
const defaults:Readonly<DateRangeLabels>={start:'开始日期',end:'结束日期',clear:'清空范围',calendar:'选择日期范围',previousMonth:'上个月',nextMonth:'下个月',clearDate:'清空日期',reversed:'结束日期应晚于或等于开始日期',unavailable:'此日期不可选择'};
export interface DateRangeInputProps extends Omit<FieldsetProps,'legend'|'children'|'onChange'|'error'> {
 label:string;startName:string;endName:string;
 value:DateRangeValue;onValueChange:(range:DateRangeValue)=>void;
 startLabel?:string;endLabel?:string;clearLabel?:string;calendarLabel?:string;
 required?:boolean;readOnly?:boolean;error?:string;
 min?:string;max?:string;locale?:string;form?:string;
 /** 0 为周日，6 为周六；today 只定义初始日历浏览基准，不改变值。 */
 weekStartsOn?:number;today?:string;
 /** 与 min/max 合并，仅限制端点；不会自动删除范围内的日期或改写已有值。 */
 isDateDisabled?:(date:string)=>boolean;
 labels?:Partial<DateRangeLabels>;controlSize?:ControlSize;
 startFieldProps?:DateFieldProps['fieldProps'];endFieldProps?:DateFieldProps['fieldProps'];
 /** 仅开放呈现；日历值、禁用规则和变更仍由范围字段负责接线。 */
 calendarProps?:Pick<CalendarProps,'renderDay'|'className'|'style'>;
}
export function DateRangeInput({label,startName,endName,value,onValueChange,startLabel,endLabel,clearLabel,calendarLabel,
 min,max,required,disabled,readOnly,error,locale,form,weekStartsOn,today,isDateDisabled,labels:overrides,controlSize,
 startFieldProps,endFieldProps,calendarProps,...props}:DateRangeInputProps){
 const {start,end}=value;
 for(const date of [start,end,min,max,today])if(date!==null&&date!==undefined)parseCalendarDate(date);
 if(min&&max&&min>max)throw new RangeError('DateRange min exceeds max');
 if(weekStartsOn!==undefined&&(!Number.isInteger(weekStartsOn)||weekStartsOn<0||weekStartsOn>6))throw new RangeError('weekStartsOn must be 0..6');
 const labels={...defaults,...overrides},size=useControlSize(controlSize),errorId=React.useId();
 const startInput=React.useRef<HTMLInputElement>(null),endInput=React.useRef<HTMLInputElement>(null);
 const [open,setOpen]=React.useState(false),locked=!!disabled||!!readOnly;
 const unavailable=(date:string)=>!!(min&&date<min||max&&date>max||isDateDisabled?.(date));
 const reversed=!!(start&&end&&start>end),startBlocked=!!start&&unavailable(start),endBlocked=!!end&&unavailable(end);
 const message=error||(reversed?labels.reversed||defaults.reversed:startBlocked||endBlocked?labels.unavailable||defaults.unavailable:undefined);
 const startError=error||startBlocked?error||labels.unavailable||defaults.unavailable:reversed?labels.reversed||defaults.reversed:'',endError=error||endBlocked?error||labels.unavailable||defaults.unavailable:reversed?labels.reversed||defaults.reversed:'';
 React.useLayoutEffect(()=>{startInput.current?.setCustomValidity(startError);endInput.current?.setCustomValidity(endError);},[startError,endError]);
 React.useEffect(()=>{if(locked)setOpen(false);},[locked]);
 const part=(name:Parameters<typeof compoundPart<'dateRange'>>[1])=>({...compoundPart('dateRange',name),'data-control-size':size});
 const shared={form,disabled,readOnly,controlSize:size,'aria-invalid':!!message||undefined,'aria-describedby':message?errorId:undefined} as const;
 const change=(next:DateRangeValue)=>{if(!locked)onValueChange(next);};
 // 手动草稿可以倒置或仅填写一端；日历只接收它能表示的范围。
 const calendarValue={start,end:start&&!reversed?end:null};
 return <ControlSizeProvider size={size}><Fieldset {...props} {...part('root')} data-control-size={size} data-readonly={readOnly||undefined} data-invalid={!!message||undefined} layout={props.layout??'stack'} legend={label} disabled={disabled}>
  <div {...part('fields')} className="xui-range-fields">
   <DateInput {...shared} ref={startInput} fieldProps={startFieldProps} name={startName} label={startLabel??labels.start} required={required||!!end} min={min} max={end&&(!max||end<max)?end:max} value={start??''} onChange={event=>change({...value,start:event.target.value||null})}/>
   <DateInput {...shared} ref={endInput} fieldProps={endFieldProps} name={endName} label={endLabel??labels.end} required={required||!!start} max={max} min={start&&(!min||start>min)?start:min} value={end??''} onChange={event=>change({...value,end:event.target.value||null})}/>
  </div>
  {message&&<span {...part('error')} className="xui-error" id={errorId}>{message}</span>}
  {/* 原生 readonly 日期跳过约束校验，代理保留只读无效草稿的提交边界。 */}
  {readOnly&&<input className="xui-selector-value" aria-hidden="true" tabIndex={-1} form={form} disabled={disabled} required value={message||required&&(!start||!end)||!!start!==!!end?'':'ok'} onChange={()=>{}}
   onInvalid={event=>{event.preventDefault();if(isFirstInvalid(event.currentTarget))(startError||!start?startInput:endInput).current?.focus();}}/>}
  <div {...part('actions')} className="xui-toolbar"><Popover.Root open={open&&!locked} onOpenChange={next=>{if(!locked)setOpen(next);}}>
   <Popover.Trigger {...part('calendarTrigger')} disabled={locked} render={<Button variant="outline"/>}>{calendarLabel??labels.calendar}</Popover.Trigger>
   <Popover.Content aria-label={calendarLabel??labels.calendar}>
    <Calendar {...calendarProps} mode="range" locale={locale} weekStartsOn={weekStartsOn} today={today} value={calendarValue} defaultMonth={(start||end)?.slice(0,7)} disabled={locked}
     previousLabel={labels.previousMonth} nextLabel={labels.nextMonth} clearLabel={labels.clearDate} isDateDisabled={unavailable}
     onValueChange={next=>{if(next&&typeof next==='object')change(next);}}/>
   </Popover.Content>
  </Popover.Root><Button {...part('clearButton')} variant="text" disabled={locked||(!start&&!end)} onClick={()=>change({start:null,end:null})}>{clearLabel??labels.clear}</Button></div>
 </Fieldset></ControlSizeProvider>;
}
