import {compoundPart} from './foundation.js';
import * as React from 'react';
import { cx } from './shared.js';

export function VisuallyHidden({ className, ...props }: React.ComponentProps<'span'>) {
  return <span {...props} className={cx('xui-visually-hidden', className)}/>;
}

export interface KbdProps extends Omit<React.ComponentProps<'span'>, 'children'> {
  keys: readonly string[];
  label?: string;
}

export function Kbd({ keys, label, className, ...props }: KbdProps) {
  if (!keys.length || keys.some(key => !key.trim())) throw new TypeError('Kbd requires nonempty key names');
  return <span {...props} {...compoundPart('kbd','root')} className={cx('xui-kbd', className)} role="img" aria-label={label ?? keys.join(' + ')}>
    {keys.map((key, index) => <kbd {...compoundPart('kbd','key')} key={index} aria-hidden="true">{key}</kbd>)}
  </span>;
}
