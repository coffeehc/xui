import * as React from 'react';
import {AppShell,PageHeader,Stack,Toolbar,Grid,ThemeScope,compileComponentTheme,type ControlSize} from '@coffeehc/xui-react/layout';
import {Button} from '@coffeehc/xui-react/button';
import {Field,Textarea,Checkbox,SimpleSelect} from '@coffeehc/xui-react/forms';
import {Stepper,Pagination,type StepperStep} from '@coffeehc/xui-react/navigation';
import {Surface,Alert,Badge,StatusDot,Progress,LoadingState,EmptyState,ErrorState,DataRegion,Skeleton} from '@coffeehc/xui-react/feedback';
import {Result} from '@coffeehc/xui-react/content-display';
import {Typography,MetadataList} from '@coffeehc/xui-react/display';
const rows=Array.from({length:36},(_,index)=>({id:index+1,name:`批次 ${String(index+1).padStart(3,'0')}`}));
const css=compileComponentTheme('workflow-brand',[
 {component:'alert',part:'heading',tone:'warning',style:{textDecoration:'underline'}},
 {component:'badge',part:'root',tone:'success',style:{fontWeight:'var(--font-weight-heading)'}},
 {component:'errorState',part:'retryButton',style:{fontWeight:'var(--font-weight-heading)'}},
 {component:'stepper',part:'label',state:'current',style:{textDecoration:'underline'}},
 {component:'stepper',part:'status',status:'error',style:{fontWeight:'var(--font-weight-heading)'}},
 {component:'pagination',part:'page',state:'current',style:{textDecoration:'underline'}},
 {component:'progress',part:'root',style:{color:'var(--status-success-foreground)'}},
 {component:'result',part:'title',tone:'success',style:{color:'var(--status-success-foreground)'}},
]);
/** 请求和审核只在内存演示，组件只接收已确认的页码与步骤。 */
export function WorkflowWorkbench(){
 const [page,setPage]=React.useState(1),[data,setData]=React.useState<typeof rows>([]),[phase,setPhase]=React.useState<'idle'|'loading'|'error'|'ready'>('idle');
 const [empty,setEmpty]=React.useState(false),[appliedEmpty,setAppliedEmpty]=React.useState(false),[note,setNote]=React.useState(''),[step,setStep]=React.useState('read'),[reviewed,setReviewed]=React.useState(false),[reads,setReads]=React.useState(0);
 const [size,setSize]=React.useState<ControlSize>('sm'),[brand,setBrand]=React.useState(true),[vertical,setVertical]=React.useState(false);
 const resultRoot=React.useRef<HTMLElement>(null),previousReview=React.useRef(false);
 React.useLayoutEffect(()=>{if(reviewed&&!previousReview.current)resultRoot.current?.focus();previousReview.current=reviewed;},[reviewed]);
 const noteInput=React.useRef<HTMLTextAreaElement>(null),readButton=React.useRef<HTMLButtonElement>(null),queryInput=React.useRef<HTMLInputElement>(null);
 const pending=React.useRef({page:1,empty:false}),failOnce=React.useRef(true),timer=React.useRef<ReturnType<typeof setTimeout>|undefined>(undefined),generation=React.useRef(0);
 React.useEffect(()=>()=>{generation.current++;clearTimeout(timer.current);},[]);
 const read=(query:{page:number;empty:boolean})=>{
  pending.current=query;const version=++generation.current,fail=failOnce.current;failOnce.current=false;clearTimeout(timer.current);setPhase('loading');setReads(value=>value+1);setStep('read');
  timer.current=setTimeout(()=>{if(generation.current!==version)return;if(fail){setPhase('error');return;}setReviewed(false);setAppliedEmpty(query.empty);setPage(query.empty?1:query.page);setData(query.empty?[]:rows.slice((query.page-1)*3,query.page*3));setPhase('ready');},120);
 };
 const steps:StepperStep[]=[{id:'conditions',label:'核对条件',description:'选择需要读取的范围',status:'complete'},
  {id:'read',label:'读取批次',description:'失败后可显式重试',status:phase==='error'?'error':phase==='ready'?'complete':'pending'},
  {id:'review',label:'审核结果',description:'保留审核备注',status:reviewed?'complete':'pending',disabled:phase!=='ready'||!data.length}];
 const status=phase==='error'?'读取失败':phase==='loading'?'读取中':reviewed?'审核完成':phase==='ready'?'读取完成':'尚未读取';
 return <ThemeScope name={brand?'workflow-brand':'workflow-default'}><style>{css}</style><AppShell sidebar={null} pageHeader={<PageHeader title="批次审核工作台"/>} pageToolbar={<Toolbar aria-label="流程呈现配置"><Toolbar.Group>
  <Field label="控件尺寸"><SimpleSelect value={size} onChange={event=>setSize(event.target.value as ControlSize)}><option value="sm">小</option><option value="default">标准</option><option value="lg">大</option></SimpleSelect></Field>
  <Checkbox label="纵向步骤" checked={vertical} onChange={event=>setVertical(event.target.checked)}/><Checkbox label="自定义流程主题" checked={brand} onChange={event=>setBrand(event.target.checked)}/>
 </Toolbar.Group></Toolbar>}>
 <Stack paddingInline="section" paddingBlock="section">
  <Stepper aria-label="批次审核步骤" steps={steps} current={step} onStepChange={id=>{setStep(id);if(id==='review')noteInput.current?.focus();else if(id==='conditions')queryInput.current?.focus();else readButton.current?.focus();}} orientation={vertical?'vertical':'horizontal'} controlSize={size}/>
  <form aria-label="批次审核" onSubmit={event=>{event.preventDefault();if(phase!=='ready'||!data.length||reviewed)return;setReviewed(true);setStep('review');}}><Stack>
   <Toolbar><Checkbox ref={queryInput} label="返回空结果" checked={empty} disabled={phase==='loading'} onChange={event=>setEmpty(event.target.checked)}/><Button ref={readButton} onClick={()=>read({page:1,empty})} disabled={phase==='loading'}>读取批次</Button>
    <Badge controlSize={size} tone={phase==='error'?'error':phase==='ready'?'success':'neutral'}><StatusDot tone={phase==='error'?'error':phase==='ready'?'success':'neutral'}/>{status}</Badge>
    <Typography.Text>读取 <output aria-label="批次读取次数">{reads}</output> 次</Typography.Text>
   </Toolbar>
   <Grid minItemWidth="var(--layout-field-min)"><Surface controlSize={size} aria-label="批次记录"><DataRegion busy={phase==='loading'} feedbackLayout="flow" feedback={phase==='loading'?<LoadingState layout="inline">正在读取批次</LoadingState>:phase==='error'?<ErrorState title="批次读取失败" retryLabel="重试读取" onRetry={()=>read(pending.current)}>当前批次和审核备注保留。</ErrorState>:null}>
    {data.length>0?<ul aria-label="当前批次">{data.map(row=><li key={row.id}>{row.name}</li>)}</ul>:phase==='loading'?<Skeleton aria-label="批次占位"/>:phase==='error'?null:<EmptyState title={phase==='ready'?'没有匹配的批次':'尚未读取批次'} action={<Button onClick={()=>read({page:1,empty})}>重新读取</Button>}/>}
    <Pagination page={page} pageCount={appliedEmpty?1:12} onPageChange={next=>read({page:next,empty:appliedEmpty})} disabled={phase==='loading'} controlSize={size} showPages showBoundaryButtons showJumper labels={{previous:'上一页',next:'下一页',first:'首页',last:'末页',page:value=>`第 ${value} 页`,jump:'跳至页码',jumpSubmit:'跳页',jumpError:count=>`请输入 1 到 ${count} 的整数页码`}}/>
   </DataRegion></Surface>
   <Stack>
    <Field label="审核备注" required><Textarea ref={noteInput} name="note" value={note} onChange={event=>setNote(event.target.value)} required/></Field>
    {phase==='ready'&&data.length>0&&!reviewed&&<Alert heading="当前页待审核" tone="warning" controlSize={size} actions={<Button type="submit">完成审核</Button>}>共 {data.length} 个批次，需要填写审核备注。</Alert>}
    {phase==='loading'&&<Progress aria-label="批次读取进度" controlSize={size}/>}
    {reviewed&&<Result ref={resultRoot} tabIndex={-1} title="批次审核完成" tone="success" description={note} controlSize={size} actions={<Button onClick={()=>{setReviewed(false);setStep('read');}}>继续查看</Button>}/>}
    <MetadataList><MetadataList.Entry label="当前页">{page}</MetadataList.Entry><MetadataList.Entry label="审核数量">{reviewed?data.length:0}</MetadataList.Entry></MetadataList>
   </Stack></Grid>
  </Stack></form>
 </Stack></AppShell></ThemeScope>;
}
