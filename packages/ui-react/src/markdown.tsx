import {useComponentPresentation,type ComponentPresentationProps} from './component-presentation.js';
import * as React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {CodeBlock,Typography} from './display.js';
import {Table,TableContainer} from './table.js';

/** CommonMark 与 GFM 正文，保留安全 URL 默认处理，不执行原始 HTML。 */
export interface MarkdownProps extends ComponentPresentationProps<'div'> {value:string;className?:string;tableLabel?:string}
export function Markdown({controlSize,rootProps,value,className,tableLabel='正文表格'}:MarkdownProps) {
  const presentation=useComponentPresentation('markdown',controlSize);
  return presentation.wrap(<div {...presentation.root(rootProps,['xui-markdown',className].filter(Boolean).join(' '))}><ReactMarkdown remarkPlugins={[remarkGfm]} components={{
    a:({node,...props})=><Typography.Link {...props}/>,
    table:({node,...props})=><TableContainer aria-label={tableLabel}><Table {...props} aria-label={tableLabel} stickyHeader={false}/></TableContainer>,
    pre:({children})=>{
      const code=React.Children.toArray(children)[0];
      if(!React.isValidElement<{children?:React.ReactNode;className?:string}>(code))return <pre>{children}</pre>;
      const language=code.props.className?.match(/(?:^|\s)language-([^\s]+)/)?.[1];
      return <CodeBlock value={String(code.props.children??'').replace(/\n$/,'')} language={language}/>;
    },
  }}>{value}</ReactMarkdown></div>);
}
