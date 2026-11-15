import * as React from 'react';
import { cx } from './shared.js';

type CodeProps = Omit<React.ComponentProps<'code'>, 'children' | 'dangerouslySetInnerHTML'>;
export type CodeSurfaceProps = Omit<React.ComponentProps<'pre'>, 'dangerouslySetInnerHTML' | 'wrap'> & {
  wrap?: boolean;
  codeProps?: CodeProps;
};
/** Plain code markup is shared with Typography.Code without loading highlighting or clipboard behavior. */
export function CodeSurface({
  children,
  wrap = true,
  codeProps,
  className,
  tabIndex,
  role,
  ...props
}: CodeSurfaceProps) {
  const namedRegion = !wrap && (props['aria-label'] || props['aria-labelledby']);
  return (
    <pre
      {...props}
      role={role ?? (namedRegion ? 'region' : undefined)}
      className={cx('xui-code-block', className)}
      tabIndex={tabIndex ?? (wrap ? undefined : 0)}
      data-xui-component="codeBlock"
      data-xui-part="root"
      data-wrap={wrap}
    >
      <code
        {...codeProps}
        className={cx('xui-code', codeProps?.className)}
        data-xui-component="codeBlock"
        data-xui-part="code"
      >
        {children}
      </code>
    </pre>
  );
}
