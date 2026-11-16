import * as React from 'react';
import {AppShell,PageHeader,Toolbar,Stack,ThemeScope,compileComponentTheme} from '@coffeehc/xui-react/layout';
import {Button} from '@coffeehc/xui-react/button';
import {Field,Checkbox,SimpleSelect} from '@coffeehc/xui-react/forms';
import {DateRangeInput,type DateRangeValue} from '@coffeehc/xui-react/date-fields';
import {Resizable} from '@coffeehc/xui-react/panels';
import {TreeList} from '@coffeehc/xui-react/tree-list';
import {Upload} from '@coffeehc/xui-react/upload';
import {MetadataList,Typography,CodeBlock} from '@coffeehc/xui-react/display';
import {createUploadController,type UploadService,type UploadRequestOptions} from '@coffeehc/xui-runtime/upload';
import {parseCalendarDate} from '@coffeehc/xui-runtime/calendar';
import {PlanPreferences,type PlanPreferencesValue} from './plan-preferences.js';
import type {ControlSize} from '@coffeehc/xui-react/layout';

const targets=[{id:'regions',label:'业务区域',children:[{id:'east',label:'华东区'},{id:'north',label:'华北区'}]}];
const theme=compileComponentTheme('plan-brand',[
 {component:'calendar',part:'day',state:'endpoint',style:{textDecoration:'underline'}},
 {component:'dateRange',part:'error',style:{fontWeight:'var(--font-weight-heading)'}},
 {component:'treeList',part:'row',state:'selected',style:{borderRadius:'var(--radius-md)'}},
 {component:'treeList',part:'row',state:'active',style:{textDecoration:'underline'}},
 {component:'upload',part:'status',style:{fontWeight:'var(--font-weight-heading)'}},
 {component:'upload',part:'file',state:'invalid',style:{borderColor:'var(--status-error-foreground)'}},
 {component:'resizable',part:'handle',state:'pressed',style:{backgroundColor:'var(--interaction-selected)'}},
 ...(['checkbox','radio','switch','selectableCard'] as const).map(component=>({component,part:'label' as const,state:'checked' as const,style:{fontWeight:'var(--font-weight-heading)'}})),
 {component:'checkbox',part:'label',state:'mixed',style:{textDecoration:'underline'}},
 {component:'checkboxGroup',part:'unknown',style:{color:'var(--status-warning-foreground)'}},
 {component:'radioGroup',part:'options',size:'sm',style:{gap:'var(--space-text-gap)'}},
 {component:'numberInput',part:'input',size:'sm',style:{fontWeight:'var(--font-weight-heading)'}},
 {component:'slider',part:'thumb',style:{borderColor:'var(--interaction-focus)'}},
]);
const blockedDate=(date:string)=>[0,6].includes(parseCalendarDate(date).getUTCDay());

/** 演示只在内存中返回附件确认；不访问网络或持久化文件。 */
export function PlanWorkbench(){
 const [range,setRange]=React.useState<DateRangeValue>({start:'2026-11-16',end:'2026-11-20'}),[target,setTarget]=React.useState('east'),[expanded,setExpanded]=React.useState(['regions']);
 // 初始窄屏使用上下排列，给原生日期完整阅读宽度；后续方向由用户明确选择。
 const [orientation,setOrientation]=React.useState<'horizontal'|'vertical'>(()=>typeof window!=='undefined'&&window.matchMedia('(max-width: 40rem)').matches?'vertical':'horizontal'),[ratio,setRatio]=React.useState(50),[step,setStep]=React.useState(5),[locked,setLocked]=React.useState(false),[readOnly,setReadOnly]=React.useState(false),[brand,setBrand]=React.useState(true),[sunday,setSunday]=React.useState(false),[saved,setSaved]=React.useState('');
 const [requests,setRequests]=React.useState(0),[size,setSize]=React.useState<ControlSize>('sm');
 const [preferences,setPreferences]=React.useState<PlanPreferencesValue>({channels:['email'],strategy:'balanced',enabled:true,keepFailed:true,reviewed:false,concurrency:4});
 const owner=React.useMemo(()=>{
  const service:UploadService={async request<T>(_path:string,file:File,options?:UploadRequestOptions<T>){
   setRequests(count=>count+1);
   await new Promise<void>((resolve,reject)=>{const abort=()=>{clearTimeout(timer);reject(new DOMException('Cancelled','AbortError'));},timer=setTimeout(()=>{options?.signal?.removeEventListener('abort',abort);resolve();},100);if(options?.signal?.aborted)abort();else options?.signal?.addEventListener('abort',abort,{once:true});});
   return {payload:{name:file.name} as T,status:200,headers:{contentType:null,contentDisposition:null,contentLength:null}};
  }};
  return createUploadController<{name:string}>({path:'/example/attachments',service,multiple:true,accept:'.txt',maxFiles:3,maxFileSize:4096});
 },[]);
 React.useEffect(()=>()=>owner.destroy(),[owner]);
 const attachments=React.useSyncExternalStore(owner.subscribe,owner.getState,owner.getState);
 const pending=attachments.files.some(file=>file.status!=='success');
 const toolbar=<Toolbar aria-label="工作区配置"><Toolbar.Group>
  <Field label="分栏方向"><SimpleSelect value={orientation} onChange={event=>setOrientation(event.target.value as typeof orientation)}><option value="horizontal">左右排列</option><option value="vertical">上下排列</option></SimpleSelect></Field>
  <Field label="调整步长"><SimpleSelect value={step} onChange={event=>setStep(Number(event.target.value))}><option value={1}>1%</option><option value={5}>5%</option></SimpleSelect></Field>
  <Field label="偏好控件尺寸"><SimpleSelect value={size} onChange={event=>setSize(event.target.value as ControlSize)}><option value="sm">小</option><option value="default">标准</option><option value="lg">大</option></SimpleSelect></Field>
  <Checkbox label="锁定分隔条" checked={locked} onChange={event=>setLocked(event.target.checked)}/>
  <Checkbox label="日期与附件只读" checked={readOnly} onChange={event=>setReadOnly(event.target.checked)}/>
  <Checkbox label="周日起始" checked={sunday} onChange={event=>setSunday(event.target.checked)}/>
  <Checkbox label="自定义组件主题" checked={brand} onChange={event=>setBrand(event.target.checked)}/>
 </Toolbar.Group></Toolbar>;
 return <ThemeScope name={brand?'plan-brand':'plan-default'}><style>{theme}</style><AppShell sidebar={null} scrollMode="workspace" pageHeader={<PageHeader title="计划配置工作台"/>} pageToolbar={toolbar}
  pageFooter={<Toolbar><Button type="submit" form="plan-config" disabled={pending}>保存计划</Button><Typography.Text>附件请求 <output aria-label="附件请求次数">{requests}</output> 次</Typography.Text><Typography.Text>条件面板 <output aria-label="条件面板比例">{Math.round(ratio)}</output>%</Typography.Text></Toolbar>}>
  <Resizable label="调整计划条件与预览" orientation={orientation} value={ratio} onValueChange={setRatio} min={25} max={75} step={step} disabled={locked} style={{blockSize:'100%'}}
   first={<Stack paddingInline="content" paddingBlock="content"><Typography.Heading level={2}>计划条件</Typography.Heading><form id="plan-config" aria-label="计划条件" onSubmit={event=>{
    event.preventDefault();const data=new FormData(event.currentTarget);setSaved(JSON.stringify({start:data.get('from'),end:data.get('to'),target,preferences,attachments:attachments.files.map(file=>file.file.name)},null,2));
   }}><Stack>
    <DateRangeInput label="生效日期范围" startName="from" endName="to" value={range} onValueChange={setRange} min="2026-11-01" max="2026-12-31" today="2026-11-16" weekStartsOn={sunday?0:1} locale="en-US" isDateDisabled={blockedDate} readOnly={readOnly} required controlSize="sm"
     labels={{start:'生效日',end:'截止日',calendar:'选择生效范围',clear:'清空生效范围',unavailable:'请选择工作日',reversed:'截止日不能早于生效日'}}
     startFieldProps={{orientation:'vertical',help:'两端需为工作日。'}} calendarProps={{renderDay:day=><span>{Number(day.date.slice(-2))}{day.date.endsWith('-18')&&<span aria-hidden="true"> ·</span>}</span>}}/>
    <TreeList label="计划区域" items={targets} selectedId={target} onSelect={setTarget} expandedIds={expanded} onExpandedChange={setExpanded}/>
    <PlanPreferences value={preferences} onChange={setPreferences} size={size}/>
   </Stack></form></Stack>}
   second={<Stack paddingInline="content" paddingBlock="content"><Typography.Heading level={2}>计划预览</Typography.Heading><MetadataList>
    <MetadataList.Entry label="生效日">{range.start??'未设置'}</MetadataList.Entry><MetadataList.Entry label="截止日">{range.end??'未设置'}</MetadataList.Entry>
    <MetadataList.Entry label="并发任务">{preferences.concurrency??'未设置'}</MetadataList.Entry>
    <MetadataList.Entry label="区域">{target==='east'?'华东区':target==='north'?'华北区':'业务区域'}</MetadataList.Entry>
   </MetadataList><Upload controller={owner} label="计划附件" description="附件确认后可以保存计划。" readOnly={readOnly} renderResult={file=><Typography.Text>已确认 {file.response.payload.name}</Typography.Text>}/>
    {saved&&<CodeBlock aria-label="已保存计划" value={saved}/>}</Stack>}/>
 </AppShell></ThemeScope>;
}
