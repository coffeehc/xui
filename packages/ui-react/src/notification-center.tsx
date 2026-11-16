import {useComponentPresentation,type ComponentPresentationProps} from './component-presentation.js';
import * as React from 'react';
import {Button} from './button.js';
import {Popover} from './popover.js';
import {Badge,EmptyState} from './feedback.js';
import {Typography} from './display.js';
import {Toolbar} from './layout.js';
import {hasContent} from './shared.js';

/** 已读事实由宿主更新，组件保持原始消息和稳定身份，只发送用户操作。 */
export interface NotificationCenterProps extends ComponentPresentationProps<'div'> {
  label:string;items:readonly {id:string;title:string;description?:React.ReactNode;time?:React.ReactNode;read?:boolean;href?:string}[];
  onRead:(id:string)=>void;onMarkAllRead?:()=>void;feedback?:React.ReactNode;disabled?:boolean;readOnly?:boolean;labels?:{read?:string;unread?:string;markRead?:string;markAll?:string;empty?:React.ReactNode};renderTrigger?:(unread:number)=>React.ReactNode;
}
export function NotificationCenter({controlSize,rootProps,label,items,onRead,onMarkAllRead,feedback,disabled,readOnly,labels,renderTrigger}:NotificationCenterProps) {
  const presentation=useComponentPresentation('notificationCenter',controlSize);
  if(new Set(items.map(item=>item.id)).size!==items.length)throw new TypeError('NotificationCenter requires distinct message IDs');
  const unread=items.filter(item=>!item.read).length,title=React.useRef<HTMLHeadingElement>(null),rows=React.useRef(new Map<string,HTMLElement>());
  return presentation.wrap(<Popover.Root><Popover.Trigger {...presentation.part('trigger')} disabled={disabled} aria-label={`${label}（${labels?.unread??'未读'} ${unread}）`} render={<Button variant="outline"/>}>{renderTrigger?renderTrigger(unread):`${label}（${labels?.unread??'未读'} ${unread}）`}</Popover.Trigger>
    <Popover.Content {...presentation.root(rootProps,"xui-notification-center")} data-disabled={disabled||undefined} data-readonly={readOnly||undefined} positionerProps={{align:'end'}}>
      <Toolbar {...presentation.part('header')}><Popover.Title {...presentation.part('title')} ref={title} tabIndex={-1}>{label}</Popover.Title>
        {onMarkAllRead&&<Button {...presentation.part('markAll')} variant="text" disabled={disabled||readOnly||!unread} onClick={()=>{if(disabled||readOnly||!unread)return;title.current?.focus();onMarkAllRead();}}>{labels?.markAll??'全部标为已读'}</Button>}
      </Toolbar>
      {hasContent(feedback)&&<div {...presentation.part('feedback')}>{feedback}</div>}
      <div {...presentation.part('list')} className="xui-notification-list">{!items.length?<EmptyState title={labels?.empty??'暂无消息'}/>:items.map(item=><article {...presentation.part('item')} key={item.id} tabIndex={-1} aria-label={item.title}
        ref={node=>{if(node)rows.current.set(item.id,node);else rows.current.delete(item.id);}} data-unread={!item.read||undefined}>
        <Toolbar {...presentation.part('itemHeader')}><strong {...presentation.part('itemTitle')}>{item.href?<Typography.Link href={item.href} onClick={()=>{if(!disabled&&!readOnly&&!item.read)onRead(item.id);}}>{item.title}</Typography.Link>:item.title}</strong>
          <Badge {...presentation.part('badge')} tone={item.read?'neutral':'info'}>{item.read?(labels?.read??'已读'):(labels?.unread??'未读')}</Badge></Toolbar>
        {hasContent(item.description)&&<div {...presentation.part('description')}>{item.description}</div>}{hasContent(item.time)&&<div {...presentation.part('time')} className="xui-help">{item.time}</div>}
        {!item.read&&<Button {...presentation.part('markRead')} disabled={disabled||readOnly} variant="text" onClick={()=>{if(disabled||readOnly)return;rows.current.get(item.id)?.focus();onRead(item.id);}}>{labels?.markRead??'标为已读'}</Button>}
      </article>)}</div>
    </Popover.Content></Popover.Root>);
}
