import * as React from 'react';
import {NavigationMenu as Base} from '@base-ui/react/navigation-menu';
import {compoundPart,ControlSizeProvider,useControlSize,usePortalTheme,type ControlSize} from './foundation.js';
import {Button} from './button.js';
import {branded} from './shared.js';

export interface OutlineItem {id:string;label:string}
/** 大纲当前位置由文档滚动产生；renderLabel 只改变内容，不替换锚点身份。 */
export type OutlineProps=Omit<React.ComponentProps<'nav'>,'children'> & {label:string;items:readonly OutlineItem[];scrollRoot?:HTMLElement|null;controlSize?:ControlSize;renderLabel?:(item:OutlineItem)=>React.ReactNode};
export function Outline({label,items,scrollRoot,controlSize,renderLabel,className,ref,...props}:OutlineProps) {
  const size=useControlSize(controlSize);
  React.useImperativeHandle(ref,()=>nav.current!);
  const nav = React.useRef<HTMLElement>(null);
  const [active,setActive] = React.useState<string|null>(null);
  React.useEffect(() => {
    const doc = nav.current!.ownerDocument;
    const win = doc.defaultView!;
    const target = scrollRoot ?? win;
    let frame = 0;
    function measure() {
      frame = 0;
      const headings = items.map(item => doc.getElementById(item.id)).filter((node): node is HTMLElement =>
        Boolean(node && (!scrollRoot || scrollRoot.contains(node))));
      const top = scrollRoot ? scrollRoot.getBoundingClientRect().top + scrollRoot.clientTop : 0;
      const scroller = scrollRoot ?? doc.scrollingElement;
      const atEnd = scroller && scroller.scrollTop > 0 && scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight-1;
      const current = atEnd ? headings.at(-1) : headings.filter(node => node.getBoundingClientRect().top <= top+1).at(-1) ?? headings[0];
      setActive(current?.id ?? null);
    }
    function schedule() { if (!frame) frame = win.requestAnimationFrame(measure); }
    measure();
    target.addEventListener('scroll',schedule,{passive:true});
    win.addEventListener('resize',schedule);
    const body = scrollRoot ?? doc.body;
    const size = new ResizeObserver(schedule); size.observe(body);
    const mutations = new MutationObserver(schedule); mutations.observe(body,{subtree:true,childList:true,attributes:true,attributeFilter:['id','hidden']});
    return () => {size.disconnect(); mutations.disconnect(); target.removeEventListener('scroll',schedule);win.removeEventListener('resize',schedule);win.cancelAnimationFrame(frame);};
  },[items,scrollRoot]);
  const part=(part:'root'|'list'|'item'|'link')=>({...compoundPart('outline',part),'data-control-size':size});
  return <nav {...props} {...part('root')} ref={nav} aria-label={label} className={['xui-outline',className].filter(Boolean).join(' ')}><ul {...part('list')}>{items.map(item=><li {...part('item')} data-current={item.id===active||undefined} key={item.id}>
    <a {...part('link')} data-current={item.id===active||undefined} className="xui-link" href={'#'+encodeURIComponent(item.id)} aria-current={item.id===active?'location':undefined}>{renderLabel?renderLabel(item):item.label}</a>
  </li>)}</ul></nav>;
}

export interface TopNavSection {
  id:string;label:string;columns:readonly {label:string;links:readonly {id:string;label:string;href:string}[]}[];
}
/** 导航值、键盘与焦点沿用 peer；链接 URI 始终来自 sections。 */
export interface TopNavProps {
 label:string;sections:readonly TopNavSection[];controlSize?:ControlSize;
 renderSection?:(section:TopNavSection)=>React.ReactNode;
 renderLink?:(link:TopNavSection['columns'][number]['links'][number])=>React.ReactNode;
 rootProps?:Omit<React.ComponentProps<typeof Base.Root>,'children'|'aria-label'>;
 positionerProps?:React.ComponentProps<typeof Base.Positioner>;
 portalProps?:Omit<React.ComponentProps<typeof Base.Portal>,'children'>;
}
export function TopNav({controlSize,...props}:TopNavProps){const size=useControlSize(controlSize);return <ControlSizeProvider size={size}><TopNavView {...props}/></ControlSizeProvider>;}
function TopNavView({label,sections,renderSection,renderLink,rootProps,positionerProps,portalProps}:Omit<TopNavProps,'controlSize'>){
 const theme=usePortalTheme(),size=useControlSize(),part=(part:'root'|'list'|'item'|'trigger'|'content'|'columns'|'column'|'heading'|'links'|'link'|'popup'|'viewport')=>({...compoundPart('topNav',part),'data-control-size':size});
 return <Base.Root {...rootProps} {...part('root')} aria-label={label}><Base.List {...part('list')} className="xui-top-nav">
  {sections.map(section=><Base.Item {...part('item')} key={section.id} value={section.id}>
   <Base.Trigger {...part('trigger')} render={<Button variant="text"/>}>{renderSection?renderSection(section):section.label}</Base.Trigger>
   <Base.Content {...part('content')}><div {...part('columns')} className="xui-mega-columns">{section.columns.map((column,index)=><div {...part('column')} key={index}><strong {...part('heading')}>{column.label}</strong><ul {...part('links')}>{column.links.map(link=><li key={link.id}><Base.Link {...part('link')} href={link.href} className="xui-link">{renderLink?renderLink(link):link.label}</Base.Link></li>)}</ul></div>)}</div></Base.Content>
  </Base.Item>)}
 </Base.List><Base.Portal {...portalProps}><Base.Positioner align="start" {...positionerProps} className={branded('xui-positioner',positionerProps?.className)}>
  <Base.Popup {...theme} {...part('popup')} className="xui-layer xui-floating xui-mega-popup"><Base.Viewport {...part('viewport')}/></Base.Popup>
 </Base.Positioner></Base.Portal></Base.Root>;
}
