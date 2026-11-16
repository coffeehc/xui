import {useComponentPresentation,type ComponentPresentationProps} from './component-presentation.js';
import * as React from 'react';

type Instant = Date | number;
function millis(value: Instant) {
  const ms = new Date(value).getTime();
  if (!Number.isFinite(ms)) throw new RangeError('Expected a valid instant in milliseconds');
  return ms;
}
function useClock(live: boolean, fixed: number | undefined, interval: number,stopAt?:number) {
  const [clock, setClock] = React.useState<number | null>(null);
  React.useEffect(() => {
    if (!live || fixed !== undefined) return;
    const initial=Date.now();setClock(initial);
    if(stopAt!==undefined&&initial>=stopAt)return;
    const timer = setInterval(() => {const next=Date.now();setClock(next);if(stopAt!==undefined&&next>=stopAt)clearInterval(timer);}, interval);
    return () => clearInterval(timer);
  }, [live, fixed, interval,stopAt]);
  return fixed === undefined ? clock : millis(fixed);
}
export interface TimestampProps extends Omit<React.ComponentProps<'time'>, 'children'|'dateTime'>, ComponentPresentationProps<'time'> {
  value: Instant; locale?: string; timeZone?: string; relative?: boolean; now?: number;
}
function relativeText(delta: number, locale: string) {
  const periods: [Intl.RelativeTimeFormatUnit, number][] = [['day',86400000],['hour',3600000],['minute',60000],['second',1000]];
  const [unit, scale] = periods.find(([,span]) => Math.abs(delta) >= span) ?? periods[periods.length - 1];
  return new Intl.RelativeTimeFormat(locale,{numeric:'auto'}).format(Math.round(delta / scale),unit);
}
export function Timestamp({controlSize,rootProps,value, locale='zh-CN', timeZone='UTC', relative=false, now, ...props}: TimestampProps) {
  const presentation=useComponentPresentation('timestamp',controlSize);
  const ms = millis(value);
  const clock = useClock(relative, now, 1000);
  const absolute = new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeStyle:'long',timeZone}).format(ms);
  return presentation.wrap(<time {...presentation.root(rootProps,undefined)} dateTime={new Date(ms).toISOString()} title={absolute} aria-label={relative ? absolute : undefined} {...props}>
    {relative && clock !== null ? relativeText(ms-clock,locale) : absolute}
  </time>);
}

export interface TimerProps extends Omit<React.ComponentProps<'time'>, 'children'|'dateTime'>, ComponentPresentationProps<'time'> {
  start: Instant; end?: Instant; now?: number;
}
export function Timer({controlSize,rootProps,start, end, now, ...props}: TimerProps) {
  const presentation=useComponentPresentation('timer',controlSize);
  const clock = useClock(end === undefined, now, 1000);
  const until = end === undefined ? clock : millis(end);
  const from = millis(start);
  const seconds = until === null ? null : Math.max(0,Math.floor((until-from)/1000));
  const parts = seconds === null ? [] : [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60];
  return presentation.wrap(<time {...presentation.root(rootProps,undefined)} {...props} role="timer" dateTime={seconds === null ? undefined : 'PT'+seconds+'S'}>
    {seconds === null ? '—' : parts.map(n => String(n).padStart(2,'0')).join(':')}
  </time>);
}

/** 截止时刻以毫秒或 Date 表示，每个截止时刻只触发一次完成回调，now 可固定时钟。 */
export interface CountdownProps extends Omit<React.ComponentProps<'time'>,'children'|'dateTime'>, ComponentPresentationProps<'time'> {
  until:Instant;now?:number;onComplete?:()=>void;
}
export function Countdown({controlSize,rootProps,until,now,onComplete,...props}:CountdownProps) {
  const presentation=useComponentPresentation('countdown',controlSize);
  const end=millis(until),clock=useClock(true,now,1000,end),completed=React.useRef<number|null>(null);
  const latest=React.useRef(onComplete);latest.current=onComplete;
  const seconds=clock===null?null:Math.max(0,Math.ceil((end-clock)/1000));
  React.useEffect(()=>{
    if(seconds===0&&completed.current!==end){completed.current=end;latest.current?.();}
  },[seconds,end]);
  const parts=seconds===null?[]:[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60];
  return presentation.wrap(<time {...presentation.root(rootProps,undefined)} {...props} role="timer" dateTime={new Date(end).toISOString()}>{seconds===null?'—':parts.map(part=>String(part).padStart(2,'0')).join(':')}</time>);
}
