import * as React from 'react';
import {Cascader,Transfer,ColorPicker,Rating,OTPInput,EditableText,MentionsInput} from '@coffeehc/xui-react/advanced-fields';
import {TagInput,DurationInput,TreeMultiSelect} from '@coffeehc/xui-react/creation-fields';
import {DateTimePicker} from '@coffeehc/xui-react/date-time';
import {Breadcrumbs,Disclosure} from '@coffeehc/xui-react/navigation';
import {Outline,TopNav} from '@coffeehc/xui-react/document-nav';
import {Popover} from '@coffeehc/xui-react/popover';
import {Tooltip} from '@coffeehc/xui-react/tooltip';
import {HoverCard,InfoTip} from '@coffeehc/xui-react/preview';
import {Button} from '@coffeehc/xui-react/button';
import {Checkbox} from '@coffeehc/xui-react/forms';
import {ThemeScope,compileComponentTheme,Grid,Section,Stack,Toolbar} from '@coffeehc/xui-react/layout';
const regions=[{id:'cn',label:'中国',children:[{id:'sh',label:'上海'},{id:'hz',label:'杭州'}]}];
const people=[{id:'lin',label:'林杉'},{id:'chen',label:'陈禾'},{id:'fixed',label:'历史负责人',disabled:true}];
const css=compileComponentTheme('record-settings',[
 {component:'disclosure',part:'trigger',state:'expanded',style:{color:'var(--action-primary)'}},
 {component:'breadcrumbs',part:'current',style:{fontWeight:'var(--font-weight-heading)'}},
 {component:'topNav',part:'popup',style:{borderColor:'var(--action-primary)'}},
 {component:'outline',part:'link',state:'current',style:{color:'var(--action-primary)'}},
 {component:'transfer',part:'panel',style:{borderInlineStart:'var(--line-width-surface) solid var(--separator-line)',paddingInlineStart:'var(--space-control-gap)'}},
 {component:'otpInput',part:'slot',state:'current',style:{borderColor:'var(--action-primary)'}},
 {component:'treeMultiSelect',part:'popup',style:{borderColor:'var(--action-primary)'}},
 {component:'infoTip',part:'content',style:{borderColor:'var(--action-primary)'}},
]);
/** 同一记录的字段、确认值与提交结果贯穿主题、尺寸和只读切换，所有数据均为内存示例。 */
export function AdvancedRecordSettings(){
 const [themed,setThemed]=React.useState(true),[readOnly,setReadOnly]=React.useState(false),[disabled,setDisabled]=React.useState(false);
 const [title,setTitle]=React.useState('春季发布记录'),[region,setRegion]=React.useState(['cn','sh']),[owners,setOwners]=React.useState(['lin','legacy']);
 const [color,setColor]=React.useState('#4466aa'),[rating,setRating]=React.useState(3),[otp,setOTP]=React.useState('123456'),[note,setNote]=React.useState('请 @林杉 复核');
 const [tags,setTags]=React.useState(['待审核']),[duration,setDuration]=React.useState<number|null>(95),[channels,setChannels]=React.useState(['sh']);
 const [time,setTime]=React.useState<string|null>('2026-11-20T10:30'),[result,setResult]=React.useState('尚未保存记录配置');
 const common={readOnly,disabled},navigation=[{id:'record-fields',label:'记录字段'},{id:'record-review',label:'审核配置'}];
 return <><style>{css}</style><ThemeScope name={themed?'record-settings':'record-settings-default'}><Section title="记录配置" id="record-settings">
  <Stack gap="content"><Toolbar aria-label="记录呈现"><Checkbox label="记录主题" checked={themed} onChange={event=>setThemed(event.target.checked)}/><Checkbox label="只读记录" checked={readOnly} onChange={event=>setReadOnly(event.target.checked)}/><Checkbox label="禁用字段" checked={disabled} onChange={event=>setDisabled(event.target.checked)}/></Toolbar>
   <Breadcrumbs aria-label="记录路径" items={[{id:'workspace',label:'工作区',href:'#record-settings'},{id:'records',label:'记录',href:'#record-settings'},{id:'spring',label:title}]}/>
   <TopNav label="记录导航" sections={[{id:'record',label:'本条记录',columns:[{label:'配置位置',links:navigation.map(item=>({...item,href:'#'+item.id}))}]}]}/>
   <Outline label="记录大纲" items={navigation}/><EditableText {...common} label="记录标题" value={title} onValueChange={setTitle}/>
   <form aria-label="记录配置表单" onSubmit={event=>{event.preventDefault();const data=new FormData(event.currentTarget);setResult(`已保存 ${title}：地区 ${data.get('region')??'未提交'}，负责人 ${data.getAll('owners').join('、')}，标签 ${data.getAll('tags').join('、')}，时长 ${data.get('duration')??'未提交'} 秒。`);}}>
    <Stack gap="content"><Section title="记录字段" id="record-fields"><Grid minItemWidth="var(--layout-field-long-min)" gap="content">
     <Cascader {...common} label="归属地区" options={regions} value={region} onValueChange={setRegion} name="region" required fieldsetProps={{help:'选择到城市后提交地区身份。'}}/>
     <ColorPicker {...common} label="记录标记色" value={color} onValueChange={setColor} name="color" swatches={['#4466aa','#338866']} fieldProps={{help:'修改标记不影响记录身份。'}}/>
     <TagInput {...common} label="记录标签" value={tags} onValueChange={setTags} name="tags" required placeholder="输入标签后按 Enter"/>
     <DurationInput {...common} label="保留时长" value={duration} onValueChange={setDuration} name="duration" required/>
     <TreeMultiSelect {...common} label="可见地区" options={regions} value={channels} onValueChange={setChannels} name="channels" required/>
     <DateTimePicker {...common} label="计划审核时间" value={time} onValueChange={setTime} name="time" required/>
    </Grid></Section>
    <Disclosure title="审核配置" defaultOpen><Section title="审核配置" id="record-review"><Stack gap="content">
     <Transfer {...common} label="审核负责人" options={people} value={owners} onValueChange={setOwners} name="owners" required sourceLabel="候选人员" targetLabel="审核成员" renderDescription={option=>option.id==='lin'?'负责内容校对':null}/>
     <Grid minItemWidth="var(--layout-field-long-min)" gap="content"><Rating {...common} label="完成度评分" value={rating} onValueChange={setRating} name="rating" required/><OTPInput {...common} label="审核验证码" value={otp} onValueChange={setOTP} name="code" required/><MentionsInput {...common} label="审核备注" value={note} onValueChange={setNote} options={people} name="note" required/></Grid>
    </Stack></Section></Disclosure>
    <Toolbar><InfoTip label="保存范围" openOnHover={false}>配置只保存在当前页面；提交使用宿主确认的值。</InfoTip>
     <Popover.Root><Popover.Trigger render={<Button variant="outline"/>}>查看记录摘要</Popover.Trigger><Popover.Content><Popover.Title>{title}</Popover.Title><Popover.Description>当前记录的配置摘要</Popover.Description><p>{tags.join('、')} · {duration??0} 秒</p></Popover.Content></Popover.Root>
     <Tooltip.Provider><Tooltip.Root><Tooltip.Trigger render={<Button variant="text"/>}>校验说明</Tooltip.Trigger><Tooltip.Content>必填字段需要有效的已确认值。</Tooltip.Content></Tooltip.Root></Tooltip.Provider>
     <HoverCard.Root><HoverCard.Trigger href="#record-review">审核帮助</HoverCard.Trigger><HoverCard.Content>负责人可以在审核备注中被提及。</HoverCard.Content></HoverCard.Root>
     <Button type="submit">保存记录配置</Button>
    </Toolbar><output aria-label="记录保存结果">{result}</output></Stack>
   </form>
  </Stack>
 </Section></ThemeScope></>;
}
