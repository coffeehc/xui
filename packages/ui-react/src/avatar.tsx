import type {IconShape} from './icon-shape.js';
import * as React from 'react';
import {Avatar as Base} from '@base-ui/react/avatar';
import {branded,cx} from './shared.js';
import { Button } from './button.js';
import { Popover } from './popover.js';
export type AvatarRootProps=Omit<React.ComponentProps<typeof Base.Root>,'color'>&{
 size?:'sm'|'default'|'lg';
 /** Circle by default; square explicitly selects the shared rounded-square frame. */
 shape?:IconShape;
 /** Foreground only; without it, fallback content inherits its enclosing role. */
 color?:React.CSSProperties['color'];
};
export const Avatar={...Base,
 Root:function Root({className,size='default',shape,color,style,...props}:AvatarRootProps){return <Base.Root {...props} {...(shape?{'data-icon-shape':shape}:{})} data-size={size} className={branded('xui-avatar',className)} style={color===undefined?style:typeof style==='function'?state=>({...style(state),color}):{...style,color}}/>;},
 Image:function Image({className,...props}:React.ComponentProps<typeof Base.Image>){return <Base.Image {...props} className={branded('xui-avatar-image',className)}/>;},
 Fallback:function Fallback({className,...props}:React.ComponentProps<typeof Base.Fallback>){return <Base.Fallback {...props} className={branded('xui-avatar-fallback',className)}/>;},
};

export interface AvatarGroupMember {
  id: string;
  name: string;
  src?: string;
  fallback?: string;
}
export interface AvatarGroupProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  members: readonly AvatarGroupMember[];
  label: string;
  maxVisible?: number;
  size?: AvatarRootProps['size'];
  overflowLabel?: (count: number) => string;
}

export function AvatarGroup({ members, label, maxVisible = 4, size, overflowLabel,
  className, ...props }: AvatarGroupProps) {
  if (!Number.isInteger(maxVisible) || maxVisible < 1) throw new RangeError('AvatarGroup maxVisible must be a positive integer');
  if (new Set(members.map(member => member.id)).size !== members.length ||
      members.some(member => !member.id.trim() || !member.name.trim())) throw new TypeError('AvatarGroup requires distinct IDs and nonempty names');
  const rest = members.slice(maxVisible);
  const more = overflowLabel?.(rest.length) ?? label + ' (+' + rest.length + ')';
  return <div {...props} className={cx('xui-avatar-group', className)} role="group" aria-label={label}>
    {members.slice(0, maxVisible).map(member =>
      <Avatar.Root key={member.id} size={size} role="img" aria-label={member.name} title={member.name}>
        {member.src && <Avatar.Image src={member.src} alt=""/>}
        <Avatar.Fallback aria-hidden="true">{member.fallback ?? Array.from(member.name.trim())[0]}</Avatar.Fallback>
      </Avatar.Root>)}
    {rest.length > 0 && <Popover.Root>
      <Popover.Trigger render={<Button variant="outline" size="sm"/>} aria-label={more}>+{rest.length}</Popover.Trigger>
      <Popover.Content aria-label={more}><ul className="xui-avatar-members">
        {rest.map(member => <li key={member.id}>{member.name}</li>)}
      </ul></Popover.Content>
    </Popover.Root>}
  </div>;
}
