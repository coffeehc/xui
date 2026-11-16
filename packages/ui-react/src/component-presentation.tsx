import * as React from 'react';
import {compoundPart,ControlSizeProvider,useControlSize,type CompoundComponent,type Part,type ControlSize} from './foundation.js';
import {cx} from './shared.js';

/** 仅接收呈现属性，组件的语义、事件和受控状态继续由原接口负责。 */
export interface ComponentPresentationProps<E extends keyof React.JSX.IntrinsicElements='div'> {
  controlSize?:ControlSize;
  rootProps?:Pick<React.ComponentProps<E>,Extract<'id'|'className'|'style'|'title'|'dir'|'lang'|'aria-describedby'|'aria-details',keyof React.ComponentProps<E>>> & {
    [name:`data-${string}`]:string|number|boolean|undefined;
  };
}

/** 部件只投影样式与尺寸，不创建第二份业务值或交互状态。 */
export function useComponentPresentation<C extends CompoundComponent>(component:C,controlSize?:ControlSize) {
  const size=useControlSize(controlSize);
  const part=(name:Part<C>)=>({...compoundPart(component,name),'data-control-size':size});
  return {
    part,
    root:(props:ComponentPresentationProps['rootProps'],className?:string)=>({...props,...part('root' as Part<C>),className:cx(className,props?.className)}),
    wrap:(children:React.ReactNode)=><ControlSizeProvider size={size}>{children}</ControlSizeProvider>,
  };
}
