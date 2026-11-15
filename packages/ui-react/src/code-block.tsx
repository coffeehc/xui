import * as React from 'react';
import {cx} from './shared.js';

type CodeProps = Omit<React.ComponentProps<'code'>, 'children' | 'dangerouslySetInnerHTML'>;
export type CodeBlockProps = Omit<React.ComponentProps<'pre'>, 'children' | 'dangerouslySetInnerHTML' | 'wrap'> & {
  value: string;
  /** Keep long lines inside the block, or preserve columns with native horizontal scrolling. */
  wrap?: boolean;
  codeProps?: CodeProps;
};

/** Render the supplied string literally. The pre owns overflow and the code owns text styling. */
export function CodeBlock({value, wrap = true, codeProps, className, tabIndex, role, ...props}: CodeBlockProps) {
  const namedRegion = !wrap && (props['aria-label'] || props['aria-labelledby']);
  return <pre {...props} role={role ?? (namedRegion ? 'region' : undefined)} className={cx('xui-code-block', className)} tabIndex={tabIndex ?? (wrap ? undefined : 0)}
    data-xui-component="codeBlock" data-xui-part="root" data-wrap={wrap}>
    <code {...codeProps} className={cx('xui-code', codeProps?.className)} data-xui-component="codeBlock" data-xui-part="code">{value}</code>
  </pre>;
}
