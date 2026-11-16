import {compoundPart} from './foundation.js';
import * as React from 'react';
import {
  createCopyController,
  copyableLabels,
  type CopyableLabels,
  type CopyStatus,
  type ClipboardWriter,
} from '@coffeehc/xui-runtime/display';
import { Button } from './button.js';
import { cx } from './shared.js';
import { useOwnedController, type ControllerProps, assertControllerProps } from './controller.js';

type CopyController = ReturnType<typeof createCopyController>;
type CopyableModelOptions = Parameters<typeof createCopyController>[0];
export type CopyableProps = Omit<React.ComponentProps<'span'>, 'children'> & {
  labels?: Partial<CopyableLabels>;
} & ControllerProps<CopyController, CopyableModelOptions>;
export function CopyControl({ showValue, ...props }: CopyableProps & { showValue: boolean }) {
  const { labels: overrides, className } = props,
    injected = 'controller' in props ? props.controller : undefined,
    options = props as CopyableModelOptions;
  assertControllerProps(injected, props, ['value', 'disabled', 'writeText', 'onStatusChange']);
  const latest = React.useRef(options.onStatusChange);
  latest.current = options.onStatusChange;
  const owner = useOwnedController(injected, () =>
    createCopyController({ ...options, onStatusChange: (status) => latest.current?.(status) }),
  );
  const state = React.useSyncExternalStore(owner.subscribe, owner.getState, owner.getState),
    labels = { ...copyableLabels, ...overrides };
  React.useLayoutEffect(() => {
    if (!injected) owner.update({ ...options, onStatusChange: (status) => latest.current?.(status) });
  }, [owner, injected, options.value, options.disabled, options.writeText, options.onStatusChange]);
  const {
    labels: _labels,
    className: _className,
    value: _value,
    disabled: _disabled,
    writeText: _writeText,
    onStatusChange: _onStatusChange,
    controller: _controller,
    ...spanProps
  } = props as CopyableProps & {
    value?: string;
    disabled?: boolean;
    writeText?: ClipboardWriter;
    onStatusChange?: (status: CopyStatus) => void;
    controller?: CopyController;
  };
  return (
    <span {...spanProps} {...compoundPart('copyable','root')} className={cx('xui-copyable', className)} data-status={state.status}>
      {showValue && <code {...compoundPart('copyable','value')} className="xui-code">{state.value}</code>}
      <Button {...compoundPart('copyable','copy')}
        variant="ghost"
        size="xs"
        disabled={state.disabled || state.status === 'copying'}
        onClick={() => {
          void owner.copy();
        }}
      >
        {labels.copy}
      </Button>
      <span {...compoundPart('copyable','status')} className="xui-copyable-status" role="status" aria-live="polite">
        {state.status === 'idle' ? '' : labels[state.status]}
      </span>
    </span>
  );
}
export function Copyable(props: CopyableProps) {
  return <CopyControl {...props} showValue />;
}
