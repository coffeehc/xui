import * as React from 'react';
import {Stack,ControlSizeProvider,type ControlSize} from '@coffeehc/xui-react/layout';
import {Field,Checkbox,Switch,SelectableCard} from '@coffeehc/xui-react/forms';
import {CheckboxGroup,RadioGroup} from '@coffeehc/xui-react/choice-group';
import {NumberInput} from '@coffeehc/xui-react/text-inputs';
import {Slider} from '@coffeehc/xui-react/slider';
import {Typography} from '@coffeehc/xui-react/display';

export interface PlanPreferencesValue {channels:string[];strategy:string;enabled:boolean;keepFailed:boolean;reviewed:boolean;concurrency:number|null}
const channels=[{key:'email',label:'邮件'},{key:'webhook',label:'Webhook'}];
const strategies=[{key:'balanced',label:'均衡执行'},{key:'conservative',label:'保守执行'}];
/** 页面持有唯一计划值；两个数值入口共用同一并发参数。 */
export function PlanPreferences({value,onChange,size}:{value:PlanPreferencesValue;onChange:(next:PlanPreferencesValue)=>void;size:ControlSize}){
 return <ControlSizeProvider size={size}><Stack>
  <Typography.Heading level={3}>执行偏好</Typography.Heading>
  <Switch name="enabled" value="yes" label="启用计划" description="保存后允许调度。" checked={value.enabled} onChange={event=>onChange({...value,enabled:event.target.checked})}/>
  <CheckboxGroup legend="通知渠道" name="channels" required requiredMessage="至少选择一个通知渠道" options={channels} value={value.channels} onValueChange={channels=>onChange({...value,channels})} selectAll="全部渠道" orientation="vertical"
   renderLabel={option=><strong>{option.label}</strong>} renderDescription={option=>option.key==='email'?'发送到值班邮箱。':'发送到已配置的接收地址。'}/>
  <RadioGroup legend="执行策略" name="strategy" options={strategies} required value={value.strategy} onValueChange={strategy=>onChange({...value,strategy})} orientation="vertical"
   renderDescription={option=>option.key==='balanced'?'按可用容量并行。':'等待上一批完成后继续。'}/>
  <Checkbox name="keep-failed" value="yes" label="失败时保留结果" description="便于后续复核。" checked={value.keepFailed} onChange={event=>onChange({...value,keepFailed:event.target.checked})}/>
  <SelectableCard type="checkbox" name="reviewed" value="yes" label="执行前人工确认" description="新批次等待人工确认。" checked={value.reviewed} onChange={event=>onChange({...value,reviewed:event.target.checked})}/>
  <Field label="并发任务数"><NumberInput name="concurrency" value={value.concurrency} onValueChange={concurrency=>onChange({...value,concurrency})} min={1} max={12} required suffix="个" incrementLabel="增加并发" decrementLabel="减少并发"/></Field>
  <Slider.Root value={value.concurrency??1} onValueChange={concurrency=>onChange({...value,concurrency})} min={1} max={12} step={1}>
   <Slider.Label>调整并发任务数</Slider.Label><Slider.Value/>
   <Slider.Control><Slider.Track><Slider.Indicator/></Slider.Track><Slider.Thumb index={0}/></Slider.Control>
  </Slider.Root>
 </Stack></ControlSizeProvider>;
}
