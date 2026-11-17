import * as React from 'react';
import {CommandPicker} from './command.js';
import {useComponentPresentation,type ComponentPresentationProps} from './component-presentation.js';
export interface EmojiOption {id:string;emoji:string;label:string;category?:string;keywords?:string;disabled?:boolean}
export interface EmojiPickerProps extends ComponentPresentationProps<'div'> {label:string;options?:readonly EmojiOption[];onPick:(option:EmojiOption)=>void;disabled?:boolean;readOnly?:boolean;placeholder?:string;emptyLabel?:string}
/** 默认提供常用候选；完整 Unicode、企业自定义表情及本地化数据由宿主注入。 */
export const defaultEmojiOptions:readonly EmojiOption[]=Object.freeze([
 {id:'smile',emoji:'😀',label:'微笑',category:'表情',keywords:'smile happy 开心'},
 {id:'laugh',emoji:'😂',label:'大笑',category:'表情',keywords:'laugh joy'},
 {id:'think',emoji:'🤔',label:'思考',category:'表情',keywords:'think'},
 {id:'sad',emoji:'😢',label:'难过',category:'表情',keywords:'sad'},
 {id:'thumbs-up',emoji:'👍',label:'赞',category:'回应',keywords:'like yes'},
 {id:'heart',emoji:'❤️',label:'喜欢',category:'回应',keywords:'heart love'},
 {id:'celebrate',emoji:'🎉',label:'庆祝',category:'回应',keywords:'party celebrate'},
 {id:'check',emoji:'✅',label:'完成',category:'回应',keywords:'done check'},
 {id:'eyes',emoji:'👀',label:'关注',category:'回应',keywords:'watch eyes'},
 {id:'rocket',emoji:'🚀',label:'启动',category:'事物',keywords:'rocket launch'},
 {id:'fire',emoji:'🔥',label:'火热',category:'事物',keywords:'fire hot'},
 {id:'warning',emoji:'⚠️',label:'注意',category:'事物',keywords:'warning'},
]);
/** 复用 CommandPicker 的查询、分组、键盘和 IME，不新增选择状态。 */
export function EmojiPicker({label,options=defaultEmojiOptions,onPick,disabled,readOnly,placeholder='搜索表情',emptyLabel='没有匹配的表情',controlSize,rootProps}:EmojiPickerProps){
 const presentation=useComponentPresentation('emojiPicker',controlSize),byId=new Map(options.map(item=>[item.id,item]));
 return presentation.wrap(<div {...presentation.root(rootProps,'xui-emoji-picker')} data-disabled={disabled||undefined} data-readonly={readOnly||undefined}><CommandPicker label={label} mode="action" disabled={disabled} readOnly={readOnly} placeholder={placeholder} emptyLabel={emptyLabel} items={options.map(item=>({...item,group:item.category,keywords:`${item.emoji} ${item.keywords??''}`}))} onAction={id=>{const item=byId.get(id);if(item&&!item.disabled&&!disabled&&!readOnly)onPick(item);}} renderGroup={group=><span {...presentation.part('group')}>{group}</span>} renderItem={item=><span {...presentation.part('option')} className="xui-emoji-option"><span aria-hidden="true">{byId.get(item.id)?.emoji}</span><span>{item.label}</span></span>}/></div>);
}
