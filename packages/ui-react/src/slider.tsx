import * as React from 'react';
import { Slider as Base } from '@base-ui/react/slider';
import { branded } from './shared.js';

/** Root 管理单值或区间，每个 Thumb 对应一个可提交的表单输入。 */
export const Slider = {
  Root: Base.Root,
  Label: function Label({ className, ...props }: React.ComponentProps<typeof Base.Label>) {
    return <Base.Label {...props} className={branded('xui-label', className)} />;
  },
  Value: Base.Value,
  Control: function Control({ className, ...props }: React.ComponentProps<typeof Base.Control>) {
    return <Base.Control {...props} className={branded('xui-slider-control', className)} />;
  },
  Track: function Track({ className, ...props }: React.ComponentProps<typeof Base.Track>) {
    return <Base.Track {...props} className={branded('xui-slider-track', className)} />;
  },
  Indicator: function Indicator({ className, ...props }: React.ComponentProps<typeof Base.Indicator>) {
    return <Base.Indicator {...props} className={branded('xui-slider-indicator', className)} />;
  },
  Thumb: function Thumb({ className, ...props }: React.ComponentProps<typeof Base.Thumb>) {
    return <Base.Thumb {...props} className={branded('xui-slider-thumb', className)} />;
  },
};
