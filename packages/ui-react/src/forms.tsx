import {FieldContext, useField, markFieldControl, isFieldControl} from './field-context.js';
import type {IconShape} from './icon-shape.js';
import * as React from 'react';
import {bindTextareaAutoResize,type TextareaAutoResizeOptions} from './textarea.js';
import {SimpleSelectControl,type SimpleSelectControlProps} from './simple-select.js';
export type {TextareaAutoResizeOptions} from './textarea.js';
import { cx, branded, hasContent } from './shared.js';
import {compoundPart,ControlSizeProvider,useControlSize,spaceValue,type Space,type ControlSize} from './foundation.js';
export type {ControlSize} from './foundation.js';
/** Presentation-only props target a public painted part. */
export type ControlPartProps = Pick<React.ComponentProps<'div'>, 'className' | 'style'>;
export interface FieldLayoutOptions {
  orientation?:'vertical'|'horizontal';
  labelWidth?:React.CSSProperties['width'];
  labelAlign?:'start'|'end';
}
const FormLayoutContext = React.createContext<FieldLayoutOptions>({orientation:'vertical'});
/** Field placement follows its own container width. */
export function FormLayout({ orientation, labelWidth, labelAlign, gap = 'section', className, style, children, ...props }: React.ComponentProps<'div'> & FieldLayoutOptions & {gap?:Space}) {
    const parent=React.useContext(FormLayoutContext);
    const layout={orientation:orientation??parent.orientation,labelWidth:labelWidth??parent.labelWidth,labelAlign:labelAlign??parent.labelAlign};
    return <FormLayoutContext.Provider value={layout}><div {...props} className={cx('xui-form-layout', className)} style={{ '--field-label-width': typeof labelWidth === 'number' ? labelWidth + 'px' : labelWidth, gap: spaceValue(gap), ...style } as React.CSSProperties}>{children}</div></FormLayoutContext.Provider>;
}
/** One Field owns one primary control's identity and supplied validation facts. */
export type FieldRootProps = React.ComponentProps<'div'> & FieldLayoutOptions & {
    controlId?: string;
    required?: boolean;
    invalid?: boolean;
};
function FieldRoot({ controlId, required = false, invalid = false, orientation, labelWidth, labelAlign, style, children, className, ...props }: FieldRootProps) {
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
    const size = useControlSize();
    const field = { id, required, invalid, describedBy: [...new Set([...initial, ...ids])].join(' ') || undefined, register };
    return <FieldContext.Provider value={field}><div {...props} data-control-size={size} data-xui-component="field" data-xui-part="root" data-invalid={invalid || undefined} data-orientation={orientation ?? layout.orientation} data-label-align={labelAlign??layout.labelAlign} style={{'--field-label-width':typeof labelWidth==='number'?labelWidth+'px':labelWidth,...style} as React.CSSProperties} className={cx('xui-field', className)}>{children}</div></FieldContext.Provider>;
}
function FieldLabel({ className, children, ...props }: React.ComponentProps<'label'>) {
    const field = React.useContext(FieldContext), size = useControlSize();
    return <label {...props} htmlFor={field?.id ?? props.htmlFor} data-xui-component="field" data-xui-part="label" data-control-size={size} data-invalid={field?.invalid || undefined} className={cx('xui-label', className)}>{children}{field?.required && <span aria-hidden="true"> *</span>}</label>;
}
function FieldControl({ className, ...props }: React.ComponentProps<'div'>) {
    const field = React.useContext(FieldContext), size = useControlSize();
    return <div {...props} data-xui-component="field" data-xui-part="control" data-control-size={size} data-invalid={field?.invalid || undefined} className={cx('xui-field-control', className)}/>;
}
/** Status color does not replace the host's invalid fact. Empty messages have no description ID. */
export type FieldStatusProps = React.ComponentProps<'p'> & {
    tone?: 'neutral' | 'error' | 'warning' | 'success';
};
function FieldDescription({ tone = 'neutral', status = false, className, id: provided, children, ...props }: FieldStatusProps & {
    status?: boolean;
}) {
    const field = React.useContext(FieldContext), generated = React.useId(), id = provided ?? (field ? field.id + (status ? '-status' : '-help') : generated), present = children !== null && children !== undefined && children !== false && children !== '';
    React.useLayoutEffect(() => { field?.register?.(id, present); return () => field?.register?.(id, false); }, [field?.register, id, present]);
    const size = useControlSize();
    return present ? <p {...props} id={id} data-xui-component="field" data-control-size={size} data-invalid={field?.invalid || undefined} data-xui-part={status ? 'status' : 'help'} data-tone={tone} className={cx(status && tone === 'error' ? 'xui-error' : 'xui-help', className)}>{children}</p> : null;
}
function FieldHelp(props: React.ComponentProps<'p'>) { return <FieldDescription {...props}/>; }
function FieldStatus(props: FieldStatusProps) { return <FieldDescription {...props} status/>; }
export type FieldProps = Omit<React.ComponentProps<'div'>, 'children'> & FieldLayoutOptions & {
    labelActions?:React.ReactNode;
    label: React.ReactNode;
    children: React.ReactNode;
    help?: React.ReactNode;
    error?: React.ReactNode;
    required?: boolean;
    controlId?: string;
};
/** Convenience Field retains its existing DOM, IDs and server-rendered descriptions. */
function FieldFrame({ label, labelActions, children, help, error, required = false, controlId, orientation, labelWidth, labelAlign, style, className, ...props }: FieldProps) {
    const autoId = React.useId(), layout = React.useContext(FormLayoutContext);
    const childId = (nodes: React.ReactNode): string | undefined => { for (const child of React.Children.toArray(nodes)) {
        if (!React.isValidElement<{
            id?: string;
            children?: React.ReactNode;
        }>(child))
            continue;
        if (isFieldControl(child.type) && child.props.id)
            return child.props.id;
        if (child.type !== Fieldset) {
            const nested = childId(child.props.children);
            if (nested)
                return nested;
        }
    } };
    const size = useControlSize();
    const id = controlId ?? childId(children) ?? autoId;
    const describedBy = [hasContent(help) ? `${id}-help` : '', hasContent(error) ? `${id}-error` : ''].filter(Boolean).join(' ') || undefined;
    return <FieldContext.Provider value={{ id, describedBy, invalid: hasContent(error), required }}><div {...props} data-control-size={size} data-xui-component="field" data-xui-part="root" data-invalid={hasContent(error) || undefined} data-orientation={orientation??layout.orientation} data-label-align={labelAlign??layout.labelAlign} style={{'--field-label-width':typeof labelWidth==='number'?labelWidth+'px':labelWidth,...style} as React.CSSProperties} className={cx('xui-field', className)}>
    {hasContent(labelActions)?<FieldHeader><FieldLabel>{label}</FieldLabel><FieldActions>{labelActions}</FieldActions></FieldHeader>:<FieldLabel>{label}</FieldLabel>}{children}
    {hasContent(help) && <FieldHelp id={`${id}-help`}>{help}</FieldHelp>}{hasContent(error) && <FieldStatus tone="error" id={`${id}-error`}>{error}</FieldStatus>}
  </div></FieldContext.Provider>;
}
function FieldRegion({part,className,...props}:React.ComponentProps<'div'>&{part:'header'|'actions'}){
  const field=React.useContext(FieldContext),size=useControlSize();
  return <div {...props} data-xui-component="field" data-xui-part={part} data-control-size={size} data-invalid={field?.invalid||undefined} className={cx('xui-field-'+part,className)}/>;
}
function FieldHeader(props:React.ComponentProps<'div'>){return <FieldRegion {...props} part="header"/>;}
function FieldActions(props:React.ComponentProps<'div'>){return <FieldRegion {...props} part="actions"/>;}
export const Field = /* @__PURE__ */ Object.assign(FieldFrame, { Root: FieldRoot, Header:FieldHeader, Actions:FieldActions, Label: FieldLabel, Control: FieldControl, Help: FieldHelp, Status: FieldStatus });
export type InputProps=React.ComponentProps<'input'>&{controlSize?:ControlSize;controlProps?:ControlPartProps};
export const Input = /* @__PURE__ */ markFieldControl(function Input({className,controlSize,controlProps,style,...props}:InputProps) { const size=useControlSize(controlSize);return <input {...props} {...useField(props)} data-control-size={size} data-xui-component="input" data-xui-part="control" className={cx('xui-input',className,controlProps?.className)} style={{...style,...controlProps?.style}} />; });
export type TextareaProps=React.ComponentProps<'textarea'>&{
  /** Opt in with a row cap. Default scrolling and native resize remain unchanged when omitted. */
  autoResize?:TextareaAutoResizeOptions;controlSize?:ControlSize;controlProps?:ControlPartProps;
};
export const Textarea = /* @__PURE__ */ markFieldControl(function Textarea({className,autoResize,ref,controlSize,controlProps,style,...props}:TextareaProps) {
  const size=useControlSize(controlSize);
  const input=React.useRef<HTMLTextAreaElement>(null),binding=React.useRef<ReturnType<typeof bindTextareaAutoResize>|null>(null);
  React.useImperativeHandle(ref,()=>input.current!);
  const enabled=autoResize!==undefined;
  React.useLayoutEffect(()=>{if(enabled)binding.current=bindTextareaAutoResize(input.current!,autoResize!);return()=>{binding.current?.destroy();binding.current=null;};},[enabled]);
  React.useLayoutEffect(()=>{if(autoResize)binding.current?.update(autoResize);});
  return <textarea ref={input} {...props} {...useField(props)} data-control-size={size} data-xui-component="textarea" data-xui-part="control" className={cx('xui-textarea',className,controlProps?.className)} style={{...style,...controlProps?.style}} />;
});
export const NativeSelect = /* @__PURE__ */ markFieldControl(function NativeSelect({className,controlSize,controlProps,style,...props}: React.ComponentProps<'select'>&{controlSize?:ControlSize;controlProps?:ControlPartProps}) { const size=useControlSize(controlSize);return <select {...props} {...useField(props)} data-xui-component="select" data-xui-part="control" data-control-size={size} className={cx('xui-select',className,controlProps?.className)} style={{...style,...controlProps?.style}} />; });
/** Themed popup selection with the same form values/events as NativeSelect. */
export type {SimpleSelectOption} from './simple-select.js';
export type SimpleSelectProps=Omit<SimpleSelectControlProps,'controller'>;
export const SimpleSelect = /* @__PURE__ */ markFieldControl(function SimpleSelect(props:SimpleSelectProps){
 return <SimpleSelectControl {...props} {...useField(props)}/>;
});
/** 原生属性与 ref 属于 input；rootProps 只配置外层 label 的呈现，说明不并入名称。 */
export type ChoiceProps = Omit<React.ComponentProps<'input'>,'type' | 'children'> & { label: React.ReactNode;description?:React.ReactNode;rootProps?:ControlPartProps;controlSize?:ControlSize };
function Choice({label,description,rootProps,className,labelClassName,kind,component=kind,controlSize,readOnly,onClickCapture,onKeyDownCapture,onChange,...props}: ChoiceProps & {kind:'checkbox'|'radio'|'switch';component?:'checkbox'|'radio'|'switch'|'selectableCard';labelClassName?:string}) {
  const fieldProps = useField(props),size=useControlSize(controlSize);
  const generated=React.useId(),labelId=generated+'-label',descriptionId=generated+'-description',described=hasContent(description),labeled=hasContent(label);
  const part=(name:'root'|'control'|'body'|'label'|'description')=>({...compoundPart(component,name),'data-control-size':size});
  return <label {...part('root')} className={cx('xui-choice-label',labelClassName,rootProps?.className)} style={rootProps?.style}><input {...props} {...fieldProps} {...part('control')} readOnly={readOnly} aria-readonly={readOnly||undefined}
    aria-labelledby={props['aria-labelledby']??(props['aria-label']||!labeled?undefined:labelId)} aria-describedby={[fieldProps['aria-describedby'],described&&descriptionId].filter(Boolean).join(' ')||undefined}
    onClickCapture={event=>{onClickCapture?.(event);if(readOnly)event.preventDefault();}} onKeyDownCapture={event=>{onKeyDownCapture?.(event);if(readOnly&&(event.key===' '||kind==='radio'&&event.key.startsWith('Arrow')))event.preventDefault();}} onChange={event=>{if(!readOnly)onChange?.(event);}}
    type={kind === 'radio' ? 'radio' : 'checkbox'} role={kind === 'switch' ? 'switch' : undefined} className={cx('xui-choice',className)} />{(labeled||described)&&<span {...part('body')} className={cx('xui-choice-body',component==='selectableCard'?'xui-selectable-card-body':undefined)}>{labeled&&<span {...part('label')} id={labelId}>{label}</span>}{described&&<span {...part('description')} id={descriptionId} className="xui-help">{description}</span>}</span>}</label>;
}
export const Checkbox = /* @__PURE__ */ markFieldControl(function Checkbox(props: ChoiceProps) { return <Choice {...props} kind="checkbox" />; });
export const Radio = /* @__PURE__ */ markFieldControl(function Radio(props: ChoiceProps) { return <Choice {...props} kind="radio" />; });
export const Switch = /* @__PURE__ */ markFieldControl(function Switch(props: ChoiceProps) { return <Choice {...props} kind="switch" />; });

/** 整张卡片均可激活原生选项，相关选项用 Fieldset 分组。 */
export type SelectableCardProps = ChoiceProps & {type:'radio'|'checkbox'; description?:React.ReactNode};
export const SelectableCard = /* @__PURE__ */ markFieldControl(function SelectableCard({type,...props}: SelectableCardProps) {
  return <Choice {...props} kind={type} component="selectableCard" labelClassName="xui-selectable-card"/>;
});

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
 Addon:function InputGroupAddon({className,...props}:React.ComponentProps<'span'>){const size=useControlSize();return <span {...props} data-control-size={size} data-xui-component="inputGroup" data-xui-part="addon" className={cx('xui-input-addon',className)}/>;},
 Input,
 Textarea,
 Button:function InputGroupButton({className,type='button',shape,'data-icon':icon,...props}:React.ComponentProps<'button'>&{shape?:IconShape;'data-icon'?:boolean|'true'|'false'}){const size=useControlSize();return <button {...props} data-control-size={size} data-xui-component="inputGroup" data-xui-part="action" data-icon={icon} {...(shape?{'data-icon-shape':shape}:{})} type={type} className={cx('xui-input-action',icon===true||icon==='true'?'xui-icon-paint':undefined,className)}/>;},
};
