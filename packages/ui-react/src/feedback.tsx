import * as React from 'react';
import { cx, hasContent } from './shared.js';
import {Button} from './button.js';
import {compoundPart,ControlSizeProvider,useControlSize,type ControlSize} from './foundation.js';
type FeedbackSize={controlSize?:ControlSize};
import {type ResourceState,type ResourceController} from '@coffeehc/xui-runtime/loading';
/** Surface skin with default card spacing, or explicit none for host-composed content. */
export type SurfaceProps=React.ComponentProps<'section'>&FeedbackSize&{padding?:'default'|'none'};
export function Surface({className,padding='default',controlSize,...props}:SurfaceProps) {const size=useControlSize(controlSize);return <ControlSizeProvider size={size}><section {...props} {...compoundPart('surface','root')} data-control-size={size} className={cx('xui-surface',className)} data-padding={padding}/></ControlSizeProvider>;}
/** heading、icon、actions 是内容槽；原生 title 属性仍属于根节点。 */
export type AlertProps = React.ComponentProps<'div'> & FeedbackSize & {tone?: 'info'|'success'|'warning'|'error';heading?:React.ReactNode;icon?:React.ReactNode;actions?:React.ReactNode};
export function Alert({tone='info',className,controlSize,heading,icon,actions,children,...props}: AlertProps) {
 const size=useControlSize(controlSize),part=(name:'root'|'icon'|'content'|'heading'|'body'|'actions')=>({...compoundPart('alert',name),'data-control-size':size,'data-tone':tone});
 return <ControlSizeProvider size={size}><div role={tone==='error'?'alert':'status'} {...props} {...part('root')} className={cx('xui-alert',className)}>
  {hasContent(icon)&&<span {...part('icon')} className="xui-feedback-icon" aria-hidden="true">{icon}</span>}
  <div {...part('content')} className="xui-feedback-body">{hasContent(heading)&&<strong {...part('heading')} className="xui-strong">{heading}</strong>}{hasContent(children)&&<div {...part('body')}>{children}</div>}</div>
  {hasContent(actions)&&<div {...part('actions')} className="xui-feedback-actions">{actions}</div>}
 </div></ControlSizeProvider>;
}

/** Passive metadata or an explicit semantic status; neutral keeps plain text styling. */
export type BadgeTone = 'neutral'|'info'|'success'|'warning'|'error';
export type StatusDotProps = Omit<React.ComponentProps<'span'>,'children'> & FeedbackSize & { tone?: BadgeTone; label?: string };
export function StatusDot({tone='neutral',label,className,controlSize,...props}:StatusDotProps) {
  const size=useControlSize(controlSize);return <span {...props} {...compoundPart('statusDot','root')} data-control-size={size} data-tone={tone} className={cx('xui-status-dot',className)}
    role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}/>;
}
export type BadgeVariant='plain'|'soft';
/** Standard span attributes plus a status tone; no live region or focus behavior is added. */
export type BadgeProps = Omit<React.ComponentProps<'span'>,'color'> & FeedbackSize & {
 tone?:BadgeTone;
 /** Omitted keeps the tone's existing presentation: neutral/plain, status/soft. */
 variant?:BadgeVariant;
 /** Explicit foreground, e.g. var(--action-primary) for a neutral update notice; no background or font change. */
 color?:React.CSSProperties['color'];
};
/** Render passive status text; the host supplies its label and any status icon. */
export function Badge({tone='neutral',variant=tone==='neutral'?'plain':'soft',color,style,className,controlSize,...props}:BadgeProps){const size=useControlSize(controlSize);return <span {...props} {...compoundPart('badge','root')} data-control-size={size} className={cx('xui-badge',className)} data-tone={tone} data-variant={variant} style={color===undefined?style:{...style,color}}/>;}
export function Skeleton({className,controlSize,...props}:React.ComponentProps<'div'>&FeedbackSize){const size=useControlSize(controlSize);return <div aria-hidden="true" {...props} {...compoundPart('skeleton','root')} data-control-size={size} className={cx('xui-skeleton',className)}/>;}
/** Decorative theme-colored open arc. Supply busy text outside it; reduced motion keeps the arc still. */
export function Spinner({className,controlSize,...props}:React.ComponentProps<'span'>&FeedbackSize){const size=useControlSize(controlSize);return <span aria-hidden="true" {...props} {...compoundPart('spinner','root')} data-control-size={size} className={cx('xui-spinner',className)}/>;}
export function Progress({className,controlSize,...props}:React.ComponentProps<'progress'>&FeedbackSize){const size=useControlSize(controlSize);return <progress {...props} {...compoundPart('progress','root')} data-control-size={size} className={cx('xui-progress',className)}/>;}
/** Block feedback centers in its allocated content region (not the window).
 * Inline feedback stays beside the existing action/count without taking over content. */
export type LoadingStateProps=React.ComponentProps<'div'>&FeedbackSize&{layout?:'block'|'inline';/** undefined 使用装饰 Spinner；null 隐藏图标。 */icon?:React.ReactNode};
export function LoadingState({children='Loading…',layout='block',className,controlSize,icon,...props}:LoadingStateProps){
 const size=useControlSize(controlSize),content=icon===undefined?<Spinner/>:icon;
 return <ControlSizeProvider size={size}><div role="status" {...props} {...compoundPart('loadingState','root')} data-control-size={size} data-layout={layout} className={cx('xui-state xui-loading-state',className)}>{hasContent(content)&&<span {...compoundPart('loadingState','icon')} data-control-size={size} className="xui-feedback-icon" aria-hidden="true">{content}</span>}<div {...compoundPart('loadingState','label')} data-control-size={size} className="xui-loading-label">{children}</div></div></ControlSizeProvider>;
}
export type EmptyStateProps=Omit<React.ComponentProps<'div'>,'title'> & FeedbackSize & {title:React.ReactNode;action?:React.ReactNode;icon?:React.ReactNode;align?:'start'|'center'};
export function EmptyState({title,children,action,icon,align='start',className,controlSize,...props}:EmptyStateProps){
 const size=useControlSize(controlSize),part=(name:'root'|'icon'|'title'|'description'|'actions')=>({...compoundPart('emptyState',name),'data-control-size':size});
 return <ControlSizeProvider size={size}><div {...props} {...part('root')} data-align={align} className={cx('xui-state xui-empty-state',className)}>{hasContent(icon)&&<span {...part('icon')} className="xui-icon-container xui-state-icon" aria-hidden="true">{icon}</span>}<strong {...part('title')} className="xui-strong">{title}</strong>{hasContent(children)&&<div {...part('description')} className="xui-feedback-body">{children}</div>}{hasContent(action)&&<div {...part('actions')} className="xui-feedback-actions">{action}</div>}</div></ControlSizeProvider>;
}
/** 重试与其他动作均由宿主接线，组件不发请求或维护 pending 状态。 */
export type ErrorStateProps=Omit<React.ComponentProps<'div'>,'title'> & FeedbackSize & {title:React.ReactNode;icon?:React.ReactNode;actions?:React.ReactNode;onRetry?:()=>void;retryLabel?:string;retryDisabled?:boolean};
export function ErrorState({title,children,onRetry,retryLabel='Retry',retryDisabled,icon,actions,className,controlSize,...props}:ErrorStateProps){
 const size=useControlSize(controlSize),part=(name:'root'|'icon'|'title'|'description'|'actions'|'retryButton')=>({...compoundPart('errorState',name),'data-control-size':size});
 return <ControlSizeProvider size={size}><div role="alert" {...props} {...part('root')} className={cx('xui-state xui-state-error',className)}>{hasContent(icon)&&<span {...part('icon')} className="xui-feedback-icon" aria-hidden="true">{icon}</span>}<strong {...part('title')} className="xui-strong">{title}</strong>{hasContent(children)&&<div {...part('description')} className="xui-feedback-body">{children}</div>}{(onRetry||hasContent(actions))&&<div {...part('actions')} className="xui-feedback-actions">{onRetry&&<Button {...part('retryButton')} variant="outline" disabled={retryDisabled} onClick={onRetry}>{retryLabel}</Button>}{actions}</div>}</div></ControlSizeProvider>;
}
/** Reserved keeps the existing bounded slot; flow grows only for actual feedback and does not create a scroll owner. */
export type DataRegionProps=React.ComponentProps<'section'>&FeedbackSize&{busy?:boolean;feedback?:React.ReactNode;feedbackLayout?:'reserved'|'flow'};
export function DataRegion({busy=false,children,feedback,feedbackLayout='reserved',className,controlSize,...props}:DataRegionProps){const size=useControlSize(controlSize);return <ControlSizeProvider size={size}><section {...props} {...compoundPart('dataRegion','root')} data-control-size={size} aria-busy={busy} data-waiting={busy&&!hasContent(children)} className={cx('xui-data-region',className)}>{children}{feedback!==undefined&&<div {...compoundPart('dataRegion','feedback')} data-control-size={size} className="xui-feedback-slot" data-layout={feedbackLayout}>{feedback}</div>}</section></ControlSizeProvider>;}
/** External owner chooses key, loader and lifetime. The hook only subscribes. */
export function useResource<T>(controller:ResourceController<T>){return React.useSyncExternalStore(controller.subscribe,controller.getState,controller.getState);}
export interface RenderBoundaryProps{children:React.ReactNode;resetKey?:unknown;fallback:(error:Error,reset:()=>void)=>React.ReactNode;onError?:(error:Error,info:React.ErrorInfo)=>void}
/** Render exceptions are not Promise rejections; never retries requests. */
export class RenderBoundary extends React.Component<RenderBoundaryProps,{error:Error|null}>{
  state={error:null as Error|null};
  static getDerivedStateFromError(error:Error){return {error};}
  componentDidCatch(error:Error,info:React.ErrorInfo){this.props.onError?.(error,info);}
  componentDidUpdate(previous:RenderBoundaryProps){if(previous.resetKey!==this.props.resetKey&&this.state.error)this.setState({error:null});}
  render(){return this.state.error?this.props.fallback(this.state.error,()=>this.setState({error:null})):this.props.children;}
}
