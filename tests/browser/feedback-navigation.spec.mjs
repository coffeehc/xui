import {test,expect} from '@playwright/test';
import {createFixture} from './in-memory-fixture.mjs';

const fixture=createFixture(`import {Surface,Alert,Badge,StatusDot,Skeleton,Spinner,Progress,LoadingState,EmptyState,ErrorState,DataRegion} from '@coffeehc/xui-react/feedback';
 import {Result} from '@coffeehc/xui-react/content-display';
 import {Stepper,Pagination} from '@coffeehc/xui-react/navigation';
 import {ThemeScope,compileComponentTheme} from '@coffeehc/xui-react/layout';`,['style.css']);

test('反馈槽保留语义角色、动作、禁用重试与零值内容',async({page})=>{
 await fixture(page,`function App(){return <>
  <Alert tone="error" heading="同步暂停" icon={<span>图</span>} actions={<button type="button" onClick={()=>window.alertAction=true}>查看任务</button>} controlSize="sm">远端状态不可用。</Alert>
  <EmptyState title="没有待处理项目" icon={<span>空</span>} action={<button type="button" onClick={()=>window.emptyAction=true}>新建项目</button>} controlSize="lg">{0}</EmptyState>
  <ErrorState title="加载失败" icon={<span>错</span>} actions={<button type="button" onClick={()=>window.extraAction=true}>联系值班人员</button>} onRetry={()=>window.retry=true} retryLabel="重新载入" retryDisabled controlSize="sm">连接已中断。</ErrorState>
  <StatusDot label="任务稳定" controlSize="sm"/><StatusDot controlSize="lg"/>
  <LoadingState icon={null} controlSize="lg">正在准备数据</LoadingState><LoadingState controlSize="sm">正在保存</LoadingState>
  <DataRegion busy feedback={0} aria-label="任务区域" controlSize="default"><p>保留现有记录</p></DataRegion>
 </>}`);
 const alert=page.getByRole('alert').filter({hasText:'同步暂停'});await expect(alert).toContainText('远端状态不可用。');
 await expect(alert.locator('[data-xui-alert-part="icon"]')).toHaveAttribute('aria-hidden','true');
 await alert.getByRole('button',{name:'查看任务',exact:true}).click();expect(await page.evaluate(()=>window.alertAction)).toBe(true);
 const empty=page.locator('[data-xui-empty-part="root"]');await expect(empty).toContainText('没有待处理项目');await expect(empty).toContainText('0');
 await empty.getByRole('button',{name:'新建项目',exact:true}).click();expect(await page.evaluate(()=>window.emptyAction)).toBe(true);
 const error=page.getByRole('alert').filter({hasText:'加载失败'});await expect(error.getByRole('button',{name:'重新载入',exact:true})).toBeDisabled();
 await error.getByRole('button',{name:'联系值班人员',exact:true}).click();expect(await page.evaluate(()=>window.extraAction)).toBe(true);
 await expect(page.getByRole('img',{name:'任务稳定',exact:true})).toBeVisible();await expect(page.locator('[data-xui-status-dot-part="root"][aria-hidden="true"]')).toHaveCount(1);
 const loading=page.getByRole('status').filter({hasText:'正在准备数据'});await expect(loading.locator('[data-xui-loading-part="icon"]')).toHaveCount(0);
 const defaultLoading=page.getByRole('status').filter({hasText:'正在保存'});await expect(defaultLoading.locator('[data-xui-spinner-part="root"]')).toHaveAttribute('aria-hidden','true');
 const region=page.getByRole('region',{name:'任务区域',exact:true});await expect(region.locator('[data-xui-region-part="feedback"]')).toHaveText('0');
 await expect(region).toHaveAttribute('aria-busy','true');
});

test('反馈和结果组件的尺寸及主题只影响公开部件',async({page})=>{
 await fixture(page,`const css=compileComponentTheme('feedback-theme',[
  {component:'surface',part:'root',style:{outlineColor:'rgb(16, 48, 80)'}},
  {component:'alert',part:'heading',style:{color:'rgb(16, 48, 80)'}},
  {component:'badge',part:'root',style:{color:'rgb(16, 48, 80)'}},
  {component:'statusDot',part:'root',style:{color:'rgb(16, 48, 80)'}},
  {component:'skeleton',part:'root',style:{outlineColor:'rgb(16, 48, 80)'}},
  {component:'spinner',part:'root',style:{color:'rgb(16, 48, 80)'}},
  {component:'progress',part:'root',style:{color:'rgb(16, 48, 80)'}},
  {component:'loadingState',part:'label',style:{color:'rgb(16, 48, 80)'}},
  {component:'emptyState',part:'title',style:{color:'rgb(16, 48, 80)'}},
  {component:'errorState',part:'retryButton',style:{color:'rgb(16, 48, 80)'}},
  {component:'dataRegion',part:'feedback',style:{color:'rgb(16, 48, 80)'}},
  {component:'result',part:'title',style:{color:'rgb(16, 48, 80)'}}]);
 function App(){return <ThemeScope name="feedback-theme"><style>{css}</style>
  <Surface aria-label="任务表面" controlSize="lg"><Alert heading="提示" controlSize="lg">说明</Alert></Surface>
  <Badge controlSize="sm">完成</Badge><StatusDot label="已同步" controlSize="lg"/><Skeleton controlSize="sm"/><Spinner controlSize="lg"/>
  <Progress aria-label="进度" value={35} max={80} controlSize="lg"/>
  <LoadingState controlSize="sm">读取结果</LoadingState><EmptyState title="暂无数据" controlSize="lg"/>
  <ErrorState title="失败" onRetry={()=>{}} retryLabel="再试" controlSize="sm"/>
  <DataRegion feedback={<span>提示区域</span>} controlSize="lg"/>
  <Result title="已完成" description="所有任务已处理。" actions={<button>返回</button>} tone="success" controlSize="lg"/>
 </ThemeScope>}`);
 const parts=[
  ['[data-xui-surface-part="root"]','outline-color','rgb(16, 48, 80)'],
  ['[data-xui-alert-part="heading"]','color','rgb(16, 48, 80)'],
  ['[data-xui-badge-part="root"]','color','rgb(16, 48, 80)'],
  ['[data-xui-status-dot-part="root"]','color','rgb(16, 48, 80)'],
  ['[data-xui-skeleton-part="root"]','outline-color','rgb(16, 48, 80)'],
  ['[data-xui-spinner-part="root"]','color','rgb(16, 48, 80)'],
  ['[data-xui-progress-part="root"]','color','rgb(16, 48, 80)'],
  ['[data-xui-loading-part="label"]','color','rgb(16, 48, 80)'],
  ['[data-xui-empty-part="title"]','color','rgb(16, 48, 80)'],
  ['[data-xui-error-part="retryButton"]','color','rgb(16, 48, 80)'],
  ['[data-xui-region-part="feedback"]','color','rgb(16, 48, 80)'],
  ['[data-xui-result-part="title"]','color','rgb(16, 48, 80)'],
 ];
 for(const [selector,property,value] of parts)await expect(page.locator(selector).first()).toHaveCSS(property,value);
 await expect(page.locator('[data-xui-surface-part="root"]')).toHaveAttribute('data-control-size','lg');
 await expect(page.locator('[data-xui-badge-part="root"]')).toHaveAttribute('data-control-size','sm');
 await expect(page.locator('[data-xui-result-part="root"]')).toHaveAttribute('data-control-size','lg');
 await expect(page.getByRole('region',{name:'已完成',exact:true})).toContainText('所有任务已处理。');
});

test('Progress 保留原生 determinate 与 indeterminate 语义，颜色驱动进度填充',async({page})=>{
 await fixture(page,`const css=compileComponentTheme('progress-theme',[
  {component:'progress',part:'root',style:{color:'rgb(20, 80, 120)'}},
  {component:'progress',part:'root',state:'indeterminate',style:{color:'rgb(120, 80, 20)'}}]);
 function App(){return <ThemeScope name="progress-theme"><style>{css}</style>
  <Progress aria-label="完成百分比" value={30} max={75} controlSize="lg"/><Progress aria-label="等待数据" controlSize="sm"/>
 </ThemeScope>}`);
 const determinate=page.getByRole('progressbar',{name:'完成百分比'}),indeterminate=page.getByRole('progressbar',{name:'等待数据'});
 await expect(determinate).toHaveAttribute('value','30');await expect(determinate).toHaveAttribute('max','75');
 await expect(determinate).toHaveAttribute('data-control-size','lg');await expect(determinate).toHaveCSS('color','rgb(20, 80, 120)');
 await expect(indeterminate).not.toHaveAttribute('value');await expect(indeterminate).toHaveAttribute('data-control-size','sm');
 await expect(indeterminate).toHaveCSS('color','rgb(120, 80, 20)');
});

test('Result 是原生 section，属性透传且标题、说明和动作保留零值槽',async({page})=>{
 await fixture(page,`function App(){return <Result id="durable-result" data-record="42" title="发布完成" description={0} icon={0} actions={0} tone="success" controlSize="lg"/>}`);
 const result=page.getByRole('region',{name:'发布完成',exact:true});
 await expect(result).toHaveAttribute('id','durable-result');await expect(result).toHaveAttribute('data-record','42');
 await expect(result).toHaveAttribute('data-xui-result-part','root');await expect(result).toHaveAttribute('data-control-size','lg');
 await expect(result.locator('[data-xui-result-part="description"]')).toHaveText('0');
 await expect(result.locator('[data-xui-result-part="icon"]')).toHaveText('0');
 await expect(result.locator('[data-xui-result-part="actions"]')).toHaveText('0');
});

test('Stepper 保留当前宿主步骤，描述状态可见且 Enter 与 Space 只发出切换请求',async({page})=>{
 await fixture(page,`const css=compileComponentTheme('stepper-theme',[
  {component:'stepper',part:'item',state:'current',style:{outlineColor:'rgb(20, 40, 60)'}},
  {component:'stepper',part:'label',state:'current',style:{color:'rgb(20, 40, 60)'}},
  {component:'stepper',part:'status',status:'error',style:{color:'rgb(120, 20, 20)'}}]);
 function App(){const [disabled,setDisabled]=React.useState(false);return <ThemeScope name="stepper-theme"><style>{css}</style>
  <Stepper aria-label="发布步骤" orientation="vertical" controlSize="lg" current="review" disabled={disabled} statusLabels={{pending:'等待处理',complete:'已完成',error:'需要修正'}} onStepChange={id=>{window.requests??=[];window.requests.push(id);}}
   steps={[{id:'prepare',label:'填写资料',description:'登记发布名称。',icon:<span>一</span>,status:'complete'},
   {id:'review',label:'复核内容',description:'检查受众范围。',status:'pending',statusLabel:'等待业务负责人。'},
    {id:'publish',label:'发布变更',description:'当前步骤不可用。',status:'error',statusLabel:'缺少审批记录。',disabled:true}]}/>
  <button type="button" onClick={()=>setDisabled(true)}>禁用流程</button></ThemeScope>}`);
 const list=page.getByRole('list',{name:'发布步骤',exact:true});await expect(list).toHaveAttribute('data-orientation','vertical');await expect(list).toHaveAttribute('data-control-size','lg');
 const current=list.locator('[data-xui-stepper-part="item"][aria-current="step"]');await expect(current).toContainText('复核内容');
 await expect(current.locator('[data-xui-stepper-part="description"]')).toHaveText('检查受众范围。');
 await expect(list.getByText('等待业务负责人。',{exact:true})).toBeVisible();await expect(list.getByText('缺少审批记录。',{exact:true})).toBeVisible();
 await expect(current).toHaveCSS('outline-color','rgb(20, 40, 60)');await expect(current.locator('[data-xui-stepper-part="label"]')).toHaveCSS('color','rgb(20, 40, 60)');
 const prepare=list.getByRole('button',{name:'填写资料',exact:true});await expect(prepare).toHaveAccessibleDescription('登记发布名称。 已完成');await prepare.focus();await page.keyboard.press('Enter');await expect(current).toContainText('复核内容');
 await page.keyboard.press('Space');await expect(current).toContainText('复核内容');expect(await page.evaluate(()=>window.requests)).toEqual(['prepare','prepare']);
 const publish=list.getByRole('button',{name:'发布变更',exact:true});await expect(publish).toBeDisabled();await publish.evaluate(node=>node.click());expect(await page.evaluate(()=>window.requests)).toEqual(['prepare','prepare']);
 await page.getByRole('button',{name:'禁用流程',exact:true}).click();await expect(prepare).toBeDisabled();
});

test('Pagination 大页数按边界收敛，标签优先级、当前页主题与受控拒绝正确',async({page})=>{
 await fixture(page,`const css=compileComponentTheme('pagination-theme',[
  {component:'pagination',part:'root',style:{outlineColor:'rgb(20, 40, 60)'}},
  {component:'pagination',part:'page',state:'current',style:{color:'rgb(20, 80, 40)'}},
  {component:'pagination',part:'ellipsis',style:{color:'rgb(100, 100, 100)'}}]);
 function App(){const [page,setPage]=React.useState(500);return <ThemeScope name="pagination-theme"><style>{css}</style>
  <Pagination aria-label="任务页码" page={page} pageCount={100000} onPageChange={next=>{window.requested=next;if(window.accept)setPage(next);}}
   showPages siblingCount={1} boundaryCount={1} showBoundaryButtons showSummary showJumper controlSize="lg"
   previousLabel="上一页优先" labels={{previous:'旧上一页',next:'下一页',first:'第一页',last:'末页',page:number=>'第 '+number+' 页',jump:'跳转页码',jumpSubmit:'前往',jumpError:count=>'请输入 1 到 '+count+' 页'}}
   renderSummary={({page,pageCount,disabled})=><span>页摘要 {page}/{pageCount} {disabled?'停用':'可用'}</span>}/>
 </ThemeScope>}`);
 const nav=page.getByRole('navigation',{name:'任务页码',exact:true});await expect(nav).toHaveAttribute('data-control-size','lg');
 await expect(nav).toHaveCSS('outline-color','rgb(20, 40, 60)');
 await expect(nav.getByRole('button',{name:'上一页优先',exact:true})).toBeEnabled();await expect(nav.getByRole('button',{name:'旧上一页',exact:true})).toHaveCount(0);
 await expect(nav.getByRole('button',{name:'下一页',exact:true})).toBeEnabled();await expect(nav.getByRole('button',{name:'第一页',exact:true})).toBeVisible();await expect(nav.getByRole('button',{name:'末页',exact:true})).toBeVisible();
 const pages=nav.locator('[data-xui-pagination-part="page"]');await expect(pages).toHaveCount(5);
 const current=nav.getByRole('button',{name:'第 500 页',exact:true});await expect(current).toHaveAttribute('aria-current','page');await expect(current).toHaveCSS('color','rgb(20, 80, 40)');
 await expect(nav.locator('[data-xui-pagination-part="ellipsis"]')).toHaveCount(2);
 await expect(nav.getByText('页摘要 500/100000 可用',{exact:true})).toBeVisible();
 await nav.getByRole('button',{name:'下一页',exact:true}).click();expect(await page.evaluate(()=>window.requested)).toBe(501);await expect(nav.getByRole('button',{name:'第 500 页',exact:true})).toHaveAttribute('aria-current','page');
 await page.evaluate(()=>window.accept=true);await nav.getByRole('button',{name:'下一页',exact:true}).click();await expect(nav.getByRole('button',{name:'第 501 页',exact:true})).toHaveAttribute('aria-current','page');
});

test('Pagination 跳转保留草稿校验，不加入外层表单或触发原生提交',async({page})=>{
 await fixture(page,`function App(){const [current,setCurrent]=React.useState(3);return <form aria-label="外层查询" onSubmit={event=>{event.preventDefault();window.submits=(window.submits??0)+1;}}>
  <Pagination aria-label="查询结果页码" page={current} pageCount={12} onPageChange={next=>{window.requested=next;}} showPages showJumper showSummary labels={{page:number=>'第 '+number+' 页',jump:'跳转页码',jumpSubmit:'跳转',jumpError:count=>'页码范围为 1 至 '+count}}/>
  <button type="submit">提交查询</button></form>}`);
 const form=page.getByRole('form',{name:'外层查询',exact:true}),nav=page.getByRole('navigation',{name:'查询结果页码',exact:true});
 const input=nav.getByRole('textbox',{name:'跳转页码',exact:true}),submit=nav.getByRole('button',{name:'跳转',exact:true});
 await expect(input).not.toHaveAttribute('name');await expect(input).not.toHaveAttribute('required');
 expect(await form.evaluate(node=>Array.from(new FormData(node).entries()))).toEqual([]);
 await input.fill('0');await input.press('Enter');await expect(nav.getByText('页码范围为 1 至 12',{exact:true})).toBeVisible();
 expect(await page.evaluate(()=>window.requested)).toBeUndefined();expect(await page.evaluate(()=>window.submits)).toBeUndefined();
 await input.fill('1.5');await submit.click();await expect(nav.getByText('页码范围为 1 至 12',{exact:true})).toBeVisible();
 await input.fill('9');await input.press('Enter');expect(await page.evaluate(()=>window.requested)).toBe(9);
 await expect(nav.getByRole('button',{name:'第 3 页',exact:true})).toHaveAttribute('aria-current','page');
 expect(await page.evaluate(()=>window.submits)).toBeUndefined();expect(await form.evaluate(node=>Array.from(new FormData(node).entries()))).toEqual([]);
});

test('Pagination 默认显示前后与摘要，页数变化不抢焦点且禁用操作完整',async({page})=>{
 await fixture(page,`function App(){const [current,setCurrent]=React.useState(8),[count,setCount]=React.useState(20),[disabled,setDisabled]=React.useState(false);window.shrink=()=>setCount(5);window.restore=()=>setCount(20);window.disable=()=>setDisabled(true);return <>
  <Pagination aria-label="默认页码" page={current} pageCount={count} onPageChange={()=>{}}/>
  <Pagination aria-label="管理页码" page={current} pageCount={count} onPageChange={()=>{}} showPages boundaryCount={1} siblingCount={1} showBoundaryButtons showJumper disabled={disabled} renderSummary={({page,pageCount,disabled})=><span>{page}/{pageCount}/{disabled?'off':'on'}</span>} labels={{previous:'上一页',next:'下一页',first:'首页',last:'末页',page:number=>'第 '+number+' 页',jump:'跳转管理页码',jumpSubmit:'执行跳转'}}/>
  <div id="blank-area">空白区域</div>
  <button type="button" onClick={()=>setCount(5)}>缩小页数</button><button type="button" onClick={()=>setDisabled(true)}>禁用分页</button>
 </>}`);
 const defaults=page.getByRole('navigation',{name:'默认页码',exact:true});
 await expect(defaults.getByRole('button',{name:'Previous page',exact:true})).toBeVisible();await expect(defaults.getByRole('button',{name:'Next page',exact:true})).toBeVisible();
 await expect(defaults.getByText('8 / 20',{exact:true})).toBeVisible();await expect(defaults.locator('[data-xui-pagination-part="page"]')).toHaveCount(0);
 const managed=page.getByRole('navigation',{name:'管理页码',exact:true}),previous=managed.getByRole('button',{name:'上一页',exact:true}),eighth=managed.getByRole('button',{name:'第 8 页',exact:true});
 await eighth.focus();await page.evaluate(()=>window.shrink());const fifth=managed.getByRole('button',{name:'第 5 页',exact:true});
 await expect(fifth).toHaveAttribute('aria-current','page');await expect(fifth).toBeFocused();
 await page.evaluate(()=>window.restore());await expect(eighth).toBeVisible();await eighth.focus();
 await page.locator('#blank-area').click();expect(await page.evaluate(()=>document.activeElement===document.body)).toBe(true);
 await page.evaluate(()=>window.shrink());await expect(managed.getByText('5/5/on',{exact:true})).toBeVisible();
 expect(await page.evaluate(()=>document.activeElement===document.body)).toBe(true);
 await expect(managed.getByText('5/5/on',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'禁用分页',exact:true}).click();await expect(previous).toBeDisabled();
 await expect(managed.getByRole('button',{name:'下一页',exact:true})).toBeDisabled();
 await expect(managed.getByRole('button',{name:'首页',exact:true})).toBeDisabled();await expect(managed.getByRole('button',{name:'末页',exact:true})).toBeDisabled();
 await expect(managed.getByRole('textbox',{name:'跳转管理页码',exact:true})).toBeDisabled();await expect(managed.getByText('5/5/off',{exact:true})).toBeVisible();
});

async function openWorkflow(page,width){
 await page.setViewportSize({width,height:840});await page.goto('/foundations-v5-react/?workflow');
 await expect(page.getByRole('heading',{name:'批次审核工作台',exact:true})).toBeVisible();
 return {form:page.getByRole('form',{name:'批次审核',exact:true}),stepper:page.getByRole('list',{name:'批次审核步骤',exact:true}),reads:page.getByLabel('批次读取次数'),pagination:page.getByRole('navigation',{name:'Pagination',exact:true})};
}

async function chooseWorkflowSize(page,size){
 const trigger=page.getByRole('combobox',{name:'控件尺寸',exact:true});await trigger.click();
 await page.getByRole('listbox',{name:'控件尺寸',exact:true}).getByRole('option',{name:size,exact:true}).click();
 await expect(trigger).toContainText(size);
}

for(const width of [390,1280])test(`批次审核工作台在 ${width}px 失败恢复、分页与主题配置接入闭合`,async({page},info)=>{
 const {form,stepper,reads,pagination}=await openWorkflow(page,width),note=form.getByRole('textbox',{name:'审核备注',exact:true});
 const brand=page.getByRole('checkbox',{name:'自定义流程主题',exact:true}),vertical=page.getByRole('checkbox',{name:'纵向步骤',exact:true});
 await brand.uncheck();await vertical.check();await expect(stepper).toHaveAttribute('data-orientation','vertical');
 for(const [label,size] of [['小','sm'],['标准','default'],['大','lg']]){
  await chooseWorkflowSize(page,label);await expect(stepper).toHaveAttribute('data-control-size',size);await expect(reads).toHaveText('0');
 }
 await brand.check();await expect(page.locator('#root > [data-xui-theme="workflow-brand"]')).toHaveCount(1);
 await expect(reads).toHaveText('0');
 await note.fill('第一轮审核备注应保留');
 const read=form.getByRole('button',{name:'读取批次',exact:true});await read.click();await expect(reads).toHaveText('1');
 const failed=page.getByRole('alert').filter({hasText:'批次读取失败'});await expect(failed).toContainText('当前批次和审核备注保留。');
 await expect(note).toHaveValue('第一轮审核备注应保留');await expect(pagination.getByRole('button',{name:'第 1 页',exact:true})).toHaveAttribute('aria-current','page');
 const retry=failed.getByRole('button',{name:'重试读取',exact:true});await retry.click();await expect(reads).toHaveText('2');
 const rows=page.getByRole('list',{name:'当前批次',exact:true});await expect(rows.getByText('批次 001',{exact:true})).toBeVisible();
 await expect(rows.getByText('批次 003',{exact:true})).toBeVisible();await expect(note).toHaveValue('第一轮审核备注应保留');
 const secondPage=pagination.getByRole('button',{name:'第 2 页',exact:true});await secondPage.click();await expect(reads).toHaveText('3');
 await expect(pagination.getByRole('button',{name:'第 1 页',exact:true})).toHaveAttribute('aria-current','page');
 await expect(rows.getByText('批次 004',{exact:true})).toBeVisible();await expect(rows.getByText('批次 006',{exact:true})).toBeVisible();
 const jump=pagination.getByRole('textbox',{name:'跳至页码',exact:true});await jump.fill('5');await pagination.getByRole('button',{name:'跳页',exact:true}).click();await expect(reads).toHaveText('4');
 await expect(pagination.getByRole('button',{name:'第 2 页',exact:true})).toHaveAttribute('aria-current','page');
 await expect(rows.getByText('批次 013',{exact:true})).toBeVisible();await expect(rows.getByText('批次 015',{exact:true})).toBeVisible();
 await expect(pagination.getByRole('button',{name:'第 5 页',exact:true})).toHaveAttribute('aria-current','page');
 const empty=page.getByRole('checkbox',{name:'返回空结果',exact:true});await empty.check();
 await expect(reads).toHaveText('4');await expect(rows.getByText('批次 013',{exact:true})).toBeVisible();
 await read.click();await expect(reads).toHaveText('5');await expect(page.getByText('没有匹配的批次',{exact:true})).toBeVisible();
 await empty.uncheck();await expect(reads).toHaveText('5');await read.click();await expect(reads).toHaveText('6');
 await expect(rows.getByText('批次 001',{exact:true})).toBeVisible();await expect(note).toHaveValue('第一轮审核备注应保留');
 const finish=page.getByRole('button',{name:'完成审核',exact:true});await note.fill('');await finish.click();
 await expect(page.getByRole('region',{name:'批次审核完成',exact:true})).toHaveCount(0);expect(await note.evaluate(node=>node.validity.valid)).toBe(false);
 await note.fill('第二轮审核已核对全部批次。');await finish.click();
 const result=page.getByRole('region',{name:'批次审核完成',exact:true});await expect(result).toContainText('第二轮审核已核对全部批次。');
 await expect(stepper.locator('[aria-current="step"]')).toContainText('审核结果');await expect(reads).toHaveText('6');await expect(result).toBeFocused();
 await expect(page.getByRole('alert').filter({hasText:'当前页待审核'})).toHaveCount(0);await expect(form.getByRole('button',{name:'完成审核',exact:true})).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.evaluate(()=>window.scrollTo(0,0));
 await page.screenshot({path:info.outputPath(`workflow-workbench-${width}.png`),fullPage:true});
});
