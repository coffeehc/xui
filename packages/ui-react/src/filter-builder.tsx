import * as React from 'react';
import { parseCalendarDate } from '@coffeehc/xui-runtime/calendar';
import { parseDateTimeValue } from '@coffeehc/xui-runtime/date-time';
import { Button } from './button.js';
import { Field, Input, NativeSelect } from './forms.js';
import { Tokenizer, type TokenizerOption, type TokenizerProps } from './tokenizer.js';
import { compoundPart } from './foundation.js';

export type FilterField = { id: string; label: string } & (
  | { kind: 'choices'; options: readonly TokenizerOption[] }
  | { kind: 'range'; inputType: 'number' | 'date' | 'datetime-local' }
);
export type FilterCondition =
  | { field: string; operator: 'in' | 'notIn'; values: readonly string[] }
  | { field: string; operator: 'between'; from: string; to: string };
export interface FilterBuilderLabels {
  field: string;
  add: string;
  operator: string;
  in: string;
  notIn: string;
  between: string;
  from: string;
  to: string;
  empty: string;
  done: string;
  remove: (label: string) => string;
}
const defaults: FilterBuilderLabels = {
  field: '筛选字段',
  add: '添加条件',
  operator: '运算符',
  in: '属于',
  notIn: '不属于',
  between: '在区间内',
  from: '起始值',
  to: '结束值',
  empty: '没有匹配项',
  done: '完成',
  remove: (label) => '移除' + label,
};
export interface FilterBuilderProps {
  label: string;
  fields: readonly FilterField[];
  value: readonly FilterCondition[];
  onValueChange: (next: FilterCondition[]) => void;
  labels?: Partial<FilterBuilderLabels>;
  presentation?: TokenizerProps['presentation'];
  disabled?: boolean;
}
type RangeField = Extract<FilterField, { kind: 'range' }>;
function rangeValue(type: RangeField['inputType'], raw: string): string | number {
  if (type === 'number')
    return /^-?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?$/i.test(raw) && Number.isFinite(Number(raw))
      ? Number(raw)
      : NaN;
  // Validate canonical wall-clock values without applying the browser time zone.
  try {
    if (type === 'date') parseCalendarDate(raw);
    else parseDateTimeValue(raw);
    return raw;
  } catch {
    return NaN;
  }
}
/** Return the first incomplete or invalid field. Either range bound may be open. */
export function invalidFilterField(
  fields: readonly FilterField[],
  conditions: readonly FilterCondition[],
): string | undefined {
  const seen = new Set<string>();
  for (const condition of conditions) {
    const field = fields.find((candidate) => candidate.id === condition.field);
    if (!field || seen.has(field.id)) return condition.field;
    seen.add(field.id);
    if (condition.operator === 'between') {
      if (field.kind !== 'range' || (!condition.from && !condition.to)) return field.id;
      const from = condition.from ? rangeValue(field.inputType, condition.from) : undefined;
      const to = condition.to ? rangeValue(field.inputType, condition.to) : undefined;
      if (Number.isNaN(from) || Number.isNaN(to) || (from !== undefined && to !== undefined && from > to))
        return field.id;
    } else if (
      field.kind !== 'choices' ||
      !['in', 'notIn'].includes(condition.operator) ||
      !condition.values.length ||
      new Set(condition.values).size !== condition.values.length
    )
      return field.id;
  }
}
/** One clause per field, combined with AND. Domain mapping and applying the draft belong to the host. */
export function FilterBuilder({
  label,
  fields,
  value,
  onValueChange,
  labels,
  presentation,
  disabled,
}: FilterBuilderProps) {
  const text = { ...defaults, ...labels };
  const [candidate, setCandidate] = React.useState('');
  const picker = React.useRef<HTMLSelectElement>(null);
  const available = fields.filter((field) => !value.some((condition) => condition.field === field.id));
  const nextField = available.find((field) => field.id === candidate) ?? available[0];
  const update = (condition: FilterCondition) =>
    onValueChange(value.map((current) => (current.field === condition.field ? condition : current)));
  return (
    <fieldset
      aria-label={label}
      disabled={disabled}
      className="xui-filter-builder"
      {...compoundPart('filterBuilder', 'root')}
    >
      {value.map((condition) => {
        const field = fields.find((field) => field.id === condition.field);
        const title = field?.label ?? condition.field;
        return (
          <fieldset
            key={condition.field}
            className="xui-filter-condition"
            {...compoundPart('filterBuilder', 'condition')}
          >
            <legend>{title}</legend>
            {field?.kind === 'choices' && condition.operator !== 'between' && (
              <>
                <Field label={text.operator}>
                  <NativeSelect
                    value={condition.operator}
                    onChange={(event) =>
                      update({ ...condition, operator: event.target.value === 'notIn' ? 'notIn' : 'in' })
                    }
                  >
                    <option value="in">{text.in}</option>
                    <option value="notIn">{text.notIn}</option>
                  </NativeSelect>
                </Field>
                <Tokenizer
                  label={title}
                  disabled={disabled}
                  emptyLabel={text.empty}
                  removeLabel={text.remove}
                  closeLabel={text.done}
                  presentation={presentation}
                  options={field.options}
                  value={condition.values}
                  onValueChange={(values) => update({ ...condition, values })}
                />
              </>
            )}
            {field?.kind === 'range' && condition.operator === 'between' && (
              <>
                <span>{text.between}</span>
                <Field label={text.from}>
                  <Input
                    type={field.inputType}
                    step={field.inputType === 'number' ? 'any' : undefined}
                    value={condition.from}
                    onChange={(event) => update({ ...condition, from: event.target.value })}
                  />
                </Field>
                <Field label={text.to}>
                  <Input
                    type={field.inputType}
                    step={field.inputType === 'number' ? 'any' : undefined}
                    value={condition.to}
                    onChange={(event) => update({ ...condition, to: event.target.value })}
                  />
                </Field>
              </>
            )}
            <Button
              variant="text"
              aria-label={text.remove(title)}
              onClick={() => {
                onValueChange(value.filter((current) => current.field !== condition.field));
                requestAnimationFrame(() => picker.current?.focus());
              }}
            >
              {text.remove(title)}
            </Button>
          </fieldset>
        );
      })}
      <div className="xui-filter-condition" {...compoundPart('filterBuilder', 'actions')}>
        <NativeSelect
          aria-label={text.field}
          ref={picker}
          disabled={!nextField}
          value={nextField?.id ?? ''}
          onChange={(event) => setCandidate(event.target.value)}
        >
          {available.map((field) => (
            <option key={field.id} value={field.id}>
              {field.label}
            </option>
          ))}
        </NativeSelect>
        <Button
          variant="outline"
          disabled={!nextField}
          onClick={() => {
            if (nextField)
              onValueChange([
                ...value,
                nextField.kind === 'choices'
                  ? { field: nextField.id, operator: 'in', values: [] }
                  : { field: nextField.id, operator: 'between', from: '', to: '' },
              ]);
          }}
        >
          {text.add}
        </Button>
      </div>
    </fieldset>
  );
}
