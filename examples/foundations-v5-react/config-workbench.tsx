import * as React from 'react';
import {Button} from '@coffeehc/xui-react/button';
import {DiffViewer} from '@coffeehc/xui-react/diff-viewer';
import {FormRepeater} from '@coffeehc/xui-react/form-repeater';
import {JsonEditor} from '@coffeehc/xui-react/json-editor';
import {KeyValueEditor} from '@coffeehc/xui-react/key-value-editor';
import {Input} from '@coffeehc/xui-react/forms';
import {Barcode} from '@coffeehc/xui-react/barcode';
import {QRCode} from '@coffeehc/xui-react/qr-code';
import {Container, Grid, PageHeader, Stack, Toolbar} from '@coffeehc/xui-react/layout';
import {Typography} from '@coffeehc/xui-react/display';
import {Kanban} from '@coffeehc/xui-react/kanban';
import {NotificationCenter} from '@coffeehc/xui-react/notification-center';

type CheckStep={id:string;title:string;owner:string};
type EnvironmentEntry={id:string;key:string;value:string};
type ReleaseTask={id:string;title:string;description:string;columnId:string};
type ReleaseNotice={id:string;title:string;description:string;time:string;read:boolean};

const beforeConfig=`{
  "name": "spring-campaign",
  "channel": "preview",
  "retries": 2,
  "features": ["landing", "metrics"]
}`;
const afterConfig=`{
  "name": "spring-campaign",
  "channel": "staging",
  "retries": 3,
  "features": ["landing", "metrics", "audience-sync"]
}`;

export function ConfigWorkbench() {
  const sequence=React.useRef(2);
  const [checks,setChecks]=React.useState<CheckStep[]>([
    {id:'check-1',title:'核对访问权限',owner:'林澄'},
    {id:'check-2',title:'确认回滚版本',owner:'陈可'},
  ]);
  const [environment,setEnvironment]=React.useState<EnvironmentEntry[]>([
    {id:'env-1',key:'PUBLIC_PATH',value:'/spring'},
    {id:'env-2',key:'RELEASE_CHANNEL',value:'staging'},
  ]);
  const [json,setJson]=React.useState(afterConfig);
  const [jsonApplied,setJsonApplied]=React.useState('尚未应用配置 JSON');
  const [submitted,setSubmitted]=React.useState('尚未提交发布草稿');
  const [tasks,setTasks]=React.useState<ReleaseTask[]>([
    {id:'task-1',title:'校验预览环境变量',description:'检查访问路径与发布渠道。',columnId:'todo'},
    {id:'task-2',title:'复核回滚配置',description:'确认可恢复到上一稳定版本。',columnId:'doing'},
    {id:'task-3',title:'生成发布记录',description:'待安全复核完成后登记。',columnId:'done'},
    {id:'task-4',title:'迁移说明待归档',description:'此任务来自已移除的工作流列。',columnId:'retired'},
  ]);
  const [notices,setNotices]=React.useState<ReleaseNotice[]>([
    {id:'notice-1',title:'预览环境检查通过',description:'配置校验已完成，可以继续复核。',time:'刚刚',read:false},
    {id:'notice-2',title:'回滚版本已登记',description:'恢复点 spring-campaign-0418 已保存。',time:'8 分钟前',read:false},
  ]);
  const [noticeFeedback,setNoticeFeedback]=React.useState('');
  const nextId=()=>`check-${++sequence.current}`;

  function submitDraft(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data=new FormData(event.currentTarget);
    const config=JSON.parse(String(data.get('release-config')));
    const environmentRows=JSON.parse(String(data.get('environment')));
    setSubmitted(`发布草稿已提交：${String(data.get('release-name'))}，渠道 ${config.channel}，包含 ${checks.length} 项校验与 ${environmentRows.length} 条环境配置。`);
  }

  return <Container><Stack paddingInline="section" paddingBlock="section">
    <PageHeader title="配置发布工作台"/>
    <Typography.Text>春季活动配置 · staging 候选版本 · 发布单 CFG-2026-0419</Typography.Text>

    <section aria-labelledby="draft-heading">
      <Stack>
        <Typography.Heading level={2} id="draft-heading">发布草稿</Typography.Heading>
        <form aria-label="配置发布草稿" onSubmit={submitDraft}>
          <Stack>
            <label>发布名称<Input name="release-name" defaultValue="spring-campaign" required/></label>
            <FormRepeater<CheckStep> label="预发布校验步骤" items={checks} itemKey={item=>item.id}
              onAdd={()=>setChecks(current=>[...current,{id:nextId(),title:'新增发布校验',owner:'待分配'}])}
              onRemove={id=>setChecks(current=>current.filter(item=>item.id!==id))}
              min={1} max={5}
              renderItem={(item,index)=><Grid minItemWidth="var(--layout-field-min)">
                <label>校验步骤 {index+1}<Input value={item.title} onChange={event=>setChecks(current=>current.map(candidate=>candidate.id===item.id?{...candidate,title:event.target.value}:candidate))}/></label>
                <label>负责人 {index+1}<Input value={item.owner} onChange={event=>setChecks(current=>current.map(candidate=>candidate.id===item.id?{...candidate,owner:event.target.value}:candidate))}/></label>
              </Grid>}/>
            <KeyValueEditor label="发布环境变量" value={environment} name="environment"
              createId={()=>`env-${crypto.randomUUID()}`}
              onValueChange={value=>setEnvironment([...value])}/>
            <JsonEditor label="发布配置 JSON" name="release-config" value={json} required
              onValueChange={setJson} onApply={value=>setJsonApplied(`JSON 已应用：${JSON.stringify(value)}`)}/>
            <Toolbar>
              <Button type="submit">提交发布草稿</Button>
            </Toolbar>
          </Stack>
        </form>
        <output aria-label="发布草稿状态" role="status">{submitted}</output>
        <output aria-label="JSON 应用状态" role="status">{jsonApplied}</output>
      </Stack>
    </section>

    <section aria-labelledby="change-heading">
      <Stack>
        <Typography.Heading level={2} id="change-heading">配置变更复核</Typography.Heading>
        <DiffViewer label="候选版本配置差异" before={beforeConfig} after={afterConfig}
          beforeLabel="当前预览配置" afterLabel="候选发布配置"/>
      </Stack>
    </section>

    <section aria-labelledby="release-id-heading">
      <Stack>
        <Typography.Heading level={2} id="release-id-heading">发布入口与编号</Typography.Heading>
        <Grid minItemWidth="var(--layout-field-min)">
          <QRCode label="春季活动预览入口二维码" value="https://staging.example.test/releases/spring-campaign" errorCorrectionLevel="Q"/>
          <Barcode label="配置发布单号条码" value="CFG-2026-0419"/>
        </Grid>
      </Stack>
    </section>

    <section aria-labelledby="queue-heading">
      <Stack>
        <Typography.Heading level={2} id="queue-heading">发布任务</Typography.Heading>
        <Kanban<ReleaseTask> label="配置发布任务看板"
          columns={[
            {id:'todo',title:'待处理'},
            {id:'doing',title:'复核中'},
            {id:'done',title:'已完成'},
          ]}
          items={tasks} itemKey={item=>item.id} getColumnId={item=>item.columnId}
          renderItem={item=><><strong>{item.title}</strong><p>{item.description}</p></>}
          onMove={(id,columnId)=>setTasks(current=>current.map(item=>item.id===id?{...item,columnId}:item))}/>
        <output aria-label="未分类任务" role="status">
          未分类：{tasks.filter(task=>!['todo','doing','done'].includes(task.columnId)).map(task=>task.title).join('、')||'无'}
        </output>
      </Stack>
    </section>

    <section aria-labelledby="notice-heading">
      <Stack>
        <Typography.Heading level={2} id="notice-heading">发布消息</Typography.Heading>
        <NotificationCenter label="发布消息" items={notices}
          onRead={id=>{setNotices(current=>current.map(item=>item.id===id?{...item,read:true}:item));setNoticeFeedback('已将消息标为已读');}}
          onMarkAllRead={()=>{setNotices(current=>current.map(item=>({...item,read:true})));setNoticeFeedback('所有消息已标为已读');}}
          feedback={noticeFeedback}/>
        <output aria-label="消息阅读状态" role="status">{noticeFeedback||`未读消息：${notices.filter(item=>!item.read).length}`}</output>
      </Stack>
    </section>
  </Stack></Container>;
}
