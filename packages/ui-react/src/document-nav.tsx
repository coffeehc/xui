import * as React from 'react';
import {NavigationMenu as Base} from '@base-ui/react/navigation-menu';
import {usePortalTheme} from './foundation.js';
import {Button} from './button.js';

export interface OutlineItem {id:string;label:string}
export function Outline({label,items,scrollRoot}: {label:string;items:readonly OutlineItem[];scrollRoot?:HTMLElement|null}) {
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
  return <nav ref={nav} aria-label={label} className="xui-outline"><ul>{items.map(item => <li key={item.id}>
    <a className="xui-link" href={'#'+encodeURIComponent(item.id)} aria-current={item.id === active ? 'location' : undefined}>{item.label}</a>
  </li>)}</ul></nav>;
}

export interface TopNavSection {
  id:string;label:string;columns:readonly {label:string;links:readonly {id:string;label:string;href:string}[]}[];
}
export function TopNav({label,sections}: {label:string;sections:readonly TopNavSection[]}) {
  const theme = usePortalTheme();
  return <Base.Root aria-label={label}><Base.List className="xui-top-nav">
    {sections.map(section => <Base.Item key={section.id} value={section.id}>
      <Base.Trigger render={<Button variant="text"/>}>{section.label}</Base.Trigger>
      <Base.Content><div className="xui-mega-columns">{section.columns.map((column,index) =>
        <div key={index}><strong>{column.label}</strong><ul>{column.links.map(link => <li key={link.id}>
          <Base.Link href={link.href} className="xui-link">{link.label}</Base.Link>
        </li>)}</ul></div>)}</div></Base.Content>
    </Base.Item>)}
  </Base.List><Base.Portal><Base.Positioner className="xui-positioner" align="start">
    <Base.Popup {...theme} className="xui-layer xui-floating xui-mega-popup"><Base.Viewport/></Base.Popup>
  </Base.Positioner></Base.Portal></Base.Root>;
}
