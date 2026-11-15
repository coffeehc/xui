import * as React from 'react';
import {cx} from './shared.js';

export interface ResizableProps extends Omit<React.ComponentProps<'div'>,'children'> {
  label: string; first: React.ReactNode; second: React.ReactNode;
  value?: number; defaultValue?: number; onValueChange?: (percent:number) => void;
  min?: number; max?: number;
}
export function Resizable({label, first, second, value, defaultValue=50, onValueChange, min=10, max=90, className,...props}: ResizableProps) {
  if (![min,max,value ?? defaultValue].every(Number.isFinite) || min < 0 || max > 100 || min >= max) throw new RangeError('Invalid Resizable percentage bounds');
  const [local, setLocal] = React.useState(defaultValue);
  const clamp = (n:number) => Math.max(min, Math.min(max,n));
  const percent = clamp(value ?? local);
  const remaining = 100 - percent;
  const firstId = React.useId();
  const drag = React.useRef<{id:number;x:number;start:number;span:number;direction:number} | null>(null);
  function resize(next:number) {
    next = clamp(next);
    if (value === undefined) setLocal(next);
    if (next !== percent) onValueChange?.(next);
  }
  return <div {...props} className={cx('xui-resizable',className)} style={{...props.style,
    gridTemplateColumns:`minmax(0,${percent}fr) auto minmax(0,${remaining}fr)`}}>
    <div id={firstId} className="xui-resize-pane">{first}</div>
    <div className="xui-resize-handle" role="separator" aria-orientation="vertical" aria-label={label}
      aria-controls={firstId} aria-valuemin={min} aria-valuemax={max} aria-valuenow={percent} tabIndex={0}
      onKeyDown={event => {
        const step = getComputedStyle(event.currentTarget).direction === 'rtl' ? -1 : 1;
        const changes:Record<string,number> = {Home:min,End:max,ArrowLeft:percent-step,ArrowRight:percent+step};
        if (Object.hasOwn(changes,event.key)) { event.preventDefault(); resize(changes[event.key]); }
      }}
      onPointerDown={event => {
        if (event.button !== 0 || !event.isPrimary) return;
        const handle = event.currentTarget;
        const span = handle.previousElementSibling!.getBoundingClientRect().width + handle.nextElementSibling!.getBoundingClientRect().width;
        if (span <= 0) return;
        drag.current = {id:event.pointerId,x:event.clientX,start:percent,span,direction:getComputedStyle(handle).direction === 'rtl' ? -1 : 1};
        handle.setPointerCapture(event.pointerId);
        handle.focus();
      }}
      onPointerMove={event => {
        const start = drag.current;
        if (start && start.id === event.pointerId) resize(start.start + (event.clientX-start.x)*100/start.span*start.direction);
      }}
      onLostPointerCapture={() => {drag.current = null;}}/>
    <div className="xui-resize-pane">{second}</div>
  </div>;
}
