import {useComponentPresentation,type ComponentPresentationProps} from './component-presentation.js';
import * as React from 'react';
import {parseHttpURL} from '@coffeehc/xui-runtime/text-links';
import {cx,hasContent} from './shared.js';

export function Blockquote({controlSize,rootProps,attribution,children,className,...props}:React.ComponentProps<'blockquote'> & {attribution?:React.ReactNode} & ComponentPresentationProps<'figure'>) {
  const presentation=useComponentPresentation('blockquote',controlSize);
  return presentation.wrap(<figure {...presentation.root(rootProps,"xui-quotation")}><blockquote {...presentation.part('quote')} {...props} className={cx('xui-blockquote',className)}>{children}</blockquote>
    {hasContent(attribution) && <figcaption {...presentation.part('attribution')}>{attribution}</figcaption>}
  </figure>);
}
export function Citation({controlSize,rootProps,href,children,className,...props}:React.ComponentProps<'a'> & {href:string} & ComponentPresentationProps<'cite'>) {
  const presentation=useComponentPresentation('citation',controlSize);
  // 接受页面片段、站内相对路径和 HTTP(S) 来源，其他协议只呈现引用文字。
  const safe = !/[\s\\\u0000-\u001f\u007f]/u.test(href) && href.length > 0 &&
    (!/^[a-z][a-z\d+.-]*:/i.test(href) && !href.startsWith('//') || parseHttpURL(href) !== null);
  return presentation.wrap(<cite {...presentation.root(rootProps,cx('xui-citation',className))}>{safe ? <a {...props} {...presentation.part('link')} className="xui-link" href={href}>{children}</a> : children}</cite>);
}
export function Indicator({controlSize,rootProps,kind,checked,className,...props}: React.ComponentProps<'span'> & {
  kind:'check'|'checkbox'|'radio';checked:boolean|'mixed';
} & ComponentPresentationProps<'span'>) {
  const presentation=useComponentPresentation('indicator',controlSize);
  return presentation.wrap(<span {...props} {...presentation.root(rootProps,cx('xui-selection-mark',className))} data-kind={kind} data-state={String(checked)} aria-hidden="true">
    {checked === 'mixed' ? '−' : checked ? (kind === 'radio' ? '●' : '✓') : null}
  </span>);
}
