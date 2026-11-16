import * as React from 'react';
import { Slider as Base } from '@base-ui/react/slider';
import { branded } from './shared.js';
import {compoundPart,ControlSizeProvider,useControlSize,type ControlSize} from './foundation.js';

/** 继承局部尺寸；值、碰撞、键盘、表单与 ref 仍由 Base UI 维护。 */
function Root<Value extends number|readonly number[]>({controlSize,...props}:Base.Root.Props<Value>&React.RefAttributes<HTMLDivElement>&{controlSize?:ControlSize}){
 const size=useControlSize(controlSize);return <ControlSizeProvider size={size}><Base.Root {...props} {...compoundPart('slider','root')} data-control-size={size}/></ControlSizeProvider>;
}

/** Root 管理单值或区间，每个 Thumb 对应一个可提交的表单输入。 */
export const Slider = {
  Root,
  Label: function Label({ className, ...props }: React.ComponentProps<typeof Base.Label>) {
    const size=useControlSize();
    return <Base.Label {...props} {...compoundPart('slider','label')} data-control-size={size} className={branded('xui-label', className)} />;
  },
  Value: function Value(props:React.ComponentProps<typeof Base.Value>){const size=useControlSize();return <Base.Value {...props} {...compoundPart('slider','value')} data-control-size={size}/>;},
  Control: function Control({ className, ...props }: React.ComponentProps<typeof Base.Control>) {
    const size=useControlSize();
    return <Base.Control {...props} {...compoundPart('slider','control')} data-control-size={size} className={branded('xui-slider-control', className)} />;
  },
  Track: function Track({ className, ...props }: React.ComponentProps<typeof Base.Track>) {
    const size=useControlSize();
    return <Base.Track {...props} {...compoundPart('slider','track')} data-control-size={size} className={branded('xui-slider-track', className)} />;
  },
  Indicator: function Indicator({ className, ...props }: React.ComponentProps<typeof Base.Indicator>) {
    const size=useControlSize();
    return <Base.Indicator {...props} {...compoundPart('slider','indicator')} data-control-size={size} className={branded('xui-slider-indicator', className)} />;
  },
  Thumb: function Thumb({ className, ...props }: React.ComponentProps<typeof Base.Thumb>) {
    const size=useControlSize();
    return <Base.Thumb {...props} {...compoundPart('slider','thumb')} data-control-size={size} className={branded('xui-slider-thumb', className)} />;
  },
};
