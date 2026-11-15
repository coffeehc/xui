import type {IconShape} from './icon-shape.js';
import * as React from 'react';
import {bindTextareaAutoResize,type TextareaAutoResizeOptions} from './textarea.js';
import {SimpleSelectControl} from './simple-select.js';
export type {TextareaAutoResizeOptions} from './textarea.js';
import { cx, branded, hasContent } from './shared.js';
import {ControlSizeProvider,useControlSize,spaceValue,type Space,type ControlSize} from './foundation.js';
export type {ControlSize} from './foundation.js';
/** Presentation-only props target a public painted part. */
export type ControlPartProps = Pick<React.ComponentProps<'div'>, 'className' | 'style'>;
type FieldInfo = {
    id: string;
    describedBy?: string;
    invalid: boolean;
    required: boolean;
    register?: (id: string, present: boolean) => void;
};
const FieldContext = React.createContext<FieldInfo | null>(null);
const FormLayoutContext = React.createContext<'vertical' | 'horizontal'>('vertical');
/** Field placement follows its own container width. */
export function FormLayout({ orientation = 'vertical', labelWidth, gap = 'section', className, style, children, ...props }: React.ComponentProps<'div'> & {
    orientation?: 'vertical' | 'horizontal';
    labelWidth?: React.CSSProperties['width'];
    gap?: Space;
}) {
    return <FormLayoutContext.Provider value={orientation}><div {...props} className={cx('xui-form-layout', className)} style={{ '--field-label-width': typeof labelWidth === 'number' ? labelWidth + 'px' : labelWidth, gap: spaceValue(gap), ...style } as React.CSSProperties}>{children}</div></FormLayoutContext.Provider>;
}
/** One Field owns one primary control's identity and supplied validation facts. */
export type FieldRootProps = React.ComponentProps<'div'> & {
    controlId?: string;
    required?: boolean;
    invalid?: boolean;
    orientation?: 'vertical' | 'horizontal';
};
function FieldRoot({ controlId, required = false, invalid = false, orientation, children, className, ...props }: FieldRootProps) {
    const generated = React.useId(), layout = React.useContext(FormLayoutContext), [ids, setIds] = React.useState<readonly string[]>([]);
    const register = React.useCallback((id: string, present: boolean) => setIds(current => present ? (current.includes(id) ? current : [...current, id]) : current.filter(value => value !== id)), []);
    const id = controlId ?? generated, initial: string[] = [];
    const describe = (nodes: React.ReactNode) => {
        for (const child of React.Children.toArray(nodes)) {
            if (!React.isValidElement<{
                id?: string;
                children?: React.ReactNode;
            }>(child) || child.type === FieldRoot)
                continue;
            if (child.type === FieldHelp && hasContent(child.props.children))
                initial.push(child.props.id ?? id + '-help');
            else if (child.type === FieldStatus && hasContent(child.props.children))
                initial.push(child.props.id ?? id + '-status');
            else
                describe(child.props.children);
        }
    };
    describe(children);
    const field = { id, required, invalid, describedBy: [...new Set([...initial, ...ids])].join(' ') || undefined, register };
    return <FieldContext.Provider value={field}><div {...props} data-xui-component="field" data-xui-part="root" data-invalid={invalid || undefined} data-orientation={orientation ?? layout} className={cx('xui-field', className)}>{children}</div></FieldContext.Provider>;
}
function FieldLabel({ className, children, ...props }: React.ComponentProps<'label'>) { const field = React.useContext(FieldContext); return <label {...props} htmlFor={field?.id ?? props.htmlFor} data-xui-component="field" data-xui-part="label" className={cx('xui-label', className)}>{children}{field?.required && <span aria-hidden="true"> *</span>}</label>; }
function FieldControl({ className, ...props }: React.ComponentProps<'div'>) { return <div {...props} data-xui-component="field" data-xui-part="control" className={cx('xui-field-control', className)}/>; }
/** Status color does not replace the host's invalid fact. Empty messages have no description ID. */
export type FieldStatusProps = React.ComponentProps<'p'> & {
    tone?: 'neutral' | 'error' | 'warning' | 'success';
};
function FieldDescription({ tone = 'neutral', status = false, className, id: provided, children, ...props }: FieldStatusProps & {
    status?: boolean;
}) {
    const field = React.useContext(FieldContext), generated = React.useId(), id = provided ?? (field ? field.id + (status ? '-status' : '-help') : generated), present = children !== null && children !== undefined && children !== false && children !== '';
    React.useLayoutEffect(() => { field?.register?.(id, present); return () => field?.register?.(id, false); }, [field?.register, id, present]);
    return present ? <p {...props} id={id} data-xui-component="field" data-xui-part={status ? 'status' : 'help'} data-tone={tone} className={cx(status && tone === 'error' ? 'xui-error' : 'xui-help', className)}>{children}</p> : null;
}
function FieldHelp(props: React.ComponentProps<'p'>) { return <FieldDescription {...props}/>; }
function FieldStatus(props: FieldStatusProps) { return <FieldDescription {...props} status/>; }
export type FieldProps = Omit<React.ComponentProps<'div'>, 'children'> & {
    label: React.ReactNode;
    children: React.ReactNode;
    help?: React.ReactNode;
    error?: React.ReactNode;
    required?: boolean;
    controlId?: string;
};
/** Convenience Field retains its existing DOM, IDs and server-rendered descriptions. */
function FieldFrame({ label, children, help, error, required = false, controlId, className, ...props }: FieldProps) {
    const autoId = React.useId(), orientation = React.useContext(FormLayoutContext);
    const childId = (nodes: React.ReactNode): string | undefined => { for (const child of React.Children.toArray(nodes)) {
        if (!React.isValidElement<{
            id?: string;
            children?: React.ReactNode;
        }>(child))
            continue;
        if ([Input, Textarea, NativeSelect, SimpleSelect, Checkbox, Radio, Switch, 'input', 'textarea', 'select'].includes(child.type as never) && child.props.id)
            return child.props.id;
        if (child.type !== Fieldset) {
            const nested = childId(child.props.children);
            if (nested)
                return nested;
        }
    } };
    const id = controlId ?? childId(children) ?? autoId;
    const describedBy = [help ? `${id}-help` : '', error ? `${id}-error` : ''].filter(Boolean).join(' ') || undefined;
    return <FieldContext.Provider value={{ id, describedBy, invalid: Boolean(error), required }}><div {...props} data-xui-component="field" data-xui-part="root" data-invalid={!!error || undefined} data-orientation={orientation} className={cx('xui-field', className)}>
    <FieldLabel>{label}</FieldLabel>{children}
    {help && <FieldHelp id={`${id}-help`}>{help}</FieldHelp>}{error && <FieldStatus tone="error" id={`${id}-error`}>{error}</FieldStatus>}
  </div></FieldContext.Provider>;
}
export const Field = Object.assign(FieldFrame, { Root: FieldRoot, Label: FieldLabel, Control: FieldControl, Help: FieldHelp, Status: FieldStatus });
function useField(props: {id?: string; 'aria-describedby'?: string; 'aria-invalid'?: React.AriaAttributes['aria-invalid']; required?: boolean}) {
  const field = React.useContext(FieldContext);
  return {id: field?.id ?? props.id, required: props.required ?? field?.required, 'aria-invalid': props['aria-invalid'] ?? (field?.invalid || undefined), 'aria-describedby': [field?.describedBy,props['aria-describedby']].filter(Boolean).join(' ') || undefined};
}
export type InputProps=React.ComponentProps<'input'>&{controlSize?:ControlSize;controlProps?:ControlPartProps};
export function Input({className,controlSize,controlProps,style,...props}:InputProps) { const size=useControlSize(controlSize);return <input {...props} {...useField(props)} data-control-size={size} data-xui-component="input" data-xui-part="control" className={cx('xui-input',className,controlProps?.className)} style={{...style,...controlProps?.style}} />; }
export type TextareaProps=React.ComponentProps<'textarea'>&{
  /** Opt in with a row cap. Default scrolling and native resize remain unchanged when omitted. */
  autoResize?:TextareaAutoResizeOptions;controlSize?:ControlSize;controlProps?:ControlPartProps;
};
export function Textarea({className,autoResize,ref,controlSize,controlProps,style,...props}:TextareaProps) {
  const size=useControlSize(controlSize);
  const input=React.useRef<HTMLTextAreaElement>(null),binding=React.useRef<ReturnType<typeof bindTextareaAutoResize>|null>(null);
  React.useImperativeHandle(ref,()=>input.current!);
  const enabled=autoResize!==undefined;
  React.useLayoutEffect(()=>{if(enabled)binding.current=bindTextareaAutoResize(input.current!,autoResize!);return()=>{binding.current?.destroy();binding.current=null;};},[enabled]);
  React.useLayoutEffect(()=>{if(autoResize)binding.current?.update(autoResize);});
  return <textarea ref={input} {...props} {...useField(props)} data-control-size={size} data-xui-component="textarea" data-xui-part="control" className={cx('xui-textarea',className,controlProps?.className)} style={{...style,...controlProps?.style}} />;
}
export function NativeSelect({className,controlSize,controlProps,style,...props}: React.ComponentProps<'select'>&{controlSize?:ControlSize;controlProps?:ControlPartProps}) { const size=useControlSize(controlSize);return <select {...props} {...useField(props)} data-xui-component="select" data-xui-part="control" data-control-size={size} className={cx('xui-select',className,controlProps?.className)} style={{...style,...controlProps?.style}} />; }
/** Themed popup selection with the same form values/events as NativeSelect. */
export function SimpleSelect(props:React.ComponentProps<'select'>&{controlSize?:ControlSize;/** Display only when no option is selected; does not add a form value. */placeholder?:string;controlProps?:ControlPartProps}){
 return <SimpleSelectControl {...props} {...useField(props)}/>;
}
export type ChoiceProps = Omit<React.ComponentProps<'input'>,'type' | 'children'> & { label: React.ReactNode;controlSize?:ControlSize };
function Choice({label,className,kind,controlSize,readOnly,onClickCapture,onKeyDownCapture,onChange,...props}: ChoiceProps & {kind:'checkbox'|'radio'|'switch'}) {
  const fieldProps = useField(props),size=useControlSize(controlSize);
  return <label className="xui-choice-label" data-control-size={size}><input {...props} {...fieldProps} readOnly={readOnly} aria-readonly={readOnly||undefined} data-control-size={size}
    onClickCapture={event=>{onClickCapture?.(event);if(readOnly)event.preventDefault();}} onKeyDownCapture={event=>{onKeyDownCapture?.(event);if(readOnly&&(event.key===' '||kind==='radio'&&event.key.startsWith('Arrow')))event.preventDefault();}} onChange={event=>{if(!readOnly)onChange?.(event);}}
    type={kind === 'radio' ? 'radio' : 'checkbox'} role={kind === 'switch' ? 'switch' : undefined} className={cx('xui-choice',className)} />{label}</label>;
}
export function Checkbox(props: ChoiceProps) { return <Choice {...props} kind="checkbox" />; }
export function Radio(props: ChoiceProps) { return <Choice {...props} kind="radio" />; }
export function Switch(props: ChoiceProps) { return <Choice {...props} kind="switch" />; }

export type FieldsetProps=React.ComponentProps<'fieldset'> & {legend:React.ReactNode;help?:React.ReactNode;error?:React.ReactNode;/** Stack form groups without changing the default inline choice layout. */layout?:'inline'|'stack'};
/** Groups several choices; unlike Field, never assigns one id to several inputs. */
export function Fieldset({legend,help,error,layout='inline',className,children,'aria-describedby':described,...props}:FieldsetProps){
  const id=React.useId();
  return <FieldContext.Provider value={null}><fieldset {...props} data-layout={layout} className={cx('xui-fieldset',className)} aria-describedby={[described,help?`${id}-help`:undefined,error?`${id}-error`:undefined].filter(Boolean).join(' ')||undefined} aria-invalid={props['aria-invalid']??(!!error||undefined)}>
    <legend className="xui-label">{legend}</legend>{children}{help&&<p className="xui-help" id={`${id}-help`}>{help}</p>}{error&&<p className="xui-error" id={`${id}-error`}>{error}</p>}
  </fieldset></FieldContext.Provider>;
}

/** One native control with optional phrasing-content addons. */
export interface InputGroupRootProps extends React.ComponentProps<'div'> {
 /** Defaults to inline; stacked places addons above or below the control in DOM order. */
 layout?:'inline'|'stacked';controlSize?:ControlSize;
}
/** One Field control; addons never receive its id or input semantics. */
export const InputGroup={
 Root:function InputGroupRoot({className,layout='inline',controlSize,children,...props}:InputGroupRootProps){const size=useControlSize(controlSize),field=React.useContext(FieldContext);return <ControlSizeProvider size={size}><div {...props} data-control-size={size} data-xui-component="inputGroup" data-xui-part="root" className={cx('xui-input-group',className)} data-layout={layout} data-invalid={field?.invalid||undefined}>{children}</div></ControlSizeProvider>;},
 Addon:function InputGroupAddon({className,...props}:React.ComponentProps<'span'>){return <span {...props} data-xui-component="inputGroup" data-xui-part="addon" className={cx('xui-input-addon',className)}/>;},
 Input,
 Textarea,
 Button:function InputGroupButton({className,type='button',shape,'data-icon':icon,...props}:React.ComponentProps<'button'>&{shape?:IconShape;'data-icon'?:boolean|'true'|'false'}){return <button {...props} data-xui-component="inputGroup" data-xui-part="action" data-icon={icon} {...(shape?{'data-icon-shape':shape}:{})} type={type} className={cx('xui-input-action',icon===true||icon==='true'?'xui-icon-paint':undefined,className)}/>;},
};
