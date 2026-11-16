import * as React from 'react';

type FieldInfo = {
    id: string;
    describedBy?: string;
    invalid: boolean;
    required: boolean;
    register?: (id: string, present: boolean) => void;
};
export const FieldContext = React.createContext<FieldInfo | null>(null);

const fieldControl = Symbol('xui.fieldControl');

/** 标记新建的字段控件，Field 识别身份时无需导入其他控件及其依赖。 */
export function markFieldControl<T extends object>(component:T):T {
  return Object.defineProperty(component,fieldControl,{value:true});
}

export function isFieldControl(type:unknown):boolean {
  return type==='input'||type==='textarea'||type==='select'||
    !!type&&(typeof type==='function'||typeof type==='object')&&fieldControl in type;
}

export function useField(props: {id?: string; 'aria-describedby'?: string; 'aria-invalid'?: React.AriaAttributes['aria-invalid']; required?: boolean}) {
  const field = React.useContext(FieldContext);
  return {id: field?.id ?? props.id, required: props.required ?? field?.required, 'aria-invalid': props['aria-invalid'] ?? (field?.invalid || undefined), 'aria-describedby': [field?.describedBy,props['aria-describedby']].filter(Boolean).join(' ') || undefined};
}
