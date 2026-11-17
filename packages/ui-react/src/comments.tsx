import * as React from 'react';
import {Comment} from './content-display.js';
import {Button} from './button.js';
import {Textarea,Field} from './forms.js';
import {EmptyState} from './feedback.js';
import {hasContent} from './shared.js';
import {useComponentPresentation,type ComponentPresentationProps} from './component-presentation.js';
export interface CommentReaction {id:string;label:string;emoji:string;count:number;active?:boolean}
export interface CommentMessage {id:string;author:React.ReactNode;body:React.ReactNode;avatar?:React.ReactNode;time?:React.ReactNode;reactions?:readonly CommentReaction[]}
export interface CommentThreadData {id:string;title?:React.ReactNode;resolved?:boolean;comments:readonly CommentMessage[]}
const CommentsContext=React.createContext<{disabled?:boolean;readOnly?:boolean}>({});
function distinct(items:readonly {id:string}[]){if(items.some(item=>!item.id)||new Set(items.map(item=>item.id)).size!==items.length)throw new TypeError('Comment identities must be nonempty and distinct');}
export interface CommentComposerProps extends ComponentPresentationProps<'div'> {
 label:string;value:string;onValueChange:(value:string)=>void;onSubmit:(value:string)=>void;
 disabled?:boolean;readOnly?:boolean;pending?:boolean;submitLabel?:string;placeholder?:string;feedback?:React.ReactNode;name?:string;form?:string;
}
/** 宿主确认评论和清空草稿；提交意图不会提前显示成功或吞掉失败后的草稿。 */
export function CommentComposer({label,value,onValueChange,onSubmit,disabled,readOnly,pending=false,submitLabel='发送',placeholder,feedback,name,form,controlSize,rootProps}:CommentComposerProps){
 const inherited=React.useContext(CommentsContext),locked=!!(disabled||inherited.disabled||readOnly||inherited.readOnly||pending),presentation=useComponentPresentation('comments',controlSize);
 const send=()=>{if(!locked&&value.trim())onSubmit(value);};
 return presentation.wrap(<div {...presentation.root(rootProps,'xui-comment-composer')} aria-busy={pending} data-readonly={readOnly||inherited.readOnly||undefined} data-disabled={disabled||inherited.disabled||pending||undefined}><Field.Root><Field.Header><Field.Label>{label}</Field.Label></Field.Header><Field.Control><Textarea {...presentation.part('input')} value={value} name={name} form={form} placeholder={placeholder} disabled={disabled||inherited.disabled||pending} readOnly={readOnly||inherited.readOnly} rows={2} autoResize={{maxRows:8}} onChange={event=>{if(!locked)onValueChange(event.target.value);}} onKeyDown={event=>{if(!event.defaultPrevented&&!event.nativeEvent.isComposing&&event.keyCode!==229&&!event.altKey&&event.key==='Enter'&&(event.ctrlKey||event.metaKey)){event.preventDefault();send();}}}/></Field.Control></Field.Root><div {...presentation.part('actions')} className="xui-inline-actions"><Button {...presentation.part('submit')} disabled={locked||!value.trim()} onClick={send}>{submitLabel}</Button>{hasContent(feedback)&&<div {...presentation.part('feedback')} role="status">{feedback}</div>}</div></div>);
}
export interface CommentThreadProps extends ComponentPresentationProps<'section'> {thread:CommentThreadData;label?:string;disabled?:boolean;readOnly?:boolean;onResolve?:(id:string,resolved:boolean)=>void;onReact?:(threadId:string,commentId:string,reactionId:string,active:boolean)=>void;resolveLabel?:string;reopenLabel?:string;children?:React.ReactNode}
/** 线程、解决状态和反应计数由宿主提供；所有操作只发出带身份的意图。 */
export function CommentThread({thread,label='评论线程',disabled,readOnly,onResolve,onReact,resolveLabel='标记已解决',reopenLabel='重新打开',children,controlSize,rootProps}:CommentThreadProps){
 const inherited=React.useContext(CommentsContext),state={disabled:disabled||inherited.disabled,readOnly:readOnly||inherited.readOnly},locked=state.disabled||state.readOnly,presentation=useComponentPresentation('comments',controlSize);
 distinct(thread.comments);for(const message of thread.comments){distinct(message.reactions??[]);if(message.reactions?.some(item=>!Number.isSafeInteger(item.count)||item.count<0))throw new RangeError('Reaction count must be a nonnegative integer');}
 return presentation.wrap(<CommentsContext value={state}><section {...presentation.root(rootProps,'xui-comment-thread')} aria-label={label} data-readonly={state.readOnly||undefined} data-disabled={state.disabled||undefined} data-resolved={thread.resolved||undefined}><header {...presentation.part('actions')} className="xui-inline-actions">{hasContent(thread.title)&&<strong>{thread.title}</strong>}{onResolve&&<Button variant="text" disabled={locked} aria-pressed={!!thread.resolved} onClick={()=>{if(!locked)onResolve(thread.id,!thread.resolved);}}>{thread.resolved?reopenLabel:resolveLabel}</Button>}</header><div {...presentation.part('replies')}>{thread.comments.map(message=><Comment key={message.id} rootProps={{...presentation.part('comment'),'data-comment-id':message.id}} author={message.author} avatar={message.avatar} time={message.time} actions={message.reactions?.map(reaction=><Button key={reaction.id} variant="text" aria-label={reaction.label} aria-pressed={!!reaction.active} disabled={locked||!onReact} onClick={()=>{if(!locked)onReact?.(thread.id,message.id,reaction.id,!reaction.active);}}><span aria-hidden="true">{reaction.emoji}</span> {reaction.count}</Button>)}>{message.body}</Comment>)}</div>{children}</section></CommentsContext>);
}
export interface CommentsProps extends ComponentPresentationProps<'section'> {label:string;threads:readonly CommentThreadData[];disabled?:boolean;readOnly?:boolean;emptyLabel?:string;onResolve?:CommentThreadProps['onResolve'];onReact?:CommentThreadProps['onReact'];renderComposer?:(thread:CommentThreadData)=>React.ReactNode;children?:React.ReactNode}
export function Comments({label,threads,disabled,readOnly,emptyLabel='暂无评论',onResolve,onReact,renderComposer,children,controlSize,rootProps}:CommentsProps){
 const presentation=useComponentPresentation('comments',controlSize);distinct(threads);
 return presentation.wrap(<CommentsContext value={{disabled,readOnly}}><section {...presentation.root(rootProps,'xui-comments')} aria-label={label} data-readonly={readOnly||undefined} data-disabled={disabled||undefined}>{threads.length?threads.map(thread=><CommentThread key={thread.id} thread={thread} onResolve={onResolve} onReact={onReact}>{renderComposer?.(thread)}</CommentThread>):<EmptyState title={emptyLabel}/>} {children}</section></CommentsContext>);
}
