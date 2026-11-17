import * as React from 'react';
import {VirtualList} from './collection-tools.js';
import {Button} from './button.js';
import {Toolbar} from './layout.js';
import {EmptyState} from './feedback.js';
import {hasContent} from './shared.js';
import {useComponentPresentation,type ComponentPresentationProps} from './component-presentation.js';
export interface LogEntry {id:string;message:string;time?:React.ReactNode;level?:string}
export interface LogStreamProps extends ComponentPresentationProps<'section'> {
 label:string;entries:readonly LogEntry[];height:number;rowHeight:number;maxEntries?:number;
 follow?:boolean;defaultFollow?:boolean;onFollowChange?:(follow:boolean)=>void;pauseLabel?:string;resumeLabel?:string;emptyLabel?:string;omittedLabel?:(count:number)=>React.ReactNode;renderEntry?:(entry:LogEntry)=>React.ReactNode;
}
/** 固定行高、限定保留窗口的日志投影；不创建连接或持久缓存，原始日志归宿主。 */
export function LogStream({label,entries,height,rowHeight,maxEntries=1000,follow,defaultFollow=true,onFollowChange,pauseLabel='暂停跟随',resumeLabel='继续跟随',emptyLabel='暂无日志',omittedLabel=count=>`前 ${count} 条未在当前窗口显示`,renderEntry,controlSize,rootProps}:LogStreamProps){
 if(!Number.isSafeInteger(maxEntries)||maxEntries<1)throw new RangeError('LogStream maxEntries must be a positive integer');
 if(!Number.isFinite(height)||height<=0||!Number.isFinite(rowHeight)||rowHeight<=0)throw new RangeError('LogStream requires positive viewport and row heights');
 if(entries.some(entry=>!entry.id)||new Set(entries.map(entry=>entry.id)).size!==entries.length)throw new TypeError('Log identities must be distinct');
 const presentation=useComponentPresentation('logStream',controlSize),root=React.useRef<HTMLElement>(null),[localFollow,setLocalFollow]=React.useState(defaultFollow),following=follow??localFollow;
 const visible=entries.slice(-maxEntries),omitted=entries.length-visible.length,previous=React.useRef<readonly LogEntry[]>(visible),position=React.useRef(0);
 const change=(next:boolean)=>{if(next===following)return;if(follow===undefined)setLocalFollow(next);onFollowChange?.(next);};
 React.useLayoutEffect(()=>{
  const node=root.current?.querySelector<HTMLElement>('.xui-virtual-list');if(!node){previous.current=visible;return;}
  if(following)node.scrollTop=node.scrollHeight;
  else{const offset=node.scrollTop,old=previous.current[Math.floor(offset/rowHeight)],index=old?visible.findIndex(item=>item.id===old.id):-1;if(index>=0)node.scrollTop=index*rowHeight+offset%rowHeight;}
  position.current=node.scrollTop;previous.current=visible;
 },[entries,maxEntries,following,rowHeight,height]);
 return presentation.wrap(<section {...presentation.root(rootProps,'xui-log-stream')} ref={root} aria-label={label} data-follow={following} onScrollCapture={event=>{const node=event.target;if(!(node instanceof HTMLElement)||!node.classList.contains('xui-virtual-list'))return;position.current=node.scrollTop;const bottom=node.scrollHeight-node.clientHeight-node.scrollTop<=rowHeight;change(bottom);}}><Toolbar {...presentation.part('toolbar')}><strong>{label}</strong><Button variant="text" aria-pressed={following} onClick={()=>change(!following)}>{following?pauseLabel:resumeLabel}</Button>{omitted>0&&<span className="xui-help">{omittedLabel(omitted)}</span>}</Toolbar>{visible.length?<VirtualList label={label} items={visible} height={height} itemHeight={rowHeight} itemKey={entry=>entry.id} rootProps={presentation.part('viewport')} renderItem={entry=><div {...presentation.part('entry')} className="xui-log-entry" data-log-id={entry.id} data-level={entry.level}>{renderEntry?renderEntry(entry):<>{hasContent(entry.time)&&<span {...presentation.part('time')} className="xui-help">{entry.time}</span>}{hasContent(entry.level)&&<span {...presentation.part('level')} className="xui-log-level">{entry.level}</span>}<span {...presentation.part('message')} className="xui-log-message">{entry.message}</span></>}</div>}/>:<div {...presentation.part('empty')}><EmptyState title={emptyLabel}/></div>}</section>);
}
