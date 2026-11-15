import * as React from 'react';
import {Combobox} from './combobox.js';
import {useField} from './field-context.js';
import {useControlSize, type ControlSize} from './foundation.js';
import {cx} from './shared.js';

export interface TokenizerOption<V extends string = string> {
  value: V;
  label: string;
  /** Accessible option name for custom content or equally named choices. */
  ariaLabel?: string;
  /** Unavailable as a suggestion. An existing token can still be removed. */
  disabled?: boolean;
}

export interface TokenizerProps<V extends string = string> {
  options: readonly TokenizerOption<V>[];
  value: readonly V[];
  onValueChange: (value: V[]) => void;
  label: string;
  emptyLabel: string;
  removeLabel: (label: string, value: V) => string;
  placeholder?: string;
  name?: string;
  form?: string;
  id?: string;
  ref?: React.Ref<HTMLInputElement>;
  'aria-describedby'?: string;
  'aria-invalid'?: React.AriaAttributes['aria-invalid'];
  required?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  controlSize?: ControlSize;
  className?: string;
  style?: React.CSSProperties;
  filterOption?: (option: TokenizerOption<V>, search: string) => boolean;
  renderOption?: (option: TokenizerOption<V>) => React.ReactNode;
  renderToken?: (option: TokenizerOption<V>) => React.ReactNode;
}

/** One input for a controlled set of IDs. The host owns confirmed values and query submission. */
export function Tokenizer<V extends string>(props: TokenizerProps<V>) {
  const {options, value, onValueChange, label, emptyLabel, removeLabel, disabled, readOnly,
    filterOption, renderToken, renderOption} = props;
  const {id, required, ...description} = useField(props);
  const size = useControlSize(props.controlSize);
  const anchor = React.useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const editable = !disabled && !readOnly;
  const open = expanded && editable;
  const selected = React.useMemo(() => [...value], [value]);
  const byValue = React.useMemo(() => new Map(options.map(option => [option.value, option])), [options]);
  const ids = React.useMemo(() => Array.from(byValue.keys()), [byValue]);
  const {contains} = Combobox.useFilter();
  const query = search.trim();
  const matches = React.useMemo(() => query ? options.filter(option =>
    filterOption ? filterOption(option, query) : contains(option.label, query)).map(option => option.value) : ids,
    [options, ids, query, filterOption, contains]);
  React.useEffect(() => {
    if (!editable) { setExpanded(false); setSearch(''); }
  }, [editable]);
  if (byValue.size !== options.length || new Set(selected).size !== selected.length)
    throw new TypeError('Tokenizer requires unique option IDs and unique selected IDs');
  const presentation = (part: string) => ({'data-xui-component': 'tokenizer', 'data-xui-part': part, 'data-control-size': size});
  const optionLabel = (id: V) => byValue.get(id)?.label ?? id;

  return <Combobox.Root<V, true> multiple autoHighlight items={ids} filteredItems={matches} filter={null} value={selected}
    onValueChange={next => { if (editable) onValueChange(next); }}
    itemToStringLabel={optionLabel} itemToStringValue={id => id}
    inputValue={search} onInputValueChange={setSearch} open={open}
    onOpenChange={(next, details) => {
      if (!next) setSearch('');
      // Keep the field ready for a second pick; an actual dismissal still closes it.
      if (!next && details.reason === 'item-press') details.cancel();
      else setExpanded(next);
    }}
    disabled={disabled} readOnly={readOnly} required={required} name={props.name} form={props.form}>
    <Combobox.Chips {...presentation('root')} ref={anchor} aria-label={label}
      data-invalid={description['aria-invalid']} data-disabled={disabled || undefined}
      className={cx('xui-input-group xui-tokenizer', props.className)} style={props.style}>
      {selected.map(id => {
        const option = byValue.get(id) ?? {value: id, label: id};
        return <Combobox.Chip key={id} {...presentation('token')} className="xui-badge xui-tag" data-variant="soft" data-tone="neutral">
          <span className="xui-tag-label">{renderToken ? renderToken(option) : option.label}</span>
          {editable && <Combobox.ChipRemove className="xui-button" data-variant="ghost" data-size="xs"
            {...presentation('remove')} aria-label={removeLabel(option.label, id)}>×</Combobox.ChipRemove>}
        </Combobox.Chip>;
      })}
      <Combobox.Input {...presentation('input')} controlSize={size} id={id} ref={props.ref} {...description}
        aria-label={label} placeholder={selected.length ? undefined : props.placeholder}
        onKeyDown={event => {
          if (event.nativeEvent.isComposing || event.keyCode === 229 || (event.key === 'Escape' && !open))
            event.preventBaseUIHandler();
          else if (event.key === 'Enter' && open) event.preventDefault();
        }}/>
    </Combobox.Chips>
    <Combobox.Content {...presentation('popup')} positionerProps={{anchor}}>
      <Combobox.Empty>{emptyLabel}</Combobox.Empty>
      <Combobox.List>{(id: V) => {
        const option = byValue.get(id)!;
        return <Combobox.Item key={id} value={id} disabled={option.disabled} aria-label={option.ariaLabel} {...presentation('option')}>
          {renderOption ? renderOption(option) : option.label}<Combobox.ItemIndicator aria-hidden="true"> ✓</Combobox.ItemIndicator>
        </Combobox.Item>;
      }}</Combobox.List>
    </Combobox.Content>
  </Combobox.Root>;
}
