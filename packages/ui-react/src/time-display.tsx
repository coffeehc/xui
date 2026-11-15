import * as React from 'react';

type Instant = Date | number;
function millis(value: Instant) {
  const ms = new Date(value).getTime();
  if (!Number.isFinite(ms)) throw new RangeError('Expected a valid instant in milliseconds');
  return ms;
}
function useClock(live: boolean, fixed: number | undefined, interval: number) {
  const [clock, setClock] = React.useState<number | null>(null);
  React.useEffect(() => {
    if (!live || fixed !== undefined) return;
    setClock(Date.now());
    const timer = setInterval(() => setClock(Date.now()), interval);
    return () => clearInterval(timer);
  }, [live, fixed, interval]);
  return fixed === undefined ? clock : millis(fixed);
}
export interface TimestampProps extends Omit<React.ComponentProps<'time'>, 'children'|'dateTime'> {
  value: Instant; locale?: string; timeZone?: string; relative?: boolean; now?: number;
}
function relativeText(delta: number, locale: string) {
  const periods: [Intl.RelativeTimeFormatUnit, number][] = [['day',86400000],['hour',3600000],['minute',60000],['second',1000]];
  const [unit, scale] = periods.find(([,span]) => Math.abs(delta) >= span) ?? periods[periods.length - 1];
  return new Intl.RelativeTimeFormat(locale,{numeric:'auto'}).format(Math.round(delta / scale),unit);
}
export function Timestamp({value, locale='zh-CN', timeZone='UTC', relative=false, now, ...props}: TimestampProps) {
  const ms = millis(value);
  const clock = useClock(relative, now, 1000);
  const absolute = new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeStyle:'long',timeZone}).format(ms);
  return <time dateTime={new Date(ms).toISOString()} title={absolute} aria-label={relative ? absolute : undefined} {...props}>
    {relative && clock !== null ? relativeText(ms-clock,locale) : absolute}
  </time>;
}

export interface TimerProps extends Omit<React.ComponentProps<'time'>, 'children'|'dateTime'> {
  start: Instant; end?: Instant; now?: number;
}
export function Timer({start, end, now, ...props}: TimerProps) {
  const clock = useClock(end === undefined, now, 1000);
  const until = end === undefined ? clock : millis(end);
  const from = millis(start);
  const seconds = until === null ? null : Math.max(0,Math.floor((until-from)/1000));
  const parts = seconds === null ? [] : [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60];
  return <time {...props} role="timer" dateTime={seconds === null ? undefined : 'PT'+seconds+'S'}>
    {seconds === null ? '—' : parts.map(n => String(n).padStart(2,'0')).join(':')}
  </time>;
}
