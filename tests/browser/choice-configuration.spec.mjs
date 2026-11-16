import {test,expect} from '@playwright/test';
import {createFixture} from './in-memory-fixture.mjs';

const fixture=createFixture(`import {Checkbox,Radio,Switch,SelectableCard} from '@coffeehc/xui-react/forms';
 import {CheckboxGroup,RadioGroup} from '@coffeehc/xui-react/choice-group';
 import {NumberInput} from '@coffeehc/xui-react/text-inputs';
 import {Slider} from '@coffeehc/xui-react/slider';
 import {createNumberInputController} from '@coffeehc/xui-runtime/number-input';
 import {ThemeScope,compileComponentTheme} from '@coffeehc/xui-react/layout';`,['critical.css','form-workflow.css']);

test('基础选项的名称只含标签，说明关联为描述且 rootProps 只控制外层',async({page})=>{
 await fixture(page,`function App(){return <form>
  <Checkbox name="email" value="yes" label="邮件通知" description="发生变更时发送邮件。" rootProps={{className:'choice-frame',style:{marginInlineStart:12}}}/>
  <Radio name="mode" value="daily" label="每日运行" description="每天执行一次。"/>
  <Switch name="enabled" value="yes" label="启用任务" description="保存后开始调度。"/>
  <SelectableCard type="checkbox" name="reviewed" value="yes" label="人工复核" description="执行前等待确认。"/>
 </form>}`);
 for(const [role,name,description] of [
  ['checkbox','邮件通知','发生变更时发送邮件。'],['radio','每日运行','每天执行一次。'],
  ['switch','启用任务','保存后开始调度。'],['checkbox','人工复核','执行前等待确认。'],
 ]){
  const control=page.getByRole(role,{name,exact:true}).last();
  await expect(control).toHaveAccessibleName(name);
  await expect(control).toHaveAccessibleDescription(description);
 }
 const frame=page.locator('[data-xui-checkbox-part="root"].choice-frame');
 await expect(frame).toHaveCSS('margin-inline-start','12px');
 await expect(frame.locator('input')).toHaveAttribute('aria-labelledby',/label/);
 await expect(frame.locator('input')).toHaveAttribute('aria-describedby',/description/);
});

test('四类选择控件的 checked 主题覆盖各自公开部件',async({page})=>{
 await fixture(page,`const families=['checkbox','radio','switch','selectableCard'];const parts=['root','control','body','label','description'];
 const rules=families.flatMap(component=>parts.map(part=>({component,part,state:'checked',style:{color:'rgb(18, 52, 86)'}})));
 const css=compileComponentTheme('choice-state',rules);function App(){return <ThemeScope name="choice-state"><style>{css}</style>
  <Checkbox defaultChecked label="邮件" description="邮件说明"/>
  <Radio defaultChecked name="frequency" label="每日" description="频率说明"/>
  <Switch defaultChecked label="启用" description="启用说明"/>
  <SelectableCard type="checkbox" defaultChecked label="确认" description="确认说明"/>
 </ThemeScope>}`);
 for(const [family,label] of [['checkbox','邮件'],['radio','每日'],['switch','启用'],['selectableCard','确认']]){
  const root=page.locator(`[data-xui-${family==='selectableCard'?'card-choice':family}-part="root"]`).filter({has:page.getByText(label,{exact:true})});
  await expect(root.locator('input')).toBeChecked();
  for(const part of ['root','control','body','label','description']){
   const styledPart=part==='root'?root:root.locator(`[data-xui-${family==='selectableCard'?'card-choice':family}-part="${part}"]`).first();
   await expect(styledPart).toHaveCSS('color','rgb(18, 52, 86)');
  }
 }
});

test('原生混合状态应用于 checkbox 全部部件，全选宿主拒绝后仍保持半选',async({page})=>{
 await fixture(page,`const mixed=['root','control','body','label','description'].map(part=>({component:'checkbox',part,state:'mixed',style:{color:'rgb(120, 30, 60)'}}));
 const css=compileComponentTheme('mixed-choice',mixed);function App(){const input=React.useRef(null);React.useLayoutEffect(()=>{if(input.current)input.current.indeterminate=true;},[]);return <ThemeScope name="mixed-choice"><style>{css}</style>
  <Checkbox ref={input} label="已部分完成" description="仍有待处理项目。"/>
  <CheckboxGroup legend="渠道" options={[{key:'email',label:'邮件'},{key:'webhook',label:'Webhook'}]} value={['email']} onValueChange={next=>window.requested=next} selectAll="全部渠道"/>
 </ThemeScope>}`);
 const mixed=page.getByRole('checkbox',{name:'已部分完成',exact:true});
 await expect(mixed).toHaveJSProperty('indeterminate',true);
 const root=page.locator('[data-xui-checkbox-part="root"]').filter({has:mixed});
 for(const part of ['root','control','body','label','description']){
  const styledPart=part==='root'?root:root.locator(`[data-xui-checkbox-part="${part}"]`).first();
  await expect(styledPart).toHaveCSS('color','rgb(120, 30, 60)');
 }
 const all=page.getByRole('checkbox',{name:'全部渠道',exact:true});
 await expect(all).toHaveJSProperty('indeterminate',true);await all.click();
 await expect(all).toHaveJSProperty('indeterminate',true);await expect(all).not.toBeChecked();
 expect(await page.evaluate(()=>window.requested)).toEqual(['email','webhook']);
});

test('选择组自定义标签说明与未知身份不污染名称，orientation 和尺寸作用于部件',async({page})=>{
 await fixture(page,`const css=compileComponentTheme('group-style',[
  {component:'checkboxGroup',part:'root',style:{borderColor:'rgb(20, 40, 60)'}},
  {component:'checkboxGroup',part:'options',style:{gap:'var(--space-text-gap)'}},
  {component:'checkboxGroup',part:'unknown',style:{color:'rgb(130, 70, 10)'}},
  {component:'radioGroup',part:'options',size:'sm',style:{gap:'var(--space-text-gap)'}}]);
 function App(){const [value,setValue]=React.useState(['email','former']);return <ThemeScope name="group-style"><style>{css}</style>
  <CheckboxGroup legend="通知渠道" name="channels" options={[{key:'email',label:'邮件'},{key:'webhook',label:'Webhook'},{key:'legacy',label:'旧渠道',disabled:true}]} value={value} onValueChange={next=>setValue(next)} selectAll="全部渠道" controlSize="lg" orientation="vertical"
   renderLabel={option=><strong>渠道：{option.label}</strong>} renderDescription={option=>option.key==='webhook'?'推送到接收地址。':'发送到值班邮箱。'} unknownSelection={keys=><span>未匹配：{keys.join(', ')}</span>}/>
  <output aria-label="已选通知">{value.join(',')}</output>
  <RadioGroup legend="执行方式" options={[{key:'batch',label:'批量'}]} name="mode" value="batch" onValueChange={()=>{}} controlSize="sm"/></ThemeScope>}`);
 const group=page.getByRole('group',{name:'通知渠道'});
 await expect(group).toHaveAttribute('data-orientation','vertical');await expect(group).toHaveAttribute('data-control-size','lg');
 await expect(group.locator('[data-xui-checkbox-group-part="options"]')).toHaveAttribute('data-control-size','lg');
 await expect(group).toHaveCSS('border-top-color','rgb(20, 40, 60)');
 const webhook=page.getByRole('checkbox',{name:'渠道：Webhook',exact:true});
 await expect(webhook).toHaveAccessibleDescription('推送到接收地址。');await expect(webhook).toHaveAttribute('data-control-size','lg');
 await expect(group.getByText('未匹配：former',{exact:true})).toHaveCSS('color','rgb(130, 70, 10)');
 await webhook.check();await expect(page.getByLabel('已选通知')).toHaveText('email,former,webhook');
 await expect(group.locator('input[name="channels"]:checked')).toHaveCount(2);
 await expect(page.getByRole('group',{name:'执行方式'})).toHaveAttribute('data-orientation','horizontal');
 await expect(page.getByRole('group',{name:'执行方式'}).locator('[data-xui-radio-group-part="options"]')).toHaveAttribute('data-control-size','sm');
});

test('必填选择组只接受已知可提交身份并正确处理只读、禁用和空组选项',async({page})=>{
 await fixture(page,`function App(){return <>
  <form aria-label="未知身份"><CheckboxGroup legend="未知渠道" name="unknown" required readOnly requiredMessage="请选取可用渠道" options={[{key:'mail',label:'邮件'}]} value={['former']} onValueChange={()=>{}}/><button type="submit">提交未知</button></form>
  <form aria-label="禁用身份"><CheckboxGroup legend="停用渠道" name="disabledChoice" required requiredMessage="请选取可用渠道" options={[{key:'retired',label:'停用项',disabled:true}]} value={['retired']} onValueChange={()=>{}}/><button type="submit">提交停用</button></form>
  <form aria-label="空选项"><RadioGroup legend="空策略" name="empty" required readOnly requiredMessage="策略不能为空" options={[]} value={null} onValueChange={()=>{}}/><button type="submit">提交空组</button></form>
  <form aria-label="只读已知"><RadioGroup legend="当前策略" name="strategy" required readOnly options={[{key:'safe',label:'安全策略'}]} value="safe" onValueChange={()=>{}}/><button type="submit">提交当前</button></form>
  <form aria-label="整体禁用"><CheckboxGroup legend="禁用渠道" name="disabledGroup" required disabled options={[{key:'mail',label:'邮件'}]} value={['mail']} onValueChange={()=>{}}/><button type="submit">提交禁用</button></form>
 </>}`);
 for(const [name,submit,message] of [['未知身份','提交未知','请选取可用渠道'],['禁用身份','提交停用','请选取可用渠道'],['空选项','提交空组','策略不能为空']]){
  const form=page.getByRole('form',{name,exact:true});expect(await form.evaluate(node=>node.checkValidity())).toBe(false);
  await form.getByRole('button',{name:submit,exact:true}).click();await expect(form.getByText(message,{exact:true})).toBeVisible();
 }
 const readonly=page.getByRole('form',{name:'只读已知',exact:true});expect(await readonly.evaluate(node=>node.checkValidity())).toBe(true);
 expect(await readonly.evaluate(node=>new FormData(node).get('strategy'))).toBe('safe');
 const disabled=page.getByRole('form',{name:'整体禁用',exact:true});expect(await disabled.evaluate(node=>node.checkValidity())).toBe(true);
 expect(await disabled.evaluate(node=>new FormData(node).has('disabledGroup'))).toBe(false);
});

test('外部 form 关联保留 FormData，reset 回到宿主确认值并保留焦点',async({page})=>{
 await fixture(page,`function App(){const [value,setValue]=React.useState(['email']);return <>
  <form id="remote-form" aria-label="远程表单"><button type="reset">重置远程表单</button></form>
  <CheckboxGroup form="remote-form" legend="通知渠道" name="channels" options={[{key:'email',label:'邮件'},{key:'webhook',label:'Webhook'}]} value={value} onValueChange={setValue} selectAll="全部渠道"/>
  <output aria-label="宿主确认值">{value.join(',')}</output>
 </>}`);
 const form=page.getByRole('form',{name:'远程表单'}),reset=page.getByRole('button',{name:'重置远程表单',exact:true});
 await page.getByRole('checkbox',{name:'Webhook',exact:true}).check();await expect(page.getByLabel('宿主确认值')).toHaveText('email,webhook');
 expect(await form.evaluate(node=>new FormData(node).getAll('channels'))).toEqual(['email','webhook']);
 await reset.click();await expect(reset).toBeFocused();
 await expect(page.getByRole('checkbox',{name:'邮件',exact:true})).toBeChecked();await expect(page.getByRole('checkbox',{name:'Webhook',exact:true})).toBeChecked();
 expect(await form.evaluate(node=>new FormData(node).getAll('channels'))).toEqual(['email','webhook']);
});

test('NumberInput 的 controller、尺寸、装饰部件与原生表单值保持协作',async({page})=>{
 await fixture(page,`function App(){const controller=React.useMemo(()=>createNumberInputController({value:4,min:0,max:10,step:2,onValueChange:value=>window.proposed=value}),[]);React.useEffect(()=>{window.numberController=controller;return()=>controller.destroy();},[controller]);return <form aria-label="任务配置">
  <NumberInput controller={controller} name="amount" aria-label="批次数量" controlSize="lg" rootProps={{className:'number-root',style:{marginTop:7}}} controlProps={{className:'number-input',style:{outlineColor:'rgb(45, 80, 120)'}}} prefix={<span>约</span>} suffix={<span>批</span>} hideSteppers/>
 </form>}`);
 const form=page.getByRole('form',{name:'任务配置'}),input=page.getByRole('spinbutton',{name:'批次数量'});
 await expect(input).toHaveAttribute('data-control-size','lg');await expect(input).toHaveClass(/number-input/);
 await expect(input).toHaveCSS('outline-color','rgb(45, 80, 120)');
 await expect(page.locator('[data-xui-number-part="root"]')).toHaveClass(/number-root/);
 await expect(page.locator('[data-xui-number-part="root"]')).toHaveCSS('margin-top','7px');
 await expect(page.getByText('约',{exact:true})).toBeVisible();await expect(page.getByText('批',{exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'Increase value'})).toHaveCount(0);
 expect(await form.evaluate(node=>new FormData(node).get('amount'))).toBe('4');
 await input.focus();await page.keyboard.press('ArrowUp');await expect(input).toHaveValue('6');expect(await page.evaluate(()=>window.proposed)).toBe(6);
 expect(await form.evaluate(node=>new FormData(node).get('amount'))).toBe('6');
 await page.evaluate(()=>window.numberController.update({value:6}));await expect(input).toHaveAttribute('aria-valuenow','6');
});

test('NumberInput 步进器和部件主题有效，只读空值仍阻止原生提交',async({page})=>{
 await fixture(page,`const css=compileComponentTheme('number-style',[
  {component:'numberInput',part:'root',style:{borderColor:'rgb(20, 40, 60)'}},
  {component:'numberInput',part:'input',style:{color:'rgb(20, 40, 60)'}},
  {component:'numberInput',part:'decrement',style:{color:'rgb(80, 30, 20)'}},
  {component:'numberInput',part:'increment',style:{color:'rgb(20, 80, 30)'}}]);
 function App(){const [value,setValue]=React.useState(2);return <ThemeScope name="number-style"><style>{css}</style>
  <form aria-label="可编辑数值"><NumberInput name="amount" aria-label="并发量" value={value} onValueChange={setValue} controlSize="sm" min={0} max={8} step={2} incrementLabel="增加数量" decrementLabel="减少数量"/></form>
  <form aria-label="只读数值" onSubmit={event=>{event.preventDefault();window.submitted=true;}}><NumberInput name="limit" aria-label="只读上限" value={null} onValueChange={()=>{}} readOnly required/><button type="submit">提交上限</button></form>
 </ThemeScope>}`);
 const edit=page.getByRole('form',{name:'可编辑数值'}),input=page.getByRole('spinbutton',{name:'并发量'});
 await expect(input).toHaveAttribute('data-control-size','sm');
 await expect(page.locator('[data-xui-number-part="root"]').first()).toHaveCSS('border-top-color','rgb(20, 40, 60)');
 await expect(input).toHaveCSS('color','rgb(20, 40, 60)');
 await expect(edit.locator('[data-xui-number-part="decrement"]')).toHaveCSS('color','rgb(80, 30, 20)');
 await expect(edit.locator('[data-xui-number-part="increment"]')).toHaveCSS('color','rgb(20, 80, 30)');
 await page.getByRole('button',{name:'增加数量',exact:true}).click();await expect(input).toHaveAttribute('aria-valuenow','4');
 expect(await edit.evaluate(node=>new FormData(node).get('amount'))).toBe('4');
 const readonly=page.getByRole('form',{name:'只读数值'}),blank=page.getByRole('spinbutton',{name:'只读上限'});
 expect(await readonly.evaluate(node=>node.checkValidity())).toBe(false);expect(await readonly.evaluate(node=>new FormData(node).get('limit'))).toBe('');
 await page.getByRole('button',{name:'提交上限',exact:true}).click();await expect(blank).toBeFocused();expect(await page.evaluate(()=>window.submitted)).toBeUndefined();
});

test('Slider 单值与区间受控拒绝、局部尺寸、部件主题和 form 值均可观察',async({page})=>{
 await fixture(page,`const css=compileComponentTheme('slider-style',[
  {component:'slider',part:'root',style:{outlineColor:'rgb(20, 40, 60)'}},
  {component:'slider',part:'label',style:{color:'rgb(20, 40, 60)'}},
  {component:'slider',part:'value',style:{color:'rgb(80, 30, 20)'}},
  {component:'slider',part:'control',style:{outlineColor:'rgb(20, 40, 60)'}},
  {component:'slider',part:'track',style:{backgroundColor:'rgb(30, 60, 90)'}},
  {component:'slider',part:'indicator',style:{backgroundColor:'rgb(90, 60, 30)'}},
  {component:'slider',part:'thumb',style:{borderColor:'rgb(20, 100, 40)'}}]);
 function App(){const [single,setSingle]=React.useState(20),[range,setRange]=React.useState([20,80]);return <ThemeScope name="slider-style"><style>{css}</style>
  <form aria-label="单值设置"><Slider.Root name="single" value={single} min={0} max={100} step={5} controlSize="lg" onValueChange={next=>{window.singleRequested=next;if(window.acceptSingle)setSingle(next);}}>
   <Slider.Label>单值阈值</Slider.Label><Slider.Value/><Slider.Control><Slider.Track><Slider.Indicator/></Slider.Track><Slider.Thumb index={0} aria-label="单值滑块"/></Slider.Control>
  </Slider.Root></form>
  <Slider.Root value={range} min={0} max={100} step={5} controlSize="sm" onValueChange={next=>{window.rangeRequested=next;if(window.acceptRange)setRange(next);}}>
   <Slider.Label>范围阈值</Slider.Label><Slider.Value/><Slider.Control><Slider.Track><Slider.Indicator/></Slider.Track><Slider.Thumb index={0} aria-label="下限"/><Slider.Thumb index={1} aria-label="上限"/></Slider.Control>
  </Slider.Root><button type="button" onClick={()=>{window.acceptSingle=true;}}>确认单值</button><button type="button" onClick={()=>{window.acceptRange=true;}}>确认区间</button>
 </ThemeScope>}`);
 const single=page.getByRole('slider',{name:'单值滑块'}),lower=page.getByRole('slider',{name:'下限'});
 await expect(single).toHaveAttribute('aria-valuenow','20');await single.focus();await page.keyboard.press('ArrowRight');
 expect(await page.evaluate(()=>window.singleRequested)).toBe(25);await expect(single).toHaveAttribute('aria-valuenow','20');
 const root=page.locator('[data-xui-slider-part="root"]').first();await expect(root).toHaveAttribute('data-control-size','lg');
 await expect(root).toHaveCSS('outline-color','rgb(20, 40, 60)');
 await expect(page.locator('[data-xui-slider-part="label"]').first()).toHaveCSS('color','rgb(20, 40, 60)');
 await expect(page.locator('[data-xui-slider-part="value"]').first()).toHaveCSS('color','rgb(80, 30, 20)');
 await expect(page.locator('[data-xui-slider-part="control"]').first()).toHaveCSS('outline-color','rgb(20, 40, 60)');
 await expect(page.locator('[data-xui-slider-part="track"]').first()).toHaveCSS('background-color','rgb(30, 60, 90)');
 await expect(page.locator('[data-xui-slider-part="indicator"]').first()).toHaveCSS('background-color','rgb(90, 60, 30)');
 await expect(page.locator('[data-xui-slider-part="thumb"]').first()).toHaveCSS('border-top-color','rgb(20, 100, 40)');
 expect(await page.getByRole('form',{name:'单值设置'}).evaluate(node=>new FormData(node).get('single'))).toBe('20');
 await page.getByRole('button',{name:'确认单值'}).click();await single.focus();await page.keyboard.press('ArrowRight');await expect(single).toHaveAttribute('aria-valuenow','25');
 await lower.focus();await page.keyboard.press('ArrowRight');expect(await page.evaluate(()=>window.rangeRequested)).toEqual([25,80]);await expect(lower).toHaveAttribute('aria-valuenow','20');
 await page.getByRole('button',{name:'确认区间'}).click();await lower.focus();await page.keyboard.press('ArrowRight');await expect(lower).toHaveAttribute('aria-valuenow','25');
});

async function openPlan(page,width){
 await page.setViewportSize({width,height:840});await page.goto('/foundations-v5-react/?plan');
 await expect(page.getByRole('heading',{name:'计划配置工作台',exact:true})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1)).toBe(true);
 return {form:page.getByRole('form',{name:'计划条件',exact:true}),save:page.getByRole('button',{name:'保存计划',exact:true})};
}

async function choosePlanOption(page,label,value){
 const trigger=page.getByRole('combobox',{name:label,exact:true});await trigger.click();
 await page.getByRole('listbox',{name:label,exact:true}).getByRole('option',{name:value,exact:true}).click();
 await expect(trigger).toContainText(value);
}

for(const width of [390,1280])test(`计划执行偏好在 ${width}px 保持选择并随主题提交`,async({page},info)=>{
 const {form,save}=await openPlan(page,width);
 await page.getByRole('checkbox',{name:'Webhook',exact:true}).check();
 await page.getByRole('radio',{name:'保守执行',exact:true}).check();
 await page.getByRole('checkbox',{name:'执行前人工确认',exact:true}).check();
 const concurrency=page.getByRole('spinbutton',{name:'并发任务数',exact:true});await concurrency.fill('7');await concurrency.press('Enter');await expect(concurrency).toHaveAttribute('aria-valuenow','7');
 const preferences=form.locator('[data-xui-checkbox-group-part="root"]');
 const size=page.getByRole('combobox',{name:'偏好控件尺寸',exact:true});await choosePlanOption(page,'偏好控件尺寸','大');
 await expect(preferences).toHaveAttribute('data-control-size','lg');
 const saved=page.locator('[aria-label="已保存计划"]');
 const brand=page.getByRole('checkbox',{name:'自定义组件主题',exact:true});await brand.uncheck();
 expect(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1)).toBe(true);
 await expect(page.getByRole('checkbox',{name:'Webhook',exact:true})).toBeChecked();await expect(page.getByRole('radio',{name:'保守执行',exact:true})).toBeChecked();
 await expect(page.getByRole('checkbox',{name:'执行前人工确认',exact:true})).toBeChecked();await expect(concurrency).toHaveAttribute('aria-valuenow','7');
 await brand.check();await save.click();
 await expect(saved).toContainText('"preferences"');await expect(saved).toContainText('"channels": [');
 await expect(saved).toContainText('"webhook"');await expect(saved).toContainText('"strategy": "conservative"');
 await expect(saved).toContainText('"reviewed": true');await expect(saved).toContainText('"concurrency": 7');
 expect(await form.evaluate(node=>new FormData(node).get('concurrency'))).toBe('7');
 expect(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1)).toBe(true);
 await page.screenshot({path:info.outputPath(`plan-preferences-${width}.png`),fullPage:true});
});
