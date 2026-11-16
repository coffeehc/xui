import * as React from 'react';
import {Button} from './button.js';
import {Progress,StatusDot} from './feedback.js';
import {Typography} from './display.js';
import {compoundPart,ControlSizeProvider,useControlSize,type ControlSize} from './foundation.js';
import {cx,hasContent} from './shared.js';

/** 水平或垂直的语义分隔线，可用标签说明相邻内容分组。 */
export interface DividerProps {orientation?:'horizontal'|'vertical';label?:string}
export function Divider({orientation='horizontal',label}:DividerProps) {
  return <div className="xui-divider" role="separator" aria-orientation={orientation} aria-label={label} data-orientation={orientation}>{label&&<span>{label}</span>}</div>;
}

/** 时间线按宿主给出的顺序呈现事件，状态由真实记录提供。 */
export interface TimelineProps {
  label:string; items:readonly {id:string;title:React.ReactNode;time?:React.ReactNode;children?:React.ReactNode;status?:'neutral'|'success'|'warning'|'error'}[];
}
export function Timeline({label,items}:TimelineProps) {
  return <ol aria-label={label} className="xui-timeline">{items.map(item=><li key={item.id}>
    <StatusDot tone={item.status??'neutral'}/><div><strong>{item.title}</strong>{item.time!=null&&<div className="xui-help">{item.time}</div>}{item.children}</div>
  </li>)}</ol>;
}

/** 评论使用 article 边界，作者、时间、操作与回复内容均由宿主提供。 */
export interface CommentProps {author:React.ReactNode;avatar?:React.ReactNode;time?:React.ReactNode;actions?:React.ReactNode;children:React.ReactNode}
export function Comment({author,avatar,time,actions,children}:CommentProps) {
  const id=React.useId();
  return <article aria-labelledby={id} className="xui-comment">{avatar&&<div>{avatar}</div>}<div className="xui-comment-content">
    <header className="xui-inline-actions"><strong id={id}>{author}</strong>{time&&<span className="xui-help">{time}</span>}</header>
    <div>{children}</div>{actions&&<footer className="xui-inline-actions">{actions}</footer>}
  </div></article>;
}

/** 完成、失败或权限结果的持久页面区域；临时反馈仍由 Toast 负责。 */
export interface ResultProps extends Omit<React.ComponentProps<'section'>,'title'|'children'> {title:React.ReactNode;description?:React.ReactNode;icon?:React.ReactNode;actions?:React.ReactNode;tone?:'neutral'|'success'|'warning'|'error';controlSize?:ControlSize}
export function Result({title,description,icon,actions,tone='neutral',controlSize,className,...props}:ResultProps) {
 const id=React.useId(),size=useControlSize(controlSize),part=(name:'root'|'icon'|'title'|'description'|'actions')=>({...compoundPart('result',name),'data-control-size':size,'data-tone':tone});
 return <ControlSizeProvider size={size}><section aria-labelledby={id} {...props} {...part('root')} className={cx('xui-result',className)}>{hasContent(icon)&&<div {...part('icon')} aria-hidden="true">{icon}</div>}
  <h2 {...part('title')} id={id} className="xui-heading" data-visual-role="section">{title}</h2>{hasContent(description)&&<div {...part('description')}>{description}</div>}
  {hasContent(actions)&&<div {...part('actions')} className="xui-inline-actions">{actions}</div>}
 </section></ControlSizeProvider>;
}

/** 按字面量、不区分大小写高亮，多个词优先匹配较长词，不解析 HTML。 */
export interface HighlightProps {text:string;query:string|readonly string[]}
export function Highlight({text,query}:HighlightProps) {
  const terms=[...new Set((typeof query==='string'?[query]:query).filter(Boolean))].sort((a,b)=>b.length-a.length);
  if(!terms.length)return <>{text}</>;
  const pattern=new RegExp('('+terms.map(term=>term.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')','giu');
  return <>{text.split(pattern).map((part,index)=>index%2?<mark className="xui-highlight" key={index}>{part}</mark>:part)}</>;
}

/** 按 Unicode 码点收起长文，展开后保留完整正文与同一操作入口。 */
export interface ExpandableTextProps {text:string;limit?:number;expandLabel?:string;collapseLabel?:string}
export function ExpandableText({text,limit=180,expandLabel='展开全文',collapseLabel='收起全文'}:ExpandableTextProps) {
  if(!Number.isInteger(limit)||limit<1)throw new RangeError('ExpandableText limit must be a positive integer');
  const [expanded,setExpanded]=React.useState(false),id=React.useId(),characters=Array.from(text),long=characters.length>limit;
  return <div className="xui-expandable-text"><div id={id}>{long&&!expanded?characters.slice(0,limit).join('')+'…':text}</div>
    {long&&<Button variant="text" aria-expanded={expanded} aria-controls={id} onClick={()=>setExpanded(!expanded)}>{expanded?collapseLabel:expandLabel}</Button>}
  </div>;
}

/** 附件卡展示字节数、宿主上传状态与下载入口，组件不发起上传或删除请求。 */
export interface FileCardProps {
  name:string;size?:number;href?:string;onRemove?:()=>void;removeLabel?:string;
  status?:'ready'|'uploading'|'error';progress?:number;
}
export function FileCard({name,size,href,onRemove,removeLabel='移除附件',status='ready',progress}:FileCardProps) {
  if(size!==undefined&&(!Number.isFinite(size)||size<0))throw new RangeError('FileCard size must be a nonnegative byte count');
  if(progress!==undefined&&(!Number.isFinite(progress)||progress<0||progress>100))throw new RangeError('FileCard progress must be 0..100');
  const units=['B','KB','MB','GB','TB'],unit=size?Math.min(4,Math.floor(Math.log(size)/Math.log(1024))):0;
  const bytes=size===undefined?null:`${Number((size/1024**Math.max(0,unit)).toFixed(1))} ${units[Math.max(0,unit)]}`;
  return <article className="xui-file-card" aria-label={name} data-status={status}>
    <strong>{href&&status==='ready'?<Typography.Link href={href} download={name}>{name}</Typography.Link>:name}</strong>
    {bytes&&<span className="xui-help">{bytes}</span>}
    {status==='uploading'&&<Progress aria-label={`${name} 上传进度`} max={100} value={progress}/>}
    {status==='error'&&<span className="xui-error">上传失败</span>}
    {onRemove&&<Button variant="text" tone="danger" aria-label={`${removeLabel} ${name}`} onClick={onRemove}>{removeLabel}</Button>}
  </article>;
}
