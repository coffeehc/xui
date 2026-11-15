import * as React from 'react';
import { cx } from './shared.js';

export interface StepperStep {
  id: string;
  label: React.ReactNode;
}
export interface StepperProps extends Omit<React.ComponentProps<'ol'>, 'children'> {
  steps: readonly StepperStep[];
  /** 当前步骤的稳定 ID。没有当前步骤时传 null，切换由页面处理。 */
  current: string | null;
}

export function Stepper({ steps, current, className, ...props }: StepperProps) {
  const ids = new Set(steps.map(step => step.id));
  if (ids.size !== steps.length || ids.has('')) throw new TypeError('Stepper requires distinct, nonempty step IDs');
  if (current !== null && !ids.has(current)) throw new RangeError('Stepper current ID must belong to steps');
  return (
    <ol role="list" {...props} className={cx('xui-stepper', className)}>
      {steps.map((step, index) => (
        <li key={step.id} aria-current={step.id === current ? 'step' : undefined}>
          <span className="xui-step-number" aria-hidden="true">{index + 1}</span>
          <span>{step.label}</span>
        </li>
      ))}
    </ol>
  );
}
