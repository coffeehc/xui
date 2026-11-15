import * as React from 'react';
import { Calendar } from './calendar.js';
import { Field, Fieldset, Input, type InputProps } from './forms.js';
import { Button } from './button.js';
import { Popover } from './popover.js';

export interface DateFieldProps extends Omit<InputProps, 'type'|'children'> {
  label: string;
  error?: React.ReactNode;
  help?: React.ReactNode;
}
function TemporalField({label, error, help, type, ...props}: DateFieldProps & {type:'date'|'time'}) {
  return <Field label={label} controlId={props.id} required={props.required} help={help} error={error}>
    <Input {...props} type={type}/>
  </Field>;
}
export function DateInput(props: DateFieldProps) { return <TemporalField {...props} type="date"/>; }
export function TimeInput(props: DateFieldProps) { return <TemporalField {...props} type="time"/>; }

export interface DateRangeValue {start: string | null; end: string | null}
export interface DateRangeInputProps {
  label: string; startName: string; endName: string;
  value: DateRangeValue; onValueChange: (range: DateRangeValue) => void;
  startLabel?: string; endLabel?: string; clearLabel?: string; calendarLabel?: string;
  required?: boolean; disabled?: boolean; readOnly?: boolean; error?: string;
  min?: string; max?: string; locale?: string; form?: string;
}
export function DateRangeInput({label, startName, endName, value, onValueChange,
  startLabel='开始日期', endLabel='结束日期', clearLabel='清空范围', calendarLabel='选择日期范围',
  min, max, required, disabled, readOnly, error, locale, form}: DateRangeInputProps) {
  const {start, end} = value;
  const errorId = React.useId();
  const reversed = start !== null && end !== null && start > end;
  const message = error || (reversed ? '结束日期应晚于或等于开始日期' : undefined);
  const shared = {form, disabled, readOnly, 'aria-invalid': message ? true : undefined,
    'aria-describedby': message ? errorId : undefined} as const;
  // 手动编辑允许暂时只有结束日期或端点倒置；日历只接收能表示的范围。
  const calendarValue = {start, end:start && !reversed ? end : null};
  return <Fieldset layout="stack" legend={label} disabled={disabled}>
    <div className="xui-range-fields">
      <DateInput {...shared} name={startName} label={startLabel} required={required || Boolean(end)} min={min}
        max={end && (!max || end < max) ? end : max} value={start ?? ''}
        onChange={event => onValueChange({...value, start:event.target.value || null})}/>
      <DateInput {...shared} name={endName} label={endLabel} required={required || Boolean(start)} max={max}
        min={start && (!min || start > min) ? start : min} value={end ?? ''}
        onChange={event => onValueChange({...value, end:event.target.value || null})}/>
    </div>
    {message && <span className="xui-error" id={errorId}>{message}</span>}
    <div className="xui-toolbar"><Popover.Root>
      <Popover.Trigger disabled={disabled || readOnly} render={<Button variant="outline"/>}>{calendarLabel}</Popover.Trigger>
      <Popover.Content aria-label={calendarLabel}>
        <Calendar mode="range" locale={locale} value={calendarValue} defaultMonth={(start || end)?.slice(0,7)}
          isDateDisabled={date => Boolean(min && date < min || max && date > max)}
          onValueChange={next => { if (next && typeof next === 'object') onValueChange(next); }}/>
      </Popover.Content>
    </Popover.Root>
    <Button variant="text" disabled={disabled || readOnly || (!start && !end)}
      onClick={() => onValueChange({start:null,end:null})}>{clearLabel}</Button></div>
  </Fieldset>;
}
