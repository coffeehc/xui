import type * as React from 'react';
import {useLayoutEffect} from 'react';

/** 多个代理同时校验时只由首个无效控件回焦，包含通过 form 属性关联的控件。 */
export function isFirstInvalid(control:HTMLInputElement):boolean {
  if(!control.form)return true;
  return Array.from(control.form.elements).find(element=>{
    const candidate=element as HTMLInputElement;
    return candidate.willValidate&&!candidate.validity.valid;
  })===control;
}

/** 原生 reset 保留宿主当前受控值，并使同步读取 FormData 与显示值一致。 */
export function useControlledFormDefaults(root:React.RefObject<HTMLElement|null>) {
  useLayoutEffect(()=>{
    const node=root.current;if(!node)return;
    const sync=()=>node.querySelectorAll<HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement>('input,select,textarea').forEach(control=>{
      if(control.tagName==='SELECT') {
        for(const option of Array.from((control as HTMLSelectElement).options))option.defaultSelected=option.selected;
      } else {
        const input=control as HTMLInputElement;
        if(input.type==='checkbox'||input.type==='radio')input.defaultChecked=input.checked;
        else input.defaultValue=input.value;
      }
    });
    sync();
    const reset=(event:Event)=>{if(event.target===node.closest('form'))sync();};
    node.ownerDocument.addEventListener('reset',reset,true);
    return()=>node.ownerDocument.removeEventListener('reset',reset,true);
  });
}
