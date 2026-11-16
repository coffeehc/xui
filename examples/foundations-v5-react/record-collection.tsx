import * as React from 'react';
import {Checkbox} from '@coffeehc/xui-react/forms';
import {getDataTableSelectionState,setDataTableSelection} from '@coffeehc/xui-runtime/data-table';
import {Button} from '@coffeehc/xui-react/button';
import {DataTable,TableSelectionToolbar,type DataTableColumn,type DataTableSort} from '@coffeehc/xui-react/data-table';
import {TableActions} from '@coffeehc/xui-react/table';
import {Menu,type MenuConfig} from '@coffeehc/xui-react/menu';
import {List} from '@coffeehc/xui-react/lists';
import {Item,Typography} from '@coffeehc/xui-react/display';
import {Badge,EmptyState,ErrorState,useResource} from '@coffeehc/xui-react/feedback';
import {Stack,Toolbar,ThemeScope,compileComponentTheme} from '@coffeehc/xui-react/layout';
import {AlertDialog} from '@coffeehc/xui-react/alert-dialog';
import {createResource} from '@coffeehc/xui-runtime/loading';

type RecordSummary={id:string;name:string;status:string};
interface RecordCollectionProps {
 rows:readonly RecordSummary[];queried:boolean;queryKey:string;
 onOpen:(id:string,returnFocus:()=>HTMLButtonElement|null)=>void;
 onPause:(ids:readonly string[])=>void;onDelete:(id:string)=>void;onRead:()=>void;
}
const statusName=(value:string)=>value==='active'?'启用':value==='archived'?'归档':'暂停';
const theme=compileComponentTheme('record-collection',[
 {component:'dataTable',part:'sortButton',state:'focus-visible',style:{color:'var(--action-primary)'}},
 {component:'dataTable',part:'cell',state:'selected',style:{color:'var(--interaction-selected-foreground)'}},
 {component:'list',part:'item',state:'selected',style:{borderRadius:'var(--radius-md)'}},
 {component:'menu',part:'description',style:{maxInlineSize:'18rem'}},
 {component:'menu',part:'shortcut',style:{color:'var(--muted-foreground)'}},
]);

/** 同一数据集合的视图偏好由页面拥有；内存操作只演示确认、部分失败与恢复。 */
export function RecordCollection({rows,queried,queryKey,onOpen,onPause,onDelete,onRead}:RecordCollectionProps){
 const [selected,setSelected]=React.useState<(string|number)[]>([]),[sort,setSort]=React.useState<DataTableSort|null>(null),[page,setPage]=React.useState(0);
 const [showId,setShowId]=React.useState(true),[order,setOrder]=React.useState('name-first'),[view,setView]=React.useState('table');
 const [deleting,setDeleting]=React.useState<string|null>(null),[batchFailed,setBatchFailed]=React.useState<string[]>([]);
 const returnTo=React.useRef<()=>HTMLButtonElement|null>(()=>null),batchButton=React.useRef<HTMLButtonElement>(null),refreshButton=React.useRef<HTMLButtonElement>(null);
 const read=React.useRef(onRead);read.current=onRead;
 const failedRefresh=React.useRef(false),failedBatch=React.useRef(false);
 const refresh=React.useMemo(()=>createResource<boolean>({timeoutMs:2000,loader:async(_key,signal)=>{
  read.current();await delay(signal);if(!failedRefresh.current){failedRefresh.current=true;throw Error('读取失败');}return true;
 }}),[]);
 const batch=React.useMemo(()=>createResource<{done:string[];failed:string[]}>({timeoutMs:2000,loader:async(key,signal)=>{
  await delay(signal);const ids=JSON.parse(key) as string[],failed=!failedBatch.current&&ids.includes('CFG-02')?['CFG-02']:[];failedBatch.current=true;
  return {done:ids.filter(id=>!failed.includes(id)),failed};
 }}),[]);
 const reading=useResource(refresh),writing=useResource(batch);
 React.useEffect(()=>()=>{refresh.destroy();batch.destroy();},[refresh,batch]);
 const consumed=React.useRef<unknown>(null);
 React.useEffect(()=>{
  if(writing.status!=='ready'||!writing.value||consumed.current===writing.value)return;
  consumed.current=writing.value;onPause(writing.value.done);setSelected(current=>current.filter(id=>!writing.value!.done.includes(String(id))));setBatchFailed(writing.value.failed);
  requestAnimationFrame(()=>(batchButton.current??refreshButton.current)?.focus());
 },[writing.status,writing.value,onPause]);
 // 查询范围变化重置页码，选择集合仍由显式 ID 保留；删除只清理已确认不存在的 ID。
 React.useEffect(()=>{setPage(0);refresh.cancel();},[queryKey,refresh]);
 const sorted=[...rows];if(sort)sorted.sort((a,b)=>{const left=a[sort.columnId as keyof RecordSummary],right=b[sort.columnId as keyof RecordSummary];return left.localeCompare(right,'zh-CN')*(sort.direction==='ascending'?1:-1);});
 const pageIndex=Math.min(page,Math.max(0,Math.ceil(sorted.length/2)-1)),visible=sorted.slice(pageIndex*2,pageIndex*2+2);
 const sameQuery=reading.key===queryKey,readingBusy=sameQuery&&reading.busy,readingError=sameQuery&&reading.status==='error';
 const busy=writing.busy||readingBusy;
 const pageKeys=visible.filter(row=>row.status!=='archived').map(row=>row.id),pageSelection=getDataTableSelectionState<string|number>(pageKeys,selected),all=React.useRef<HTMLInputElement>(null);
 React.useLayoutEffect(()=>{if(all.current)all.current.indeterminate=pageSelection.mixed;});
 const config:MenuConfig={items:[
  {kind:'checkbox',id:'show-id',label:'显示编号',description:'保留记录的技术标识列',shortcut:'编号',actionId:'show-id',checked:showId},
  {kind:'radio-group',id:'column-order',label:'列顺序',value:order,items:[
   {kind:'radio',id:'name-first',label:'记录列在前',value:'name-first',actionId:'order'},
   {kind:'radio',id:'status-first',label:'状态列在前',value:'status-first',actionId:'order'},
  ]},
 ]};
 const openButton=(row:RecordSummary)=><Button variant="link" disabled={busy||row.status==='archived'} data-record-open={row.id} onClick={event=>{const button=event.currentTarget;onOpen(row.id,()=>button.isConnected?button:null);}}>{row.name}</Button>;
 const actions=(row:RecordSummary)=><TableActions overflow={{label:'更多',ariaLabel:`更多操作 ${row.id}`,strategy:'fit'}} items={[
  {id:'detail',label:'查看详情',description:'查看并编辑当前记录的配置',shortcut:'详情',placement:'auto',disabled:busy||row.status==='archived',onAction:focus=>onOpen(row.id,focus)},
  {id:'delete',label:'删除记录',description:'确认后从当前集合移除',tone:'danger',placement:'menu',disabled:busy||row.status==='archived',onAction:focus=>{returnTo.current=focus;setDeleting(row.id);}},
 ]}/>;
 const columns:DataTableColumn<RecordSummary>[]=[
  {id:'name',header:'记录',width:'18rem',sortable:true,overflow:'wrap',cell:row=><Item title={openButton(row)} description={row.status==='archived'?'归档记录不可操作':'配置规则'} selected={selected.includes(row.id)}/>},
  {id:'status',header:'状态',width:'7rem',sortable:true,align:'center',cell:row=><Badge tone={row.status==='active'?'success':'neutral'}>{statusName(row.status)}</Badge>},
  {id:'id',header:'编号',width:'9rem',sortable:true,overflow:'nowrap',cell:row=><Typography.Code value={row.id}/>},
  {id:'actions',header:'操作',width:'clamp(7rem, 20vw, 12rem)',resize:false,cell:actions},
 ];
 const startBatch=(ids:readonly string[])=>{setBatchFailed([]);void batch.load(JSON.stringify(ids));};
 const toolbar=<Toolbar aria-label="记录视图配置"><Toolbar.Group>
  <Menu.View trigger={<Button variant="outline">列设置</Button>} config={config} onAction={event=>{if(event.actionId==='show-id')setShowId(event.checked!);if(event.actionId==='order')setOrder(event.value!);}}/>
  <Button variant="outline" aria-pressed={view==='list'} onClick={()=>setView(value=>value==='table'?'list':'table')}>{view==='table'?'切换为列表':'切换为表格'}</Button>
  <Button ref={refreshButton} variant="outline" disabled={!queried||busy} onClick={()=>void refresh.load(queryKey)}>刷新记录</Button>
 </Toolbar.Group></Toolbar>;
 const selection=<TableSelectionToolbar count={selected.length} summary={count=>`已选 ${count} 条`}>
  <Button ref={batchButton} disabled={busy||!selected.length} onClick={()=>startBatch(selected.map(String))}>暂停所选记录</Button>
  <Button variant="outline" disabled={busy} onClick={()=>{refreshButton.current?.focus();setSelected([]);setBatchFailed([]);}}>清除选择</Button>
 </TableSelectionToolbar>;
 return <ThemeScope name="record-collection"><style>{theme}</style><Stack>
  {toolbar}{selection}
  {batchFailed.length>0&&<ErrorState title={`部分失败：${batchFailed.join('、')}，其他记录已更新`} retryLabel="重试失败记录" onRetry={()=>{batchButton.current?.focus();startBatch(batchFailed);}}/>}
  {writing.status==='error'&&<ErrorState title="批量操作失败，选择已保留" retryLabel="重试批量操作" onRetry={()=>void batch.retry()}/>}
  {view==='table'?<DataTable label="配置记录" rows={visible} columns={columns} rowKey={row=>row.id} status={!queried?'idle':readingBusy?'refreshing':readingError?'error':'ready'} hasValue={queried} disabled={writing.busy}
   columnOrder={order==='status-first'?['status','name']:[]} columnVisibility={{id:showId}} columnSizing={{}}
   sorting={{value:sort,onValueChange:next=>{setSort(next);setPage(0);}}}
   selection={{value:selected,onValueChange:setSelected,rowLabel:row=>`选择 ${row.id}`,selectAllLabel:'选择当前页',isRowSelectable:row=>row.status!=='archived'}}
   onRetry={()=>{refreshButton.current?.focus();void refresh.retry();}}
   pagination={queried?{pageIndex,pageIndexOffset:0,pageSize:2,total:rows.length,onPageChange:setPage}:undefined}
   labels={{loading:'正在读取',empty:'没有匹配记录',error:'刷新失败，原记录已保留',retry:'重试刷新',refreshing:'正在刷新',idle:'点击查询开始',pagination:'记录分页',next:'下一页',previous:'上一页',pageSize:'每页条数',count:({rowCount,total})=>`${rowCount} 条 / 共 ${total} 条`}}/>
  :<><Checkbox ref={all} label="选择当前页" checked={pageSelection.all} disabled={busy||!pageKeys.length} onChange={event=>setSelected(setDataTableSelection(selected,pageKeys,event.target.checked))}/><List.Root aria-label="配置记录列表" gap="text" separators padding="control">{visible.map(row=><List.Item key={row.id} selected={selected.includes(row.id)} disabled={busy||row.status==='archived'} expanded={false}>
    <Item leading={<Checkbox label={null} aria-label={`选择 ${row.id}`} checked={selected.includes(row.id)} disabled={busy||row.status==='archived'} onChange={event=>setSelected(setDataTableSelection(selected,[row.id],event.target.checked))}/>} title={<List.Action data-record-open={row.id} onClick={event=>{const button=event.currentTarget;onOpen(row.id,()=>button.isConnected?button:null);}}>{row.name}</List.Action>} selected={selected.includes(row.id)} description={row.id} metadata={<Badge>{statusName(row.status)}</Badge>} actions={actions(row)}/>
   </List.Item>)}</List.Root>{!visible.length&&<EmptyState title={queried?'没有匹配记录':'点击查询开始'}/>}<Toolbar aria-label="列表分页"><Button variant="outline" disabled={!pageIndex} onClick={()=>setPage(value=>value-1)}>上一页</Button><Button variant="outline" disabled={(pageIndex+1)*2>=rows.length} onClick={()=>setPage(value=>value+1)}>下一页</Button></Toolbar>
   {readingError&&<ErrorState title="刷新失败，原记录已保留" retryLabel="重试刷新" onRetry={()=>{refreshButton.current?.focus();void refresh.retry();}}/>}</>}
  <AlertDialog.Root open={!!deleting} onOpenChange={open=>{if(!open)setDeleting(null);}}><AlertDialog.Content finalFocus={()=>returnTo.current()?.isConnected?returnTo.current():refreshButton.current}>
   <AlertDialog.Title>删除记录 {deleting}</AlertDialog.Title><AlertDialog.Description>确认移除这条演示记录及其选择状态。</AlertDialog.Description><AlertDialog.Footer>
    <Button tone="danger" onClick={()=>{const id=deleting!;onDelete(id);setSelected(current=>current.filter(key=>key!==id));setBatchFailed(current=>current.filter(key=>key!==id));setDeleting(null);}}>确认删除</Button><Button variant="outline" onClick={()=>setDeleting(null)}>取消删除</Button>
   </AlertDialog.Footer></AlertDialog.Content></AlertDialog.Root>
 </Stack></ThemeScope>;
}
function delay(signal:AbortSignal){return new Promise<void>((resolve,reject)=>{const abort=()=>{clearTimeout(timer);reject(new DOMException('Cancelled','AbortError'));},timer=setTimeout(()=>{signal.removeEventListener('abort',abort);resolve();},120);if(signal.aborted)abort();else signal.addEventListener('abort',abort,{once:true});});}
