import type {IconShape} from './icon-shape.js';
import * as React from 'react';
import {Avatar as Base} from '@base-ui/react/avatar';
import {branded,cx} from './shared.js';
import {Button} from './button.js';
import {Popover,type PopoverContentProps} from './popover.js';
import {compoundPart,ControlSizeProvider,useControlSize,type ControlSize} from './foundation.js';
/** size 为既有显式头像尺寸；省略时依次采用 controlSize 和最近的尺寸作用域。 */
export type AvatarRootProps=Omit<React.ComponentProps<typeof Base.Root>,'color'>&{
 size?:ControlSize;controlSize?:ControlSize;shape?:IconShape;color?:React.CSSProperties['color'];
};
export const Avatar={...Base,
 Root:function Root({className,size:explicitSize,controlSize,shape,color,style,...props}:AvatarRootProps){const size=useControlSize(explicitSize??controlSize);return <ControlSizeProvider size={size}><Base.Root {...props} {...compoundPart('avatar','root')} data-control-size={size} {...(shape?{'data-icon-shape':shape}:{})} data-size={size} className={branded('xui-avatar',className)} style={color===undefined?style:typeof style==='function'?state=>({...style(state),color}):{...style,color}}/></ControlSizeProvider>;},
 Image:function Image({className,...props}:React.ComponentProps<typeof Base.Image>){const size=useControlSize();return <Base.Image {...props} {...compoundPart('avatar','image')} data-control-size={size} className={branded('xui-avatar-image',className)}/>;},
 Fallback:function Fallback({className,...props}:React.ComponentProps<typeof Base.Fallback>){const size=useControlSize();return <Base.Fallback {...props} {...compoundPart('avatar','fallback')} data-control-size={size} className={branded('xui-avatar-fallback',className)}/>;},
};
export interface AvatarGroupMember {id:string;name:string;src?:string;fallback?:string}
/** 头像只展示成员身份，溢出内容回调不替换稳定 ID、可访问名称或展开入口。 */
export interface AvatarGroupProps extends Omit<React.ComponentProps<'div'>,'children'> {
 members:readonly AvatarGroupMember[];label:string;maxVisible?:number;size?:ControlSize;controlSize?:ControlSize;
 overflowLabel?:(count:number)=>string;renderFallback?:(member:AvatarGroupMember)=>React.ReactNode;
 /** 自定义溢出列表中的非交互成员内容。 */
 renderMember?:(member:AvatarGroupMember)=>React.ReactNode;
 contentProps?:Omit<PopoverContentProps,'children'>;
}
export function AvatarGroup({members,label,maxVisible=4,size:explicitSize,controlSize,overflowLabel,renderFallback,renderMember,contentProps,className,...props}:AvatarGroupProps){
 if(!Number.isInteger(maxVisible)||maxVisible<1)throw new RangeError('AvatarGroup maxVisible must be a positive integer');
 if(new Set(members.map(member=>member.id)).size!==members.length||members.some(member=>!member.id.trim()||!member.name.trim()))throw new TypeError('AvatarGroup requires distinct IDs and nonempty names');
 const rest=members.slice(maxVisible),more=overflowLabel?.(rest.length)??label+' (+'+rest.length+')',size=useControlSize(explicitSize??controlSize),part=(part:'root'|'member'|'overflowTrigger'|'popup'|'list'|'memberName')=>({...compoundPart('avatarGroup',part),'data-control-size':size});
 return <ControlSizeProvider size={size}><div {...props} {...part('root')} className={cx('xui-avatar-group',className)} role="group" aria-label={label}>
  {members.slice(0,maxVisible).map(member=><Avatar.Root {...part('member')} key={member.id} role="img" aria-label={member.name} title={member.name}>
   {member.src&&<Avatar.Image src={member.src} alt=""/>}<Avatar.Fallback aria-hidden="true">{renderFallback?renderFallback(member):member.fallback??Array.from(member.name.trim())[0]}</Avatar.Fallback>
  </Avatar.Root>)}
  {rest.length>0&&<Popover.Root><Popover.Trigger {...part('overflowTrigger')} render={<Button variant="outline"/>} aria-label={more}>+{rest.length}</Popover.Trigger><Popover.Content aria-label={more} {...contentProps} {...part('popup')}><ul {...part('list')} className="xui-avatar-members">{rest.map(member=><li {...part('memberName')} key={member.id}>{renderMember?renderMember(member):member.name}</li>)}</ul></Popover.Content></Popover.Root>}
 </div></ControlSizeProvider>;
}
