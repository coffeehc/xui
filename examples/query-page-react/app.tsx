import * as React from 'react';
import {createRoot} from 'react-dom/client';
import {MenuLayout} from '@coffeehc/xui-react/menu-layout';
import {PageHeader,FormGrid,Stack,ThemeScope,compileComponentTheme} from '@coffeehc/xui-react/layout';
import {QueryForm,QueryField,FilterBuilder,invalidFilterField,type FilterField} from '@coffeehc/xui-react/search-toolbar';
import {Input,SimpleSelect} from '@coffeehc/xui-react/forms';
import {Button} from '@coffeehc/xui-react/button';
import {Typography,Icon,Item,MetadataList} from '@coffeehc/xui-react/display';
import {EmptyState,ErrorState,Badge,Spinner,useResource} from '@coffeehc/xui-react/feedback';
import {DataTable,type DataTableColumn} from '@coffeehc/xui-react/data-table';
import {DateTimePicker} from '@coffeehc/xui-react/date-time';
import {TableActions} from '@coffeehc/xui-react/table';
import {Dialog} from '@coffeehc/xui-react/dialog';
import {Tabs} from '@coffeehc/xui-react/tabs';
import {Sheet} from '@coffeehc/xui-react/sheet';
import {disposeXuiServices} from '@coffeehc/xui-runtime/bootstrap';
import {bootstrapBrowserExample} from '../shared/bootstrap-browser';
import {createQueryPageExample,initialQuery,validateQuery,queryStatus,queryLabels,readQuery,type MessageRecord} from '../shared/query-page-model';
import '@coffeehc/xui-theme/style.css';

bootstrapBrowserExample();
const owner=createQueryPageExample(),long=new URLSearchParams(location.search).has('long');
const structured=new URLSearchParams(location.search).has('conditions');
const fitActions=new URLSearchParams(location.search).has('fit-actions');
const filterFields:FilterField[]=[
  {id:'status',label:'消息状态',kind:'choices',options:[{value:'delivered',label:'已送达'},{value:'pending',label:'待处理'}]},
  {id:'time',label:'发送时间',kind:'range',inputType:'datetime-local'},
];
const searchIcon=<Icon><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="var(--icon-stroke-width)"><circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/></svg></Icon>;
const recipeName = new URLSearchParams(location.search).get('theme') === 'default' ? 'default-records' : 'records';
const recordStyle=compileComponentTheme('records',[
  {component:'dataTable',part:'row',state:'selected',style:{backgroundColor:'var(--interaction-selected)'}},
  {component:'item',part:'description',state:'selected',style:{color:'var(--interaction-selected-foreground)'}},
  {component:'tableActions',part:'inlineAction',style:{fontWeight:'var(--font-weight-heading)'}},
  {component:'tableActions',part:'overflowTrigger',style:{textDecorationLine:'underline'}},
  {component:'menu',part:'popup',style:{borderColor:'var(--action-primary)'}},
  {component:'menu',part:'item',tone:'danger',style:{fontWeight:'var(--font-weight-heading)'}},
  {component:'dialog',part:'title',style:{color:'var(--status-error-foreground)'}},
  {component:'sheet',part:'title',style:{color:'var(--action-primary)'}},
  {component:'tabs',part:'tab',state:'selected',style:{backgroundColor:'var(--interaction-selected)'}},
  {component:'item',part:'title',style:{fontWeight:'var(--font-weight-heading)'}},
  {component:'metadataList',part:'label',style:{color:'var(--muted-foreground)'}},
]);
const subject=(row:MessageRecord)=>row.subject+(long?'：来自研发团队跨区域信息整理与长期跟进任务的完整中文摘要':'');
const statusBadge=(row:MessageRecord)=><Badge tone={row.status==='delivered'?'success':'warning'}>{row.status==='delivered'?'已送达':'待处理'}</Badge>;
const recordKey=(row:MessageRecord)=>JSON.stringify([row.agent,row.id]);
function App(){
  const state=useResource(owner.resource),[draft,setDraft]=React.useState(initialQuery),[error,setError]=React.useState(''),[expanded,setExpanded]=React.useState(structured),[detail,setDetail]=React.useState<MessageRecord|null>(null);
  const [conditionError,setConditionError]=React.useState('');
  const [marked,setMarked]=React.useState<ReadonlySet<string>>(()=>new Set());
  const [removing,setRemoving]=React.useState<MessageRecord|null>(null);
  const input=React.useRef<HTMLInputElement>(null),returnTo=React.useRef<() => HTMLButtonElement|null>(()=>null);
  const openDetail=React.useCallback((row:MessageRecord,focus:()=>HTMLButtonElement|null)=>{returnTo.current=focus;setDetail(row);},[]);
  const applied=state.key?readQuery(state.key):null,value=state.value;
  const change=(key:Exclude<keyof typeof draft,'conditions'>,value:string)=>{setDraft(current=>({...current,[key]:value}));if(key==='agent')setError('');};
  const submit=(event:React.FormEvent)=>{event.preventDefault();if(owner.resource.getState().busy)return;const error=validateQuery(draft);setError(error);if(error){input.current?.focus();return;}const invalid=invalidFilterField(filterFields,draft.conditions??[]);
    if(invalid){setExpanded(true);setConditionError('请补全或修正'+(filterFields.find(field=>field.id===invalid)?.label??invalid));return;}
    void owner.submit(draft);};
  const columns=React.useMemo<readonly DataTableColumn<MessageRecord>[]>(()=>[
    {id:'subject',header:'消息摘要 / 编号',width:'24rem',cell:(row,context)=>
      <Item selected={context.selected} align="start" gap="text" title={<Button variant="link" onClick={event=>{const button=event.currentTarget;openDetail(row,()=>button);}}>{subject(row)}</Button>}
        description={<Typography.Code value={row.id}/>}/>},
    {id:'agent',header:'Agent ID',width:'12rem',cell:row=><Typography.Code value={row.agent}/>},
    {id:'status',header:'状态',width:'8rem',cell:statusBadge},
    {id:'time',header:'发送时间',width:'13rem',cell:row=><Typography.Code value={row.time.replace('T',' ')}/>},
    {id:'actions',header:'操作',width:'11rem',cell:(row,{selected})=>
      <TableActions overflow={{strategy:fitActions?'fit':'threshold',label:'更多',ariaLabel:`${row.id} 更多操作`}} items={[
        {id:'mark',label:selected?'已标记':'标记',disabled:selected,placement:'inline',
          onAction:()=>setMarked(current=>new Set(current).add(recordKey(row)))},
        {id:'details',label:'查看详情',placement:fitActions?'auto':'menu',onAction:focus=>openDetail(row,focus)},
        {id:'unmark',label:'移除标记',tone:'danger',placement:'menu',disabled:!selected,
          onAction:focus=>{returnTo.current=focus;setRemoving(row);}},
      ]}/>},
  ],[openDetail]);
  const query=<QueryForm label="消息查询条件" noValidate aria-busy={state.busy} onSubmit={submit} disclosure={{expanded,onExpandedChange:setExpanded}}
    fields={<><QueryField width="primary" label={long?'查询消息所属的发送方或接收方 Agent 唯一标识':'Agent ID'} required error={error||undefined} help={long?'保留完整标识；查询期间输入和焦点不会被替换或清空。':undefined}><Input ref={input} name="agent" placeholder="输入发送方或接收方 Agent ID" value={draft.agent} onChange={event=>change('agent',event.target.value)}/></QueryField>{!structured&&<QueryField width="compact" label={long?'待核对的消息处理状态':'消息状态'}><SimpleSelect name="status" value={draft.status} onChange={event=>change('status',event.target.value)}><option value="all">全部状态</option><option value="delivered">已送达</option><option value="pending">待处理</option></SimpleSelect></QueryField>}</>}
    actions={<><Button type="submit" disabled={state.busy} aria-busy={state.busy}>{state.busy&&<Spinner/>}查询消息</Button><Button variant="outline" onClick={()=>{setDraft(initialQuery);setError('');setConditionError('');input.current?.focus();}}>重置条件</Button></>}
    advancedLabel={structured?'组合筛选':'按日期筛选'} advanced={structured?<><FilterBuilder label="组合条件" fields={filterFields}
      value={draft.conditions??[]} presentation="responsive" onValueChange={conditions=>{setConditionError('');setDraft(current=>({...current,conditions}));}}/>
      {conditionError&&<p role="alert">{conditionError}</p>}</>:<FormGrid><DateTimePicker label="开始日期时间" value={draft.start||null} onValueChange={value=>change('start',value??'')}/><DateTimePicker label="结束日期时间" value={draft.end||null} onValueChange={value=>change('end',value??'')}/></FormGrid>}
    summary={applied&&structured?`已查询：${applied.agent} · ${applied.conditions?.length??0} 项条件`:applied?`已查询：${applied.agent} · ${applied.status==='all'?'全部状态':applied.status==='delivered'?'已送达':'待处理'}${applied.start||applied.end?` · ${applied.start||'不限起始'} 至 ${applied.end||'不限结束'}`:''}`:null}/>;
  return <ThemeScope name={recipeName}><style>{recordStyle}</style><MenuLayout title="消息中心" label="工作导航" items={[{id:'messages',label:'消息查询',href:'/query-page-react/',icon:'document'}]} activeId="messages" compactLabel="收起导航" expandLabel="展开导航" closeLabel="关闭导航" skipLabel="跳至主内容" scrollMode="document" pageHeader={<PageHeader title="消息查询"/>} pageToolbar={query}>
    <DataTable rowState={row=>({selected:marked.has(recordKey(row))})} label="消息查询结果" rows={value?.rows??[]} columns={columns} rowKey={row=>row.id} status={queryStatus(state)} hasValue={state.hasValue} labels={queryLabels} filtered={!!applied} onRetry={()=>void owner.resource.retry()}
      toolbar={applied?<QueryResultActions busy={state.busy} refresh={owner.refresh}/>:undefined}
      idleState={<EmptyState align="center" icon={searchIcon} title="输入 Agent ID 开始查询"/>}
      emptyState={<EmptyState align="center" icon={searchIcon} title="没有匹配的消息" action={<Button variant="outline" onClick={()=>input.current?.focus()}>修改查询条件</Button>}/>}
      errorState={<ErrorState title={state.hasValue?'刷新失败，保留上次查询结果':'查询未完成，请重试'} retryLabel="重试查询" onRetry={()=>void owner.resource.retry()} retryDisabled={state.busy}/>}
      pagination={value?{pageIndex:value.pageIndex,pageIndexOffset:0,pageSize:value.pageSize,total:value.total,pageSizeOptions:[5,10,20],onPageChange:page=>void owner.page(page),onPageSizeChange:size=>void owner.page(0,size)}:undefined}/>
  </MenuLayout>
    <Sheet.Root open={!!detail} onOpenChange={open=>{if(!open)setDetail(null);}}>
      <Sheet.Content aria-label="消息详情" finalFocus={()=>returnTo.current()??false}>
        <Sheet.Header><Sheet.Title>消息详情</Sheet.Title></Sheet.Header>
        <Sheet.Body>{detail&&<Tabs.Root defaultValue="record">
          <Tabs.List aria-label="详情内容">
            <Tabs.Tab value="record">记录信息</Tabs.Tab><Tabs.Tab value="delivery">投递状态</Tabs.Tab>
          </Tabs.List>
          <Tabs.Panel value="record"><Stack>
            <Item title={subject(detail)} metadata={statusBadge(detail)} gap="content"/>
            <MetadataList labelWidth="var(--layout-field-min)" gap="content">
              <MetadataList.Entry label="消息编号"><Typography.Code value={detail.id}/></MetadataList.Entry>
              <MetadataList.Entry label="Agent ID"><Typography.Code value={detail.agent}/></MetadataList.Entry>
              <MetadataList.Entry label="发送时间"><time dateTime={detail.time}>{detail.time.replace('T',' ')}</time></MetadataList.Entry>
            </MetadataList>
          </Stack></Tabs.Panel>
          <Tabs.Panel value="delivery"><MetadataList>
            <MetadataList.Entry label="消息编号">{detail.id}</MetadataList.Entry>
            <MetadataList.Entry label="投递状态">{statusBadge(detail)}</MetadataList.Entry>
          </MetadataList></Tabs.Panel>
        </Tabs.Root>}</Sheet.Body>
      </Sheet.Content>
    </Sheet.Root>
    <Dialog.Root open={!!removing} onOpenChange={open=>{if(!open)setRemoving(null);}}>
      <Dialog.Content finalFocus={()=>returnTo.current()??false}>
        <Dialog.Header><Dialog.Title>移除标记</Dialog.Title></Dialog.Header>
        <Dialog.Body><Dialog.Description>移除消息 {removing?.id} 的标记？</Dialog.Description></Dialog.Body>
        <Dialog.Footer><Dialog.Close render={<Button variant="outline"/>}>取消</Dialog.Close>
          <Button variant="destructive" onClick={()=>{
            if(removing)setMarked(current=>{const next=new Set(current);next.delete(recordKey(removing));return next;});
            setRemoving(null);
          }}>移除标记</Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Root>
  </ThemeScope>;
}
function QueryResultActions({busy,refresh}:{busy:boolean;refresh:()=>Promise<void>}){return <Button variant="outline" disabled={busy} aria-busy={busy} onClick={()=>void refresh()}>{busy&&<Spinner/>}刷新当前结果</Button>;}
const root=createRoot(document.getElementById('root')!);root.render(<App/>);
Object.assign(window,{queryDemo:owner});window.addEventListener('pagehide',()=>{root.unmount();owner.destroy();disposeXuiServices();},{once:true});
