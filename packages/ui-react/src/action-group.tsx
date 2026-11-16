import {compoundPart} from './foundation.js';
import * as React from 'react';
import { Toolbar } from '@base-ui/react/toolbar';
import { Button } from './button.js';
import { branded, cx } from './shared.js';

export const ButtonGroup = {
  Root({className, ...props}: React.ComponentProps<typeof Toolbar.Root>) {
    return <Toolbar.Root {...props} {...compoundPart('buttonGroup','root')} className={branded('xui-connected-actions', className)}/>;
  },
  Button({render, ...props}: React.ComponentProps<typeof Toolbar.Button>) {
    return <Toolbar.Button {...compoundPart('buttonGroup','button')} focusableWhenDisabled={false} {...props} render={render ?? <Button variant="outline"/>}/>;
  },
};

type CardAction = {href: string; onAction?: never} | {href?: never; onAction: () => void};
export type ClickableCardProps = React.ComponentProps<'article'> & CardAction & {title: string};
export function ClickableCard({href, onAction, title, children, className, ...props}: ClickableCardProps) {
  return <article {...props} {...compoundPart('clickableCard','root')} className={cx('xui-surface xui-clickable-card',className)} data-padding="default">
    {href !== undefined
      ? <a {...compoundPart('clickableCard','action')} className="xui-card-primary" href={href}>{title}</a>
      : <button {...compoundPart('clickableCard','action')} className="xui-card-primary" type="button" onClick={onAction}>{title}</button>}
    {React.Children.count(children)>0 && <div {...compoundPart('clickableCard','content')} className="xui-card-secondary">{children}</div>}
  </article>;
}
