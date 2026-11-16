import * as React from 'react';
import {Button} from './button.js';
import {Popover} from './popover.js';
import {Badge,EmptyState} from './feedback.js';
import {Typography} from './display.js';
import {Toolbar} from './layout.js';
import {hasContent} from './shared.js';

/** 已读事实由宿主更新，组件保持原始消息和稳定身份，只发送用户操作。 */
export interface NotificationCenterProps {
  label:string;items:readonly {id:string;title:string;description?:React.ReactNode;time?:React.ReactNode;read?:boolean;href?:string}[];
  onRead:(id:string)=>void;onMarkAllRead?:()=>void;feedback?:React.ReactNode;
}
export function NotificationCenter({label,items,onRead,onMarkAllRead,feedback}:NotificationCenterProps) {
  if(new Set(items.map(item=>item.id)).size!==items.length)throw new TypeError('NotificationCenter requires distinct message IDs');
  const unread=items.filter(item=>!item.read).length,title=React.useRef<HTMLHeadingElement>(null),rows=React.useRef(new Map<string,HTMLElement>());
  return <Popover.Root><Popover.Trigger render={<Button variant="outline"/>}>{label}（未读 {unread}）</Popover.Trigger>
    <Popover.Content className="xui-notification-center" positionerProps={{align:'end'}}>
      <Toolbar><Popover.Title ref={title} tabIndex={-1}>{label}</Popover.Title>
        {onMarkAllRead&&<Button variant="text" disabled={!unread} onClick={()=>{title.current?.focus();onMarkAllRead();}}>全部标为已读</Button>}
      </Toolbar>
      {feedback}
      <div className="xui-notification-list">{!items.length?<EmptyState title="暂无消息"/>:items.map(item=><article key={item.id} tabIndex={-1} aria-label={item.title}
        ref={node=>{if(node)rows.current.set(item.id,node);else rows.current.delete(item.id);}} data-unread={!item.read||undefined}>
        <Toolbar><strong>{item.href?<Typography.Link href={item.href} onClick={()=>{if(!item.read)onRead(item.id);}}>{item.title}</Typography.Link>:item.title}</strong>
          <Badge tone={item.read?'neutral':'info'}>{item.read?'已读':'未读'}</Badge></Toolbar>
        {hasContent(item.description)&&<div>{item.description}</div>}{hasContent(item.time)&&<div className="xui-help">{item.time}</div>}
        {!item.read&&<Button variant="text" onClick={()=>{rows.current.get(item.id)?.focus();onRead(item.id);}}>标为已读</Button>}
      </article>)}</div>
    </Popover.Content></Popover.Root>;
}
