import {assertControllerProps} from './controller.js';
import {createNavigationPresentationController,type NavigationPresentationController} from '@coffeehc/xui-runtime/interaction';
import {useOwnedController,type ControllerProps} from './controller.js';
import {Dialog as PeerDialog} from '@base-ui/react/dialog';
import * as React from 'react';
import {createPortal} from 'react-dom';
import { Dialog } from './dialog.js';
import { Button } from './button.js';
import {Icon} from './display.js';
import {LanguageSelect} from './language.js';
import { cx,hasContent } from './shared.js';
import {ThemeModeButton} from './theme.js';
import type {ThemeController} from '@coffeehc/xui-runtime/theme';
import {isHeaderLocaleEnabled,type HeaderLocaleOptions} from '@coffeehc/xui-runtime/header-controls';
import {useI18n} from './services.js';
import type {ThemeModeLabels} from '@coffeehc/xui-runtime/theme-control';
export type {HeaderLocaleOptions,HeaderLocaleOption} from '@coffeehc/xui-runtime/header-controls';
export type ShellScrollMode='document'|'viewport'|'workspace';
export type ShellContentInset='standard'|'edge';
export type SidebarTogglePlacement='top'|'bottom';
import {useSidebarReveal} from './sidebar-reveal.js';
import {ShellNavigationContext} from './shell-context.js';
import {ControlSizeProvider,useControlSize,spaceValue,type Space,type ControlSize,type ThemeStyle} from './foundation.js';
export {FormLayout} from './forms.js';
export {ContentWorkspace, type ContentWorkspaceProps} from './content-workspace.js';
export {ControlSizeProvider,ThemeScope,compileComponentTheme} from './foundation.js';
export type {ControlSize,Space,ThemeStyle,ComponentThemeRule,ThemeComponent} from './foundation.js';

export function Container({ className, ...props }: React.ComponentProps<'div'>) { return <div {...props} className={cx('xui-container', className)}/>; }
/** Layout parameters use logical axes and the current theme's spacing roles. */
export type StackProps = React.ComponentProps<'div'> & {
    direction?: 'vertical' | 'horizontal';
    gap?: Space;
    align?: 'start' | 'center' | 'end' | 'stretch';
    justify?: 'start' | 'center' | 'end' | 'space-between';
    wrap?: boolean;
    paddingInline?: Space;
    paddingBlock?: Space;
};
export function Stack({ className, direction, gap, align, justify, wrap, paddingInline, paddingBlock, style, ...props }: StackProps) {
    return <div {...props} className={cx('xui-stack', className)} style={{ ...(direction || align || justify || wrap !== undefined ? { display: 'flex', flexDirection: direction === 'horizontal' ? 'row' : 'column' } : {}), ...(gap ? { gap: spaceValue(gap) } : {}), alignItems: align, justifyContent: justify, ...(wrap !== undefined ? { flexWrap: wrap ? 'wrap' : 'nowrap' } : {}), ...(paddingInline ? { paddingInline: spaceValue(paddingInline) } : {}), ...(paddingBlock ? { paddingBlock: spaceValue(paddingBlock) } : {}), ...style }}/>;
}
/** A positive column count or a minimum item width chooses the grid's sizing mode. */
export type GridProps = React.ComponentProps<'div'> & ({
    columns?: number;
    minItemWidth?: never;
} | {
    columns?: never;
    minItemWidth: React.CSSProperties['minWidth'];
}) & {
    gap?: Space;
    rowGap?: Space;
    columnGap?: Space;
    align?: StackProps['align'];
};
function GridRoot({ className, columns, minItemWidth, gap, rowGap, columnGap, align, style, ...props }: GridProps) {
    if (columns !== undefined && (!Number.isSafeInteger(columns) || columns < 1))
        throw new RangeError('Grid columns must be a positive integer');
    return <div {...props} className={cx('xui-grid', className)} style={{ ...(columns ? { gridTemplateColumns: `repeat(${columns},minmax(0,1fr))` } : minItemWidth !== undefined ? { gridTemplateColumns: `repeat(auto-fit,minmax(min(100%,${typeof minItemWidth === 'number' ? minItemWidth + 'px' : minItemWidth}),1fr))` } : {}), ...(gap ? { gap: spaceValue(gap) } : {}), ...(rowGap ? { rowGap: spaceValue(rowGap) } : {}), ...(columnGap ? { columnGap: spaceValue(columnGap) } : {}), alignItems: align, ...style }}/>;
}
/** Spans columns in the enclosing grid without changing reading order. */
export function GridItem({ span, style, ...props }: React.ComponentProps<'div'> & {
    span?: number | 'full';
}) {
    if (typeof span === 'number' && (!Number.isSafeInteger(span) || span < 1))
        throw new RangeError('Grid span must be a positive integer');
    return <div {...props} style={{ ...(span ? { gridColumn: span === 'full' ? '1 / -1' : `span ${span}` } : {}), ...style }}/>;
}
export const Grid = /* @__PURE__ */ Object.assign(GridRoot, { Item: GridItem });
/** A form's own width determines one or at most two columns; it never changes field order or state. */
export type FormGridProps = React.ComponentProps<'div'> & {
    columns?: 1 | 2;
};
/** Full-span content stays in DOM reading order and spans only this form grid. */
export type FormGridItemProps = React.ComponentProps<'div'> & {
    span?: 'full';
};
function FormGridRoot({ columns = 2, className, ...props }: FormGridProps) { return <div {...props} data-columns={columns} className={cx('xui-form-grid', className)}/>; }
function FormGridItem({ span, className, ...props }: FormGridItemProps) { return <div {...props} data-span={span} className={cx('xui-form-item', className)}/>; }
/** Use Item span="full" for long content and confirmations; Field still owns labels and errors. */
export const FormGrid = /* @__PURE__ */ Object.assign(FormGridRoot, { Item: FormGridItem });
/** Secondary actions precede the primary group in DOM order; both groups wrap without stretching buttons. */
export type FormActionsProps = React.ComponentProps<'div'> & {
    secondary?: React.ReactNode;
};
export function FormActions({ secondary, children, className, ...props }: FormActionsProps) { return <div {...props} className={cx('xui-form-actions', className)}>{hasContent(secondary) && <div className="xui-form-actions-secondary">{secondary}</div>}{hasContent(children) && <div className="xui-form-actions-primary">{children}</div>}</div>; }
/** Ordinary Tab-order grouping. Size supplies defaults for descendant controls. */
export type ToolbarProps = React.ComponentProps<'div'> & {
    orientation?: 'horizontal' | 'vertical';
    gap?: Space;
    align?: StackProps['align'];
    justify?: StackProps['justify'];
    wrap?: boolean;
    controlSize?: ControlSize;
};
function ToolbarRoot({ className, orientation, gap, align, justify, wrap, controlSize, style, ...props }: ToolbarProps) {
    const size = useControlSize(controlSize);
    const content = <div role="group" data-control-size={size} {...props} data-xui-component="toolbar" data-xui-part="root" className={cx('xui-toolbar', className)} style={{ ...(orientation ? { flexDirection: orientation === 'vertical' ? 'column' : 'row' } : {}), ...(gap ? { gap: spaceValue(gap) } : {}), alignItems: align, justifyContent: justify, ...(wrap !== undefined ? { flexWrap: wrap ? 'wrap' : 'nowrap' } : {}), ...style }}/>;
    return controlSize ? <ControlSizeProvider size={controlSize}>{content}</ControlSizeProvider> : content;
}
/** A flexible logical group within a toolbar. */
export function ToolbarGroup({ align = 'start', grow = false, wrap = true, gap = 'control', className, style, ...props }: React.ComponentProps<'div'> & {
    align?: 'start' | 'center' | 'end';
    grow?: boolean;
    wrap?: boolean;
    gap?: Space;
}) {
    const size = useControlSize();
    return <div {...props} data-control-size={size} data-xui-component="toolbar" data-xui-part="group" className={cx('xui-toolbar-group', className)} style={{ justifyContent: align === 'start' ? 'flex-start' : align === 'end' ? 'flex-end' : 'center', flexGrow: grow ? 1 : 0, flexWrap: wrap ? 'wrap' : 'nowrap', gap: spaceValue(gap), ...style }}/>;
}
export const Toolbar = /* @__PURE__ */ Object.assign(ToolbarRoot, { Group: ToolbarGroup });
export type PageHeaderProps=Omit<React.ComponentProps<'header'>,'title'> & {title:React.ReactNode;description?:React.ReactNode;actions?:React.ReactNode;meta?:React.ReactNode};
export function PageHeader({title,description,actions,meta,className,...props}:PageHeaderProps){return <header {...props} className={cx('xui-page-header',className)}><div className="xui-page-header-main"><h1>{title}</h1>{hasContent(description)&&<p>{description}</p>}{hasContent(meta)&&<div className="xui-page-header-meta">{meta}</div>}</div>{hasContent(actions)&&<div className="xui-toolbar">{actions}</div>}</header>;}
export type SectionProps=Omit<React.ComponentProps<'section'>,'title'> & {title?:React.ReactNode;actions?:React.ReactNode};
export function Section({title,actions,children,className,...props}:SectionProps){const id=React.useId();return <section aria-labelledby={hasContent(title)?id:undefined} {...props} className={cx('xui-section',className)}>{(hasContent(title)||hasContent(actions))&&<header className="xui-section-header">{hasContent(title)&&<h2 id={id}>{title}</h2>}{hasContent(actions)&&<div className="xui-toolbar">{actions}</div>}</header>}{children}</section>;}

function HeaderLocaleSelect({locale}:{locale:HeaderLocaleOptions}){
 const mount=React.useRef<HTMLSpanElement>(null);
 React.useLayoutEffect(()=>{const node=mount.current!;return()=>{const active=node.ownerDocument.activeElement,popupId=node.querySelector('[role=combobox]')?.getAttribute('aria-controls');if(node.contains(active)||popupId&&node.ownerDocument.getElementById(popupId)?.contains(active))node.closest('.xui-app-header-controls')?.querySelector<HTMLButtonElement>('.xui-theme-mode-toggle')?.focus();};},[]);
 return <span data-xui-header-locale="" ref={mount}><LanguageSelect locale={locale} className="xui-header-locale"/></span>;
}

/** Product identity content; its region tracks the shell rail automatically. */
export function HeaderBrand({logo,children,className,...props}:React.ComponentProps<'span'>&{logo?:React.ReactNode}){
  return <span {...props} className={cx('xui-header-brand',className)}>{logo&&<span className="xui-header-brand-logo" aria-hidden="true">{logo}</span>}<span className="xui-header-brand-name">{children}</span></span>;
}

export interface AppHeaderSlots {
  leading?:React.ReactNode;brand?:React.ReactNode;breadcrumb?:React.ReactNode;status?:React.ReactNode;actions?:React.ReactNode;auxiliary?:React.ReactNode;context?:React.ReactNode;account?:React.ReactNode;
}
export type AppHeaderProps=React.ComponentProps<'div'> & AppHeaderSlots & {navigation?:React.ReactNode;theme?:ThemeController;themeLabels?:Partial<ThemeModeLabels>;locale?:HeaderLocaleOptions};
function ConfiguredHeaderLocale(){const i18n=useI18n();return i18n.enabled?<HeaderLocaleSelect locale={{enabled:true,value:i18n.locale,options:i18n.locales,onValueChange:i18n.setLocale,label:i18n.t('xui.language',{},'语言')}}/>:null;}
/** Role-based layout only. The host supplies names, breadcrumb semantics and actions. */
function AppHeaderFrame({legacyPrimary,brandControl,leading,brand,breadcrumb,status,actions,auxiliary,context,account,navigation,theme,themeLabels,locale,children,className,...props}:AppHeaderProps&{legacyPrimary?:React.ReactNode;brandControl?:React.ReactNode}){
  const present=hasContent;
  return <div {...props} className={cx('xui-app-header',className)}>
    <div className="xui-app-header-primary">{(present(leading)||present(brand)||present(brandControl))&&<div className="xui-app-header-identity">{present(leading)&&<div className="xui-app-header-leading">{leading}</div>}{present(brand)&&<div className="xui-app-header-brand">{brand}</div>}{brandControl}</div>}
      {present(navigation)&&<div className="xui-app-header-navigation">{navigation}</div>}
      {present(breadcrumb)&&<div className="xui-app-header-breadcrumb">{breadcrumb}</div>}
      {present(context)&&<div className="xui-app-header-context">{context}</div>}
      {present(legacyPrimary)&&<div className="xui-app-header-legacy">{legacyPrimary}</div>}
    </div>
    {<div className="xui-app-header-secondary">
      {present(status)&&<div className="xui-app-header-status">{status}</div>}
      {present(actions)&&<div className="xui-app-header-actions">{actions}</div>}
      {present(children)&&<div className="xui-app-header-legacy">{children}</div>}
      <div className="xui-app-header-controls">
        {present(auxiliary)&&<div className="xui-app-header-auxiliary">{auxiliary}</div>}
        {locale===undefined?<ConfiguredHeaderLocale/>:isHeaderLocaleEnabled(locale)&&<HeaderLocaleSelect locale={locale}/>}
        <div className="xui-app-header-theme"><ThemeModeButton theme={theme} labels={themeLabels}/></div>
      </div>
      {present(account)&&<div className="xui-app-header-account">{account}</div>}
    </div>}
  </div>;
}
/** Content only: button/link/status semantics and business callbacks stay with the host. */
export function AppHeader(props:AppHeaderProps){return <AppHeaderFrame {...props}/>;}

export type SidebarFooterContentProps=Omit<React.ComponentProps<'span'>,'children'> & {icon?:React.ReactNode;children:React.ReactNode};
export function SidebarFooterContent({icon,children,className,...props}:SidebarFooterContentProps){
  return <span {...props} className={cx('xui-sidebar-footer-content',className)}>
    {icon!==undefined&&icon!==null&&typeof icon!=='boolean'&&<span className="xui-icon-container xui-sidebar-footer-icon" aria-hidden="true">{icon}</span>}
    <span className="xui-sidebar-footer-label">{children}</span>
  </span>;
}
/** Natural-width footer groups share a line when they fit and wrap without truncation. */
export function SidebarFooterRow({className,...props}:React.ComponentProps<'div'>){
  return <div {...props} className={cx('xui-sidebar-footer-row',className)}/>;
}
/** The action glyph changes without replacing the shell's owned trigger. */
function ShellNavigationIcon({drawer}:{drawer:boolean}){
  return <Icon><svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="var(--icon-stroke-width)" strokeLinecap="round" strokeLinejoin="round">
    {drawer?<path d="M3 5h14M3 10h14M3 15h14"/>:<><path d="M4 2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM7 2v16"/><path className="xui-shell-toggle-arrow" d="m14 7-4 3 4 3"/></>}
  </svg></Icon>;
}
interface AppShellSlots extends Omit<React.ComponentProps<'div'>,'children'> {
  /** Workspace content spacing; defaults to standard and is retained in other scroll modes. */
  contentInset?:ShellContentInset;
  /** Desktop: top (default) is the global brand row's trailing control; bottom follows the sidebar menu/footer. Narrow screens use the brand-row drawer trigger. */
  sidebarTogglePlacement?:SidebarTogglePlacement;
  /** Desktop mouse/keyboard preview of a collapsed sidebar. Defaults to true; never changes collapsed. */
  sidebarRevealOnHover?:boolean;
  /** Trailing horizontal Tabs.List variant="line". The List owns the sole header
   * divider in an independent track; sidebarHeader contains preceding actions/search. Root/Panel
   * state and lifecycle remain with the host's shared Tabs.Root. */
  sidebarTabs?:React.ReactNode;
  theme?:ThemeController;themeLabels?:Partial<ThemeModeLabels>;locale?:HeaderLocaleOptions;scrollMode?:ShellScrollMode;sidebar:React.ReactNode;sidebarHeader?:React.ReactNode;sidebarFooter?:React.ReactNode;pageHeader?:React.ReactNode;pageToolbar?:React.ReactNode;pageFooter?:React.ReactNode;header?:React.ReactNode;headerSlots?:AppHeaderSlots;children:React.ReactNode;
  compactLabel?:string;expandLabel?:string;
  /** The shell's actual, stable navigation button. Use as an overlay finalFocus
   * target when a route guard outlives the closed narrow-screen drawer. */
  navigationTriggerRef?:React.Ref<HTMLButtonElement>;
  restoreSidebarFocus?:boolean;navigationLabel?:string;skipLabel?:string;closeLabel?:string;
}
export type AppShellProps=AppShellSlots&ControllerProps<NavigationPresentationController,{collapsed?:boolean;defaultCollapsed?:boolean;onCollapsedChange?:(collapsed:boolean)=>void;sidebarOpen?:boolean;defaultSidebarOpen?:boolean;onSidebarOpenChange?:(open:boolean)=>void}>;
/** One sidebar tree; routing, navigation selection and data remain with the host. */
export function AppShell(allProps:AppShellProps){const {controller:injected,theme,themeLabels,locale,restoreSidebarFocus=true,navigationTriggerRef,scrollMode='document',contentInset='standard',sidebarTogglePlacement='top',sidebarRevealOnHover=true,sidebar,sidebarHeader,sidebarTabs,sidebarFooter,pageHeader,pageToolbar,pageFooter,collapsed:controlledCollapsed,defaultCollapsed=false,onCollapsedChange,compactLabel='Compact navigation',expandLabel='Expand navigation',header,headerSlots,children,navigationLabel='Navigation',skipLabel='Skip to content',closeLabel='Close navigation',sidebarOpen,defaultSidebarOpen=false,onSidebarOpenChange,className,...props}=allProps;assertControllerProps(injected,allProps,['collapsed','defaultCollapsed','onCollapsedChange','sidebarOpen','defaultSidebarOpen','onSidebarOpenChange']);
  const latest=React.useRef({onCollapsedChange,onSidebarOpenChange});latest.current={onCollapsedChange,onSidebarOpenChange};
  const controller=useOwnedController(injected,()=>createNavigationPresentationController({collapsed:controlledCollapsed,defaultCollapsed,sidebarOpen,defaultSidebarOpen,onCollapsedChange:next=>latest.current.onCollapsedChange?.(next),onSidebarOpenChange:next=>latest.current.onSidebarOpenChange?.(next)}));
  const state=React.useSyncExternalStore(controller.subscribe,controller.getState,controller.getState),[narrow,setNarrow]=React.useState(false),collapsed=state.collapsed,sidebarId=React.useId(),drawerId=React.useId();
  React.useLayoutEffect(()=>{if(!injected)controller.update({collapsed:controlledCollapsed,sidebarOpen});},[controller,injected,controlledCollapsed,sidebarOpen]);
  const headerControl=narrow||sidebarTogglePlacement==='top';
  const requestCollapsed=controller.setCollapsed;
  const hasFooter=hasContent(sidebarFooter),hasTabs=hasContent(sidebarTabs),hasHeader=hasContent(sidebarHeader)||hasTabs,hasSections=hasHeader||hasFooter||sidebarTogglePlacement==='bottom';
  const [sidebarElement,setSidebarElement]=React.useState<HTMLElement|null>(null),[navigationControl,setNavigationControl]=React.useState<HTMLDivElement|null>(null),[drawerBody,setDrawerBody]=React.useState<HTMLDivElement|null>(null);
  const trigger=React.useRef<HTMLButtonElement>(null);
  const {revealed,scope:sidebarScope}=useSidebarReveal(sidebarElement,sidebarRevealOnHover&&collapsed&&!narrow,trigger);
  const sidebarHeading=<>{hasContent(sidebarHeader)&&<div className="xui-shell-sidebar-header" {...sidebarScope} data-tabs={hasTabs?'true':undefined}>{sidebarHeader}</div>}{hasTabs&&<div className="xui-shell-sidebar-tabs" {...sidebarScope} onFocus={event=>{if(narrow)event.target.scrollIntoView({block:'nearest',inline:'nearest'});}}>{sidebarTabs}</div>}</>;
  const desktopSlot=React.useRef<HTMLDivElement>(null),drawerSlot=React.useRef<HTMLDivElement>(null),headerElement=React.useRef<HTMLElement>(null),headerToggleSlot=React.useRef<HTMLSpanElement>(null),controlHadFocus=React.useRef(false),measureSidebar=React.useRef<()=>void>(()=>{});
  const attachDrawerBody=React.useCallback((node:HTMLDivElement|null)=>{drawerSlot.current=node;setDrawerBody(node);if(node&&narrow&&sidebarElement&&sidebarElement.parentNode!==node)node.append(sidebarElement);},[narrow,sidebarElement]);
  // A constant portal target moves between the desktop grid and the existing drawer.
  // The content tree survives responsive changes and repeated open/close cycles.
  React.useLayoutEffect(()=>{const element=document.createElement('aside'),control=document.createElement('div');element.className='xui-shell-sidebar';element.id=sidebarId;control.className='xui-shell-navigation-control';setSidebarElement(element);setNavigationControl(control);return()=>{control.remove();element.remove();};},[sidebarId]);
  // Reparenting may blur to body before the layout effect. Only a new focus
  // target or pointer intent ends the control's previous focus ownership.
  React.useLayoutEffect(()=>{if(!navigationControl)return;const focus=(event:FocusEvent)=>{if(event.target!==document.body&&!navigationControl.contains(event.target as Node))controlHadFocus.current=false;},pointer=(event:PointerEvent)=>{if(!navigationControl.contains(event.target as Node))controlHadFocus.current=false;};document.addEventListener('focusin',focus,true);document.addEventListener('pointerdown',pointer,true);return()=>{document.removeEventListener('focusin',focus,true);document.removeEventListener('pointerdown',pointer,true);};},[navigationControl]);
  React.useLayoutEffect(()=>{if(!sidebarElement)return;sidebarElement.classList.toggle('xui-shell-sidebar-with-footer',hasSections);if(!hasSections)sidebarElement.style.blockSize='';const target=narrow?drawerSlot.current:desktopSlot.current;if(target&&sidebarElement.parentNode!==target)target.append(sidebarElement);sidebarElement.setAttribute('aria-label',navigationLabel);},[hasSections,sidebarElement,narrow,navigationLabel]);
  React.useLayoutEffect(()=>{if(sidebarElement){sidebarElement.dataset.collapsed=String(collapsed&&!revealed&&!narrow);sidebarElement.toggleAttribute('data-revealed',revealed);}},[sidebarElement,collapsed,revealed,narrow]);
  // One owned control moves with the responsive frame, preserving its DOM and focus.
  React.useLayoutEffect(()=>{if(!sidebarElement||!navigationControl)return;const target=headerControl?headerToggleSlot.current:sidebarElement;if(!target||navigationControl.parentNode===target&&target.lastElementChild===navigationControl)return;const active=document.activeElement,focused=!!active&&navigationControl.contains(active)||controlHadFocus.current&&active===document.body;target.append(navigationControl);if(focused)navigationControl.querySelector<HTMLButtonElement>('button')?.focus();else controlHadFocus.current=false;},[sidebarElement,navigationControl,headerControl,hasHeader,hasFooter]);
  React.useLayoutEffect(()=>{if(!hasSections||!sidebarElement||!headerElement.current)return;const headerNode=headerElement.current;const measure=()=>{sidebarElement.style.blockSize=!narrow&&scrollMode==='document'?`max(var(--nav-sidebar-min-height), calc(100dvh - ${headerNode.getBoundingClientRect().height}px))`:'';};measure();const observer=new ResizeObserver(measure);observer.observe(headerNode);return()=>observer.disconnect();},[hasSections,sidebarElement,narrow,scrollMode]);
  // Layout projection only: neither region budgets nor responsive scrolling own host state.
  // Measure natural region content, not clipped boxes, so switching flow cannot oscillate.
  React.useLayoutEffect(()=>{
    if(!sidebarElement||!narrow||!drawerBody)return;
    const body=drawerBody;
    const header=sidebarElement.querySelector<HTMLElement>('.xui-shell-sidebar-header'),tabs=sidebarElement.querySelector<HTMLElement>('.xui-shell-sidebar-tabs'),footer=sidebarElement.querySelector<HTMLElement>('.xui-shell-sidebar-footer');
    const measure=()=>{
      const available=body.clientHeight;if(!available)return;
      const styles=getComputedStyle(sidebarElement),ratio=(name:string)=>Number.parseFloat(styles.getPropertyValue(name));
      const headerHeight=header?.scrollHeight??0,footerHeight=footer?.scrollHeight??0,tabsHeight=tabs?.getBoundingClientRect().height??0;
      const whole=headerHeight>available*ratio('--nav-drawer-header-ratio')||footerHeight>available*ratio('--nav-drawer-footer-ratio')||headerHeight+footerHeight+tabsHeight>available*(1-ratio('--nav-drawer-menu-ratio'));
      const flow=whole?'whole':'split';if(sidebarElement.dataset.sidebarFlow!==flow)sidebarElement.dataset.sidebarFlow=flow;
    };
    const observer=new ResizeObserver(measure);
    for(const region of [body,sidebarElement,header,tabs,footer,...Array.from(header?.children??[]),...Array.from(footer?.children??[])])if(region)observer.observe(region);
    measureSidebar.current=measure;measure();return()=>{measureSidebar.current=()=>{};observer.disconnect();delete sidebarElement.dataset.sidebarFlow;};
  },[sidebarElement,narrow,drawerBody,hasContent(sidebarHeader),hasTabs,hasFooter]);
  // Fresh React slot objects must not tear down flow and reset scroll positions.
  React.useLayoutEffect(()=>{measureSidebar.current();});
  // The owned control must occupy its final space before locating the active row.
  React.useLayoutEffect(()=>{sidebarElement?.querySelector('[aria-current="page"]')?.scrollIntoView({block:'nearest',inline:'nearest'});},[hasSections,sidebarElement,navigationControl,narrow,navigationLabel,scrollMode]);
  const open=state.sidebarOpen;const main=React.useRef<HTMLElement>(null),drawer=React.useRef<HTMLDivElement>(null);const id=React.useId();
  const attachTrigger=React.useCallback((node:HTMLButtonElement|null)=>{
    trigger.current=node;
    const release=typeof navigationTriggerRef==='function'?navigationTriggerRef(node):undefined;
    if(navigationTriggerRef&&typeof navigationTriggerRef!=='function')navigationTriggerRef.current=node;
    return()=>{trigger.current=null;if(typeof release==='function')release();else if(typeof navigationTriggerRef==='function')navigationTriggerRef(null);else if(navigationTriggerRef)navigationTriggerRef.current=null;};
  },[navigationTriggerRef]);
  const request=React.useCallback(controller.setSidebarOpen,[controller]);
  const toggleLabel=narrow?navigationLabel:collapsed?expandLabel:compactLabel;
  const navigationToggle=<Dialog.Trigger ref={attachTrigger} render={<Button className="xui-shell-toggle" variant="text" data-icon="true" data-xui-menu-toggle=""/>} aria-label={toggleLabel} title={toggleLabel} aria-expanded={narrow?open:!collapsed||revealed} aria-haspopup={narrow?'dialog':undefined} aria-controls={narrow?drawerId:sidebarId} data-collapsed={!narrow&&collapsed} onFocus={()=>{controlHadFocus.current=true;}} onClick={event=>{if(!narrow){event.preventBaseUIHandler();requestCollapsed(!collapsed);}}}><ShellNavigationIcon drawer={narrow}/></Dialog.Trigger>;
  React.useEffect(()=>{const media=window.matchMedia('(max-width: 47.999rem)');let wasNarrow=media.matches;setNarrow(wasNarrow);const update=()=>{setNarrow(media.matches);if(wasNarrow&&!media.matches)request(false);wasNarrow=media.matches;};media.addEventListener('change',update);return()=>media.removeEventListener('change',update);},[request]);
  const navigationSidebar=<ShellNavigationContext.Provider value={{controller,owned:!injected,collapsed:collapsed&&!revealed,onCollapsedChange:requestCollapsed,fallbackFocus:()=>drawer.current?.hasAttribute('data-open')?drawer.current.querySelector<HTMLElement>('.xui-dialog-footer button')??drawer.current:trigger.current}}>{sidebar}</ShellNavigationContext.Provider>;
  return <PeerDialog.Root open={narrow&&open} onOpenChange={next=>request(next)}><div {...props} data-collapsed={collapsed} data-sidebar-revealed={revealed||undefined} data-scroll-mode={scrollMode} data-content-inset={contentInset} data-sidebar-toggle-placement={sidebarTogglePlacement} className={cx('xui-shell',className)}>
    <a className="xui-skip-link" href={`#${id}`}>{skipLabel}</a>
    <header ref={headerElement} className="xui-shell-header"><AppHeaderFrame {...headerSlots} legacyPrimary={headerSlots?undefined:header} brandControl={headerControl?<span className="xui-shell-toggle-slot" ref={headerToggleSlot}>{typeof document==='undefined'?navigationToggle:null}</span>:undefined} theme={theme} themeLabels={themeLabels} locale={locale}>{headerSlots?header:undefined}</AppHeaderFrame></header>
    {<div ref={desktopSlot} className="xui-shell-sidebar-host"/>}
    {typeof document==='undefined'&&<aside id={sidebarId} data-collapsed={collapsed&&!revealed&&!narrow} className={cx('xui-shell-sidebar',hasSections?'xui-shell-sidebar-with-footer':undefined)} aria-label={navigationLabel}>{sidebarHeading}{hasSections?<div className="xui-shell-sidebar-menu" {...sidebarScope}>{navigationSidebar}</div>:navigationSidebar}{hasFooter&&<div className="xui-shell-sidebar-footer" {...sidebarScope}>{sidebarFooter}</div>}{sidebarTogglePlacement==='bottom'&&<div className="xui-shell-navigation-control">{navigationToggle}</div>}</aside>}
    {navigationControl&&createPortal(navigationToggle,navigationControl)}
    {sidebarElement&&createPortal(<>{sidebarHeading}<div className={hasSections?"xui-shell-sidebar-menu":undefined} {...sidebarScope}>{navigationSidebar}</div>{hasFooter&&<div className="xui-shell-sidebar-footer" {...sidebarScope}>{sidebarFooter}</div>}</>,sidebarElement)}
    <main className="xui-shell-main" id={id} ref={main} tabIndex={-1}>{hasContent(pageHeader)&&<div className="xui-shell-page-header">{pageHeader}</div>}{hasContent(pageToolbar)&&<div className="xui-shell-page-toolbar">{pageToolbar}</div>}<div className="xui-shell-content">{children}</div>{hasContent(pageFooter)&&<footer className="xui-shell-page-footer">{pageFooter}</footer>}</main>
  </div>{<Dialog.Content id={drawerId} keepMounted ref={drawer} className="xui-shell-drawer" finalFocus={()=>{const active=document.activeElement;if(!restoreSidebarFocus||active&&active!==document.body&&active!==trigger.current&&active.isConnected&&!drawer.current?.contains(active))return false;return window.matchMedia('(max-width: 47.999rem)').matches?trigger.current:main.current;}}><Dialog.Title>{navigationLabel}</Dialog.Title><Dialog.Body ref={attachDrawerBody} className={hasSections?'xui-shell-sidebar-body':undefined}></Dialog.Body><Dialog.Footer><Dialog.Close render={<Button variant="outline"/>}>{closeLabel}</Dialog.Close></Dialog.Footer></Dialog.Content>}</PeerDialog.Root>;
}
