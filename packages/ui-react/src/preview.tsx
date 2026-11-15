import * as React from 'react';
import {PreviewCard} from '@base-ui/react/preview-card';
import {Button} from './button.js';
import {Popover} from './popover.js';
import {usePortalTheme} from './foundation.js';
import {branded} from './shared.js';

export const HoverCard = {
  ...PreviewCard,
  Trigger<Payload>({tabIndex=0,...props}:React.ComponentProps<typeof PreviewCard.Trigger<Payload>>) {
    return <PreviewCard.Trigger<Payload> {...props} tabIndex={tabIndex}/>;
  },
  Content({className, positionerProps, ...props}: React.ComponentProps<typeof PreviewCard.Popup> & {
    positionerProps?: React.ComponentProps<typeof PreviewCard.Positioner>;
  }) {
    const theme = usePortalTheme();
    return <PreviewCard.Portal><PreviewCard.Positioner {...positionerProps}
      className={branded('xui-positioner',positionerProps?.className)}>
      <PreviewCard.Popup {...theme} {...props} style={{...theme.style,...props.style}}
        className={branded('xui-layer xui-floating xui-popover-popup',className)}/>
    </PreviewCard.Positioner></PreviewCard.Portal>;
  },
};
export function InfoTip({label,children}: {label:string;children:React.ReactNode}) {
  return <Popover.Root><Popover.Trigger openOnHover aria-label={label} render={<Button variant="text" size="sm"/>}>ⓘ</Popover.Trigger>
    <Popover.Content aria-label={label}>{children}</Popover.Content>
  </Popover.Root>;
}
