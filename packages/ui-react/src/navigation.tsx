import {compoundPart,ControlSizeProvider,useControlSize,type ControlSize} from './foundation.js';
import {assertControllerProps} from './controller.js';
import {useOverlay,type WithController,type OverlayController} from './interaction-hooks.js';
import {type ControllerProps} from './controller.js';
import type {NavigationTone,NavigationVariant} from '@coffeehc/xui-runtime/navigation';
export type {NavigationTone,NavigationVariant} from '@coffeehc/xui-runtime/navigation';
import * as React from 'react';
import { useRender } from '@base-ui/react/use-render';
import { cx, branded } from './shared.js';
export function Nav({className,...props}: React.ComponentProps<'nav'>) { return <nav {...props} {...compoundPart('nav','root')} className={cx('xui-nav',className)} />; }
export type NavItemState = { selected:boolean; disabled:boolean; collapsed:boolean;tone?:NavigationTone;variant?:NavigationVariant };
export type NavItemProps = useRender.ComponentProps<'a',NavItemState,React.ComponentPropsWithRef<'a'>> & { selected?: boolean; disabled?: boolean; collapsed?: boolean;
  /** Warning changes local text/icon/indicator semantics and keeps the surface transparent. */
  tone?:NavigationTone;
  /** Text is transparent in default/hover/pressed/selected/disabled states. */
  variant?:NavigationVariant };
export function NavItem({selected,'aria-current':ariaCurrent,disabled,collapsed,tone='default',variant='default',className,render,ref,...props}: NavItemProps) {
  const renderCurrent=React.isValidElement<React.ComponentProps<'a'>>(render)?render.props['aria-current']:undefined;
  const current=selected === undefined ? ariaCurrent ?? renderCurrent : selected ? 'page' : undefined;
  const state={selected:current==='page',disabled:!!disabled,collapsed:!!collapsed,tone,variant};
  const element=useRender({defaultTagName:'a',render,ref,state,props:{...props,...compoundPart('nav','item'),'data-selected':current==='page',className:cx('xui-nav-item',className),'aria-current':current,'aria-disabled':disabled || undefined,'data-collapsed':collapsed,'data-tone':tone,'data-variant':variant}}) as React.ReactElement<React.ComponentProps<'a'> & {'data-collapsed'?:boolean;'data-tone'?:NavigationTone;'data-variant'?:NavigationVariant}>;
  const merged=element.props as React.ComponentProps<'a'>;
  // Capture guards run before a composed link's router handler. Enabled links
  // retain the browser's normal modifiers, target and download behavior.
  return React.cloneElement(element,{
    'aria-current':current,'aria-disabled':disabled || undefined,'data-collapsed':collapsed,'data-tone':tone,'data-variant':variant,
    href:disabled?undefined:merged.href,tabIndex:disabled?-1:merged.tabIndex,
    onClickCapture:(event:React.MouseEvent<HTMLAnchorElement>)=>{if(disabled){event.preventDefault();event.stopPropagation();}merged.onClickCapture?.(event);},
    onAuxClickCapture:(event:React.MouseEvent<HTMLAnchorElement>)=>{if(disabled){event.preventDefault();event.stopPropagation();}merged.onAuxClickCapture?.(event);},
    onKeyDownCapture:(event:React.KeyboardEvent<HTMLAnchorElement>)=>{if(disabled&&event.key==='Enter'){event.preventDefault();event.stopPropagation();}merged.onKeyDownCapture?.(event);},
  });
}

export {Breadcrumbs} from './breadcrumbs.js';
export type {BreadcrumbsProps,BreadcrumbItem,BreadcrumbLinkProps} from './breadcrumbs.js';
export {Pagination,type PaginationProps,type PaginationLabels} from './pagination.js';
export interface DisclosureIndicatorProps {open:boolean;className?:string}
/** Decorative default indicator; the trigger owns the accessible name/state. */
export function DisclosureIndicator({open,className}:DisclosureIndicatorProps){const size=useControlSize();return <svg {...compoundPart('disclosure','indicator')} data-control-size={size} data-expanded={open} className={cx('xui-disclosure-indicator',className)} data-open={open} aria-hidden="true" focusable="false" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="var(--icon-stroke-width)"><path d="m5 7 5 5 5-5"/></svg>;}
export type DisclosureProps=Omit<React.ComponentProps<'div'>,'onChange'|'title'> & {title:React.ReactNode;disabled?:boolean;controlSize?:ControlSize;
  /** 仅配置呈现，不替换展开、焦点与面板身份。 */
  triggerProps?:Pick<React.ComponentProps<'button'>,'className'|'style'|'aria-label'>;contentProps?:Pick<React.ComponentProps<'div'>,'className'|'style'>;
  /** Defaults to text; default explicitly retains the legacy shaded trigger. State and focus ownership are unchanged. */
  variant?:'default'|'text'}&ControllerProps<OverlayController,{open?:boolean;defaultOpen?:boolean;onOpenChange?:(open:boolean)=>void}>;
export function Disclosure({title,controller,open,defaultOpen,onOpenChange,disabled,variant='text',children,className,controlSize,triggerProps,contentProps,...props}:DisclosureProps){
  const state=useOverlay({controller,open,defaultOpen,onOpenChange}),expanded=state.open,id=React.useId(),trigger=React.useRef<HTMLButtonElement>(null),panel=React.useRef<HTMLDivElement>(null),focusWithin=React.useRef(false);
  React.useLayoutEffect(()=>{
    if(expanded)return;
    const body=panel.current,active=body?.ownerDocument.activeElement;
    // Applying hidden can blur a descendant before layout effects run. Keep that
    // ownership, but never override a focus target the host has chosen outside.
    if(body&&(body.contains(active??null)||focusWithin.current&&active===body.ownerDocument.body))trigger.current?.focus();
    focusWithin.current=false;
  },[expanded]);
  const size=useControlSize(controlSize),part=(part:'root'|'trigger'|'label'|'content')=>({...compoundPart('disclosure',part),'data-control-size':size,'data-expanded':expanded});
  return <ControlSizeProvider size={size}><div {...props} {...part('root')} className={cx('xui-disclosure',className)}><button {...triggerProps} {...part('trigger')} ref={trigger} type="button" className={cx('xui-disclosure-trigger',triggerProps?.className)} data-variant={variant} aria-expanded={expanded} aria-controls={id} disabled={disabled} onClick={()=>state.onOpenChange(!expanded,{reason:'trigger-press'})}><span {...part('label')} className="xui-disclosure-label">{title}</span><DisclosureIndicator open={expanded}/></button><div {...contentProps} {...part('content')} ref={panel} id={id} hidden={!expanded} className={cx('xui-disclosure-body',contentProps?.className)} onFocusCapture={()=>{focusWithin.current=true;}} onBlurCapture={event=>{if(!event.currentTarget.hidden)focusWithin.current=event.currentTarget.contains(event.relatedTarget);}}>{children}</div></div></ControlSizeProvider>;
}

export {Stepper, type StepperProps, type StepperStep,type StepperStatus} from './stepper.js';
