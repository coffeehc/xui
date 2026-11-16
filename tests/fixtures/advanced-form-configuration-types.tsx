import * as React from 'react';
import {Cascader,Transfer,ColorPicker,Rating,OTPInput,EditableText,MentionsInput} from '@coffeehc/xui-react/advanced-fields';
import {TagInput,DurationInput,TreeMultiSelect} from '@coffeehc/xui-react/creation-fields';
import {DateTimePicker} from '@coffeehc/xui-react/date-time';
import {Popover} from '@coffeehc/xui-react/popover';
import {Tooltip} from '@coffeehc/xui-react/tooltip';
import {HoverCard,InfoTip} from '@coffeehc/xui-react/preview';
import {Outline,TopNav} from '@coffeehc/xui-react/document-nav';
const change=()=>{};
const fields=<><Cascader label="地区" options={[]} value={[]} onValueChange={change} required readOnly controlSize="sm" form="record" fieldsetProps={{help:'说明'}}/>
 <Transfer label="成员" options={[]} value={[]} onValueChange={change} required readOnly renderLabel={option=><strong>{option.label}</strong>}/>
 <ColorPicker label="颜色" value="#112233" onValueChange={change} readOnly swatchLabel={color=>color}/><Rating label="评分" value={0} onValueChange={change} required renderIcon={score=>score}/>
 <OTPInput label="代码" value="" onValueChange={change} required readOnly/><EditableText label="标题" value="" onValueChange={change} readOnly saveLabel="确认"/>
 <MentionsInput label="备注" value="" onValueChange={change} options={[]} required readOnly fieldProps={{orientation:'horizontal'}}/>
 <TagInput label="标签" value={[]} onValueChange={change} required readOnly/><DurationInput label="时长" value={null} onValueChange={change} required readOnly units={['H','M','S']}/>
 <TreeMultiSelect label="渠道" value={[]} options={[]} onValueChange={change} required readOnly contentProps={{className:'channel-popup'}}/>
 <DateTimePicker label="时间" value={null} onValueChange={change} fieldProps={{labelActions:<button>帮助</button>}}/>
 <Popover.Root<string> controlSize="sm"><Popover.Trigger payload="record"/><Popover.Content portalProps={{keepMounted:true}}/></Popover.Root>
 <Tooltip.Root<string> controlSize="lg"><Tooltip.Trigger payload="record"/><Tooltip.Content portalProps={{keepMounted:true}}/></Tooltip.Root>
 <HoverCard.Root<string> controlSize="sm"><HoverCard.Trigger payload="record"/><HoverCard.Content portalProps={{keepMounted:true}}/></HoverCard.Root>
 <InfoTip label="说明" controlSize="lg" openOnHover={false} triggerProps={{title:"说明"}} contentProps={{positionerProps:{side:'right'}}}>正文</InfoTip>
 <Outline label="目录" items={[]} renderLabel={item=><strong>{item.label}</strong>}/><TopNav label="导航" sections={[]} rootProps={{defaultValue:null}}/>
 </>;
void fields;
// @ts-expect-error fieldsetProps 不能成为第二个禁用事实来源。
const invalid=<Cascader label="地区" value={[]} options={[]} onValueChange={change} fieldsetProps={{disabled:true}}/>;
void invalid;
