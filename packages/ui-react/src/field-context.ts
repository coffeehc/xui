import * as React from 'react';

type FieldInfo = {
    id: string;
    describedBy?: string;
    invalid: boolean;
    required: boolean;
    register?: (id: string, present: boolean) => void;
};
export const FieldContext = React.createContext<FieldInfo | null>(null);

export function useField(props: {id?: string; 'aria-describedby'?: string; 'aria-invalid'?: React.AriaAttributes['aria-invalid']; required?: boolean}) {
  const field = React.useContext(FieldContext);
  return {id: field?.id ?? props.id, required: props.required ?? field?.required, 'aria-invalid': props['aria-invalid'] ?? (field?.invalid || undefined), 'aria-describedby': [field?.describedBy,props['aria-describedby']].filter(Boolean).join(' ') || undefined};
}
