import {RecordAssignment} from './record-assignment.js';
import * as React from 'react';
import {Button} from '@coffeehc/xui-react/button';
import {Field,Fieldset,FormLayout,Input,InputGroup,SimpleSelect,Checkbox} from '@coffeehc/xui-react/forms';
import {ControlSizeProvider,Container,PageHeader,Stack,Toolbar} from '@coffeehc/xui-react/layout';
import {QueryField,QueryForm} from '@coffeehc/xui-react/search-toolbar';
import {RecordCollection} from './record-collection.js';
import {Badge,ErrorState,Spinner,useResource} from '@coffeehc/xui-react/feedback';
import {MetadataList,Typography} from '@coffeehc/xui-react/display';
import {Disclosure} from '@coffeehc/xui-react/navigation';
import {Sheet} from '@coffeehc/xui-react/sheet';
import {Tokenizer,type TokenizerOption} from '@coffeehc/xui-react/tokenizer';
import {KeyValueEditor,type KeyValueEntry} from '@coffeehc/xui-react/key-value-editor';
import {JsonEditor} from '@coffeehc/xui-react/json-editor';
import {createResource} from '@coffeehc/xui-runtime/loading';

type RecordValue={id:string;name:string;status:string;reviewers:string[];parameters:KeyValueEntry[];json:string};
const members=[{value:'lin',label:'林澄'},{value:'chen',label:'陈可'},{value:'sun',label:'孙杉'}];
const initial:RecordValue[]=[
  {id:'CFG-01',name:'日报规则',status:'active',reviewers:['lin','former'],parameters:[{id:'path',key:'PATH',value:'/daily'}],json:'{"channel":"daily","retry":2}'},
  {id:'CFG-02',name:'周报规则',status:'paused',reviewers:['chen'],parameters:[{id:'path',key:'PATH',value:'/weekly'}],json:'{"channel":"weekly"}'},
  {id:'CFG-03',name:'月报规则',status:'active',reviewers:['sun'],parameters:[{id:'path',key:'PATH',value:'/monthly'}],json:'{"channel":"monthly"}'},
  {id:'CFG-04',name:'归档规则',status:'archived',reviewers:[],parameters:[{id:'path',key:'PATH',value:'/archive'}],json:'{"channel":"archive"}'},
];
const statusName=(value:string)=>value==='active'?'启用':'暂停';
const memberName=(value:string)=>members.find(item=>item.value===value)?.label??`原成员（${value}）`;

/** 内存异步流程复用 Resource 的取消与迟到结果隔离，演示数据不落盘。 */
function pause(signal:AbortSignal){return new Promise<void>((resolve,reject)=>{
  const abort=()=>{clearTimeout(timer);reject(new DOMException('Cancelled','AbortError'));};
  const timer=setTimeout(()=>{signal.removeEventListener('abort',abort);resolve();},80);
  if(signal.aborted)abort();else signal.addEventListener('abort',abort,{once:true});
});}

export function FormWorkbench(){
  const [records,setRecords]=React.useState(initial),[query,setQuery]=React.useState(''),[status,setStatus]=React.useState('all');
  const [applied,setApplied]=React.useState<{name:string;status:string}|null>(null),[reads,setReads]=React.useState(0),[help,setHelp]=React.useState(false);
  const [record,setRecord]=React.useState<RecordValue|null>(null),[editing,setEditing]=React.useState(false),[draft,setDraft]=React.useState<RecordValue|null>(null);
  const [advanced,setAdvanced]=React.useState(false);
  const advancedRoot=React.useRef<HTMLDivElement>(null),invalidFrame=React.useRef(false);
  const [locked,setLocked]=React.useState(false),[pickerOpen,setPickerOpen]=React.useState(false),[search,setSearch]=React.useState('');
  const [saveError,setSaveError]=React.useState(''),[savedForm,setSavedForm]=React.useState('');
  const returnTo=React.useRef<()=>HTMLButtonElement|null>(()=>null),queryInput=React.useRef<HTMLInputElement>(null),nameInput=React.useRef<HTMLInputElement>(null),reviewerInput=React.useRef<HTMLInputElement>(null);
  const failedCandidates=React.useRef(false),failedSave=React.useRef(false);
  const candidates=React.useMemo(()=>createResource<TokenizerOption[]>({timeoutMs:2000,loader:async(key,signal)=>{
    await pause(signal);if(!failedCandidates.current){failedCandidates.current=true;throw new Error('候选服务暂不可用');}
    return members.filter(item=>item.label.includes(key)||item.value.includes(key));
  }}),[]);
  const save=React.useMemo(()=>createResource<RecordValue>({timeoutMs:2000,loader:async(key,signal)=>{
    await pause(signal);if(!failedSave.current){failedSave.current=true;throw new Error('记录名称需要复核');}
    return JSON.parse(key) as RecordValue;
  }}),[]);
  const options=useResource(candidates),saving=useResource(save);
  const currentCandidates=options.key===search,candidateLoading=pickerOpen&&(options.busy||!currentCandidates||options.status==='idle');
  React.useEffect(()=>()=>{candidates.destroy();save.destroy();},[candidates,save]);
  React.useEffect(()=>{if(pickerOpen)void candidates.load(search);else candidates.cancel();},[pickerOpen,search,candidates]);
  React.useEffect(()=>{
    if(saving.status==='error'){setSaveError('保存失败，名称需要复核。草稿已保留。');requestAnimationFrame(()=>nameInput.current?.focus());}
    if(saving.status==='ready'&&saving.value){
      const value=saving.value;setRecords(current=>current.map(item=>item.id===value.id?value:item));setRecord(null);setEditing(false);
    }
  },[saving.status,saving.value]);
  const rows=applied?records.filter(item=>item.name.includes(applied.name)&&(applied.status==='all'||item.status===applied.status)):[];
  const open=(id:string,focus:()=>HTMLButtonElement|null)=>{returnTo.current=focus;setRecord(records.find(item=>item.id===id)??null);setEditing(false);setSaveError('');};
  const edit=(part:Partial<RecordValue>)=>{setDraft(current=>current?{...current,...part}:null);setSaveError('');};
  const close=()=>{if(saving.busy)return;setPickerOpen(false);setRecord(null);setEditing(false);};
  const beginEdit=()=>{setDraft(structuredClone(record!));setEditing(true);setSearch('');setLocked(false);setAdvanced(false);setSaveError('');};
  return <Container><Stack paddingInline="section" paddingBlock="section">
    <PageHeader title="记录配置工作台"/>
    <ControlSizeProvider size="sm"><QueryForm label="记录查询" onSubmit={event=>{event.preventDefault();setApplied({name:query,status});setReads(value=>value+1);}}
      fields={<><QueryField label="按名称查询" width="primary" help={help?'输入名称的一部分，点击查询后更新结果。':undefined}
        labelActions={<Button variant="text" size="xs" onClick={()=>setHelp(value=>!value)} aria-expanded={help}>查询说明</Button>}>
        <InputGroup.Root><InputGroup.Addon>名称</InputGroup.Addon><Input ref={queryInput} name="query" value={query} onChange={event=>setQuery(event.target.value)}/>
          <InputGroup.Button aria-label="清空名称" disabled={!query} onClick={()=>{setQuery('');queryInput.current?.focus();}}>×</InputGroup.Button></InputGroup.Root>
      </QueryField><QueryField label="记录状态" width="compact"><SimpleSelect value={status} onChange={event=>setStatus(event.target.value)}
        renderOption={option=><Stack gap="text"><strong>{option.label}</strong><Typography.Text tone="muted">{option.value==='all'?'包含全部记录':option.value==='active'?'规则可以执行':'保留配置，暂不执行'}</Typography.Text></Stack>}
        renderValue={selected=>selected.map(item=>item.label).join('、')}>
        <option value="all">全部状态</option><option value="active">启用</option><option value="paused">暂停</option>
      </SimpleSelect></QueryField></>}
      actions={<Button type="submit">查询记录</Button>} summary={applied?`已查询：${applied.name||'全部名称'} · ${applied.status==='all'?'全部状态':statusName(applied.status)}`:undefined}/></ControlSizeProvider>
    <Typography.Text>列表读取 <output aria-label="列表读取次数">{reads}</output> 次</Typography.Text>
    <RecordCollection rows={rows} queried={!!applied} queryKey={JSON.stringify(applied)} onOpen={open} onRead={()=>setReads(value=>value+1)}
      onPause={ids=>setRecords(current=>current.map(item=>ids.includes(item.id)?{...item,status:'paused'}:item))}
      onDelete={id=>setRecords(current=>current.filter(item=>item.id!==id))}/>
    <output aria-label="最近保存载荷" style={{minInlineSize:0,overflowWrap:'anywhere'}}>{savedForm}</output>
    <Sheet.Root open={!!record} onOpenChange={next=>{if(!next)close();}}><Sheet.Content aria-label="记录详情" finalFocus={()=>returnTo.current()??queryInput.current}>
      <Sheet.Header><Sheet.Title>{editing?'编辑记录':record?.name}</Sheet.Title></Sheet.Header>
      <Sheet.Body>{record&&!editing?<Stack><MetadataList>
        <MetadataList.Entry label="编号">{record.id}</MetadataList.Entry><MetadataList.Entry label="状态">{statusName(record.status)}</MetadataList.Entry>
        <MetadataList.Entry label="复核成员">{record.reviewers.map(memberName).join('、')}</MetadataList.Entry>
      </MetadataList><Button onClick={beginEdit}>编辑配置</Button></Stack>:draft&&<form id="record-config" aria-label="编辑配置" onInvalidCapture={event=>{
        if(!advanced&&advancedRoot.current?.contains(event.target as Node)){event.preventDefault();setAdvanced(true);
          if(!invalidFrame.current){invalidFrame.current=true;const form=event.currentTarget;requestAnimationFrame(()=>{invalidFrame.current=false;if(form.isConnected)form.reportValidity();});}
        }
      }} onSubmit={event=>{
        event.preventDefault();if(saving.busy)return;const data=new FormData(event.currentTarget),payload:Record<string,FormDataEntryValue[]>=Object.create(null);data.forEach((value,key)=>(payload[key]??=[]).push(value));setSavedForm(JSON.stringify(payload));
        void save.load(JSON.stringify(draft));
      }}><Fieldset legend="记录字段" layout="stack" disabled={saving.busy}><FormLayout orientation="horizontal" labelWidth="var(--query-field-compact)" labelAlign="end"><Stack>
        <Field label="记录名称" required error={saveError||undefined}><Input ref={nameInput} name="record-name" required value={draft.name} onChange={event=>edit({name:event.target.value})}/></Field>
        <Field label="配置来源" help="来源由模板确定。"><SimpleSelect name="source" value="template" readOnly><option value="template">模板配置</option></SimpleSelect></Field>
        <Field label="执行状态"><SimpleSelect name="status" value={draft.status} onChange={event=>edit({status:event.target.value})} renderValue={selected=><Badge tone={selected[0]?.value==='active'?'success':'neutral'}>{selected[0]?.label}</Badge>}>
          <option value="active">启用</option><option value="paused">暂停</option></SimpleSelect></Field>
        <Field label="复核成员" controlId="record-reviewers" help="可以搜索成员，历史成员身份会保留。"><Tokenizer ref={reviewerInput} label="复核成员" name="reviewers" options={currentCandidates&&options.status==='ready'?options.value??[]:[]} value={draft.reviewers} onValueChange={reviewers=>edit({reviewers})}
          searchValue={search} onSearchValueChange={setSearch} open={pickerOpen} onOpenChange={setPickerOpen} filterOption={null} presentation="responsive" closeLabel="完成选择"
          disabled={saving.busy} loading={candidateLoading} loadingLabel="正在搜索成员…" emptyLabel="没有匹配成员" removeLabel={(_label,id)=>`移除 ${memberName(id)}`}
          renderToken={option=>memberName(option.value)} renderOption={option=><Stack gap="text"><strong>{option.label}</strong><Typography.Text tone="muted">成员编号 {option.value}</Typography.Text></Stack>}
          feedback={currentCandidates&&options.status==='error'?<ErrorState title="成员候选暂不可用" retryLabel="重试成员查询" onRetry={()=>{reviewerInput.current?.focus();void candidates.retry();}}/>:undefined}
          footer={<Typography.Text tone="muted">已选 {draft.reviewers.length} 人</Typography.Text>}/></Field>
        <RecordAssignment name={draft.name} reviewers={draft.reviewers} onReviewersChange={reviewers=>edit({reviewers})} disabled={saving.busy}/>
        <Disclosure title="高级配置" open={advanced} onOpenChange={setAdvanced}><Stack ref={advancedRoot}><FormLayout orientation="vertical" labelAlign="start"><Stack>
          <Checkbox label="锁定高级配置" checked={locked} onChange={event=>setLocked(event.target.checked)}/>
          <KeyValueEditor label="环境参数" name="parameters" value={draft.parameters} onValueChange={parameters=>edit({parameters})} createId={()=>crypto.randomUUID()} min={1} max={4} readOnly={locked}
            labels={{key:'参数名',value:'参数值',add:'添加参数',remove:index=>`移除参数 ${index+1}`,emptyKey:'请填写参数名',duplicateKey:'参数名不能重复'}}/>
          <JsonEditor label="扩展配置" name="configuration" value={draft.json} onValueChange={json=>edit({json})} readOnly={locked} rows={6} indent={4} formatLabel="整理配置" required fieldProps={{orientation:'vertical',labelAlign:'start',help:'使用标准 JSON 编辑扩展参数。'}}/>
        </Stack></FormLayout></Stack></Disclosure>
      </Stack></FormLayout></Fieldset></form>}
      </Sheet.Body><Sheet.Footer>{editing?<><Button type="submit" form="record-config" disabled={saving.busy} aria-busy={saving.busy}>{saving.busy&&<Spinner/>}保存配置</Button><Button variant="outline" disabled={saving.busy} onClick={close}>取消编辑</Button></>:<Button variant="outline" onClick={close}>关闭详情</Button>}</Sheet.Footer>
    </Sheet.Content></Sheet.Root>
  </Stack></Container>;
}
