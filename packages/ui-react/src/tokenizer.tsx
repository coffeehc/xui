import * as React from 'react';
import {Button} from './button.js';
import {Combobox} from './combobox.js';
import {useField,markFieldControl} from './field-context.js';
import {useControlSize, type ControlSize} from './foundation.js';
import {cx,hasContent} from './shared.js';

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
  /** Responsive uses the bottom picker at viewport widths up to 40rem. */
  presentation?: 'popup' | 'bottom' | 'responsive';
  closeLabel?: string;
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
  /** null 表示候选已由宿主过滤，组件只保留选择与展示。 */
  filterOption?: ((option: TokenizerOption<V>, search: string) => boolean)|null;
  searchValue?:string;
  onSearchValueChange?:(value:string)=>void;
  open?:boolean;
  onOpenChange?:(open:boolean)=>void;
  loading?:boolean;
  loadingLabel?:React.ReactNode;
  feedback?:React.ReactNode;
  footer?:React.ReactNode;
  renderOption?: (option: TokenizerOption<V>) => React.ReactNode;
  renderToken?: (option: TokenizerOption<V>) => React.ReactNode;
}

const narrowPicker = '(max-width: 40rem)';
const subscribeNarrow = (notify: () => void) => {
  const media = window.matchMedia(narrowPicker);
  media.addEventListener('change', notify);
  return () => media.removeEventListener('change', notify);
};
const noSubscription = () => () => {};
const readNarrow = () => window.matchMedia(narrowPicker).matches;
const wide = () => false;

/** One input for a controlled set of IDs. The host owns confirmed values and query submission. */
export const Tokenizer = /* @__PURE__ */ markFieldControl(function Tokenizer<V extends string>(props: TokenizerProps<V>) {
  const {options, value, onValueChange, label, emptyLabel, removeLabel, disabled, readOnly,
    filterOption, renderToken, renderOption} = props;
  const {id, required, ...description} = useField(props);
  const size = useControlSize(props.controlSize);
  const anchor = React.useRef<HTMLDivElement>(null);
  const trigger = React.useRef<HTMLButtonElement>(null);
  const [localExpanded, setLocalExpanded] = React.useState(false);
  const [localSearch, setLocalSearch] = React.useState('');
  const expanded=props.open??localExpanded,search=props.searchValue??localSearch;
  const setExpanded=(next:boolean)=>{if(props.open===undefined)setLocalExpanded(next);props.onOpenChange?.(next);};
  const setSearch=(next:string)=>{if(props.searchValue===undefined)setLocalSearch(next);props.onSearchValueChange?.(next);};
  const editable = !disabled && !readOnly;
  const open = expanded && editable;
  const responsive = props.presentation === 'responsive';
  const narrow = React.useSyncExternalStore(responsive ? subscribeNarrow : noSubscription, responsive ? readNarrow : wide, wide);
  const preferBottom = props.presentation === 'bottom' || (responsive && narrow);
  const [openedAtBottom, setOpenedAtBottom] = React.useState(preferBottom);
  // 展开时固定本次弹层位置，打开期间调整视口不搬移焦点。
  React.useLayoutEffect(()=>{if(open)setOpenedAtBottom(preferBottom);},[open]);
  const bottom = open ? openedAtBottom : preferBottom;
  const pickerId = React.useId();
  const selected = React.useMemo(() => [...value], [value]);
  const byValue = React.useMemo(() => new Map(options.map(option => [option.value, option])), [options]);
  const ids = React.useMemo(() => Array.from(byValue.keys()), [byValue]);
  const {contains} = Combobox.useFilter();
  const query = search.trim();
  const matches = React.useMemo(() => query&&filterOption!==null ? options.filter(option =>
    filterOption ? filterOption(option, query) : contains(option.label, query)).map(option => option.value) : ids,
    [options, ids, query, filterOption, contains]);
  React.useEffect(() => {
    if (!editable) { setExpanded(false); setSearch(''); }
  }, [editable]);
  if (byValue.size !== options.length || new Set(selected).size !== selected.length)
    throw new TypeError('Tokenizer requires unique option IDs and unique selected IDs');
  const presentation = (part: string) => ({'data-xui-component': 'tokenizer', 'data-xui-part': part, 'data-control-size': size});
  const optionLabel = (id: V) => byValue.get(id)?.label ?? id;

  const searchInput = <Combobox.Input {...presentation('input')} controlSize={size} id={bottom ? pickerId : id} ref={props.ref} {...description}
        aria-label={label} placeholder={selected.length ? undefined : props.placeholder}
        onKeyDown={event => {
          if (event.nativeEvent.isComposing || event.keyCode === 229 || (event.key === 'Escape' && !open))
            event.preventBaseUIHandler();
          else if (event.key === 'Enter' && open) event.preventDefault();
        }}/>;

  return <Combobox.Root<V, true> multiple autoHighlight modal={bottom} items={ids} filteredItems={matches} filter={null} value={selected}
    onValueChange={next => { if (editable) onValueChange(next); }}
    itemToStringLabel={optionLabel} itemToStringValue={id => id}
    inputValue={search} onInputValueChange={setSearch} open={open}
    onOpenChange={(next, details) => {
      if (!next) setSearch('');
      // Keep the field ready for a second pick; an actual dismissal still closes it.
      if (!next && details.reason === 'item-press') details.cancel();
      else {
        if (next && !expanded) setOpenedAtBottom(preferBottom);
        setExpanded(next);
      }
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
      {bottom ? <Combobox.Trigger ref={trigger} id={id} {...description} disabled={!editable} aria-label={label}
        render={<Button variant="text"/>}>{props.placeholder || label}</Combobox.Trigger> : searchInput}
    </Combobox.Chips>
    <Combobox.Content {...presentation('popup')} data-presentation={bottom ? 'bottom' : 'popup'}
      initialFocus={bottom ? true : undefined} finalFocus={bottom ? trigger : undefined}
      positionerProps={bottom ? {anchor, className:'xui-tokenizer-bottom', positionMethod:'fixed', style:{position:'fixed',inset:'auto 0 0',transform:'none',width:'100%'}} : {anchor}}>
      {bottom && <div className="xui-tokenizer-picker-header">{searchInput}
        <Button variant="text" onClick={()=>{setExpanded(false);setSearch('');}}>{props.closeLabel ?? '完成'}</Button>
      </div>}
      {props.loading&&<div role="status" {...presentation('feedback')}>{props.loadingLabel??'正在加载…'}</div>}
      {hasContent(props.feedback)&&<div {...presentation('feedback')}>{props.feedback}</div>}
      {!props.loading&&!hasContent(props.feedback)&&<Combobox.Empty>{emptyLabel}</Combobox.Empty>}
      <Combobox.List aria-busy={props.loading||undefined}>{(id: V) => {
        const option = byValue.get(id)!;
        return <Combobox.Item key={id} value={id} disabled={option.disabled} aria-label={option.ariaLabel} {...presentation('option')}>
          {renderOption ? renderOption(option) : option.label}<Combobox.ItemIndicator aria-hidden="true"> ✓</Combobox.ItemIndicator>
        </Combobox.Item>;
      }}</Combobox.List>
      {hasContent(props.footer)&&<div {...presentation('footer')}>{props.footer}</div>}
    </Combobox.Content>
  </Combobox.Root>;
});
