import * as React from 'react';
import {ThemeScope,ControlSizeProvider,compileComponentTheme,Toolbar,type ControlSize} from '@coffeehc/xui-react/layout';
import {Field,SimpleSelect,Checkbox} from '@coffeehc/xui-react/forms';
const css=compileComponentTheme('completion-brand',[
 {component:'timeline',part:'title',style:{color:'var(--action-primary)'}},
 {component:'comment',part:'author',style:{color:'var(--action-primary)'}},
 {component:'markdown',part:'root',style:{borderInlineStart:'2px solid var(--action-primary)',paddingInlineStart:'var(--space-content-gap)'}},
 {component:'expandableText',part:'toggle',state:'expanded',style:{fontWeight:'var(--font-weight-heading)'}},
 {component:'swipeActions',part:'trigger',style:{color:'var(--action-primary)'}},
 {component:'mobileNav',part:'item',state:'current',style:{textDecoration:'underline'}},
 {component:'snapPaging',part:'summary',style:{fontWeight:'var(--font-weight-heading)'}},
 {component:'virtualList',part:'item',style:{borderInlineStart:'2px solid var(--action-primary)'}},
 {component:'fileCard',part:'root',style:{borderColor:'var(--action-primary)'}},
 {component:'imageCompare',part:'root',style:{border:'1px solid var(--action-primary)'}},
 {component:'imageCropper',part:'selection',style:{outlineColor:'var(--action-primary)'}},
 {component:'signaturePad',part:'surface',style:{borderColor:'var(--action-primary)'}},
 {component:'sortableList',part:'previous',style:{color:'var(--action-primary)'}},
 {component:'audioPlayer',part:'caption',style:{fontWeight:'var(--font-weight-heading)'}},
 {component:'videoPlayer',part:'caption',style:{fontWeight:'var(--font-weight-heading)'}},
 {component:'tour',part:'title',style:{color:'var(--action-primary)'}},
 {component:'lightbox',part:'title',style:{color:'var(--action-primary)'}},
 {component:'bottomSheet',part:'title',style:{color:'var(--action-primary)'}},
 {component:'table',part:'caption',style:{color:'var(--action-primary)'}},
 {component:'diffViewer',part:'summary',style:{fontWeight:'var(--font-weight-heading)'}},
 {component:'kanban',part:'heading',style:{color:'var(--action-primary)'}},
 {component:'notificationCenter',part:'title',style:{color:'var(--action-primary)'}},
 {component:'formRepeater',part:'add',style:{color:'var(--action-primary)'}},
 {component:'keyValueEditor',part:'fields',style:{borderInlineStart:'2px solid var(--action-primary)',paddingInlineStart:'var(--space-content-gap)'}},
 {component:'jsonEditor',part:'format',style:{color:'var(--action-primary)'}},
]);
/** 可选呈现面板只切换作用域和尺寸，页面记录、请求与编辑值保持同一份。 */
export function CompletionPresentation({children}: {children:React.ReactNode}) {
 const [brand,setBrand]=React.useState(true),[size,setSize]=React.useState<ControlSize>('sm');
 if(!new URLSearchParams(location.search).has('presentation'))return children;
 return <ThemeScope name={brand?'completion-brand':'completion-default'}><style>{css}</style>
  <Toolbar aria-label="基础组件呈现"><Field label="基础组件尺寸"><SimpleSelect value={size} onChange={event=>setSize(event.target.value as ControlSize)}><option value="sm">小</option><option value="default">标准</option><option value="lg">大</option></SimpleSelect></Field><Checkbox label="基础组件主题" checked={brand} onChange={event=>setBrand(event.target.checked)}/></Toolbar>
  <ControlSizeProvider size={size}>{children}</ControlSizeProvider>
 </ThemeScope>;
}
