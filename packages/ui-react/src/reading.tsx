import * as React from 'react';
import {parseHttpURL} from '@coffeehc/xui-runtime/text-links';
import {cx} from './shared.js';

export function Blockquote({attribution,children,className,...props}:React.ComponentProps<'blockquote'> & {attribution?:React.ReactNode}) {
  return <figure className="xui-quotation"><blockquote {...props} className={cx('xui-blockquote',className)}>{children}</blockquote>
    {attribution && <figcaption>{attribution}</figcaption>}
  </figure>;
}
export function Citation({href,children,className,...props}:React.ComponentProps<'a'> & {href:string}) {
  // 接受页面片段、站内相对路径和 HTTP(S) 来源，其他协议只呈现引用文字。
  const safe = !/[\s\\\u0000-\u001f\u007f]/u.test(href) && href.length > 0 &&
    (!/^[a-z][a-z\d+.-]*:/i.test(href) && !href.startsWith('//') || parseHttpURL(href) !== null);
  return <cite className={cx('xui-citation',className)}>{safe ? <a {...props} className="xui-link" href={href}>{children}</a> : children}</cite>;
}
export function Indicator({kind,checked,className,...props}: React.ComponentProps<'span'> & {
  kind:'check'|'checkbox'|'radio';checked:boolean|'mixed';
}) {
  return <span {...props} className={cx('xui-selection-mark',className)} data-kind={kind} data-state={String(checked)} aria-hidden="true">
    {checked === 'mixed' ? '−' : checked ? (kind === 'radio' ? '●' : '✓') : null}
  </span>;
}
