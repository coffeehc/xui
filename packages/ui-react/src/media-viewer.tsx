import {useComponentPresentation,type ComponentPresentationProps} from './component-presentation.js';
import * as React from 'react';
import {Button} from './button.js';
import {Dialog} from './dialog.js';
import {Image} from './display.js';
import {cx} from './shared.js';

export function AspectRatio({controlSize,rootProps,ratio=1,style,className,...props}: React.ComponentProps<'div'> & {ratio?:number} & ComponentPresentationProps<'div'>) {
  const presentation=useComponentPresentation('aspectRatio',controlSize);
  if (!Number.isFinite(ratio) || ratio <= 0) throw new RangeError('AspectRatio requires a positive ratio');
  return presentation.wrap(<div {...props} {...presentation.root(rootProps,cx('xui-aspect-ratio',className))} style={{...rootProps?.style,...style,aspectRatio:ratio}}/>);
}
export function Overlay({controlSize,rootProps,placement='bottom',point,className,style,...props}: React.ComponentProps<'div'> & {
  placement?:'top'|'bottom'|'center'|'fill'; point?:{x:number;y:number};
} & ComponentPresentationProps<'div'>) {
  const presentation=useComponentPresentation('overlay',controlSize);
  if (point && [point.x,point.y].some(n => !Number.isFinite(n) || n < 0 || n > 100)) throw new RangeError('Overlay coordinates must be percentages');
  return presentation.wrap(<div {...props} {...presentation.root(rootProps,cx('xui-media-overlay',className))} data-placement={point ? 'point' : placement}
    style={{...rootProps?.style,...style,...(point ? {left:point.x+'%',top:point.y+'%'} : {})}}/>);
}

export interface ThumbnailProps extends ComponentPresentationProps<'div'> {
  src:string; alt:string; onOpen?:React.MouseEventHandler<HTMLButtonElement>; onRemove?:()=>void; openLabel?:string; removeLabel?:string;disabled?:boolean;readOnly?:boolean;
}
export function Thumbnail({controlSize,rootProps,src,alt,onOpen,onRemove,openLabel,removeLabel,disabled,readOnly}: ThumbnailProps) {
  const presentation=useComponentPresentation('thumbnail',controlSize);
  const image = <Image {...presentation.part('image')} src={src} alt={alt} aspectRatio={1} fit="cover"/>;
  return presentation.wrap(<div {...presentation.root(rootProps,"xui-thumbnail")} data-disabled={disabled||undefined} data-readonly={readOnly||undefined}>
    {onOpen ? <button {...presentation.part('open')} type="button" className="xui-thumbnail-open" disabled={disabled} aria-label={openLabel ?? '查看 '+alt} onClick={onOpen}>{image}</button> : image}
    {onRemove && <Button {...presentation.part('remove')} disabled={disabled||readOnly} variant="secondary" size="sm" aria-label={removeLabel ?? '移除 '+alt} onClick={()=>{if(!disabled&&!readOnly)onRemove?.();}}>×</Button>}
  </div>);
}

export interface LightboxItem {id:string;src:string;alt:string}
export interface LightboxContentProps extends Pick<React.ComponentProps<typeof Dialog.Content>,'initialFocus'|'finalFocus'>, ComponentPresentationProps<'div'> {
  title:string; items: readonly LightboxItem[]; value:string; onValueChange:(id:string)=>void;
  previousLabel?:string; nextLabel?:string; closeLabel?:string; unavailableLabel?:string;disabled?:boolean;renderSummary?:(position:number,total:number)=>React.ReactNode;
}
function LightboxContent({controlSize,rootProps,title,items,value,onValueChange,previousLabel='上一张',nextLabel='下一张',closeLabel='关闭',unavailableLabel='图片已不可用',initialFocus,finalFocus,disabled,renderSummary}:LightboxContentProps) {
  const presentation=useComponentPresentation('lightbox',controlSize);
  if (new Set(items.map(item => item.id)).size !== items.length) throw new TypeError('Lightbox requires distinct item IDs');
  const index = items.findIndex(item => item.id === value);
  const item = items[index];
  function move(offset:number) { const next = items[index+offset]; if (!disabled&&next) onValueChange(next.id); }
  return presentation.wrap(<Dialog.Content initialFocus={initialFocus} finalFocus={finalFocus} {...presentation.root(rootProps,"xui-lightbox")} onKeyDown={event => {
    if (disabled || !item || event.defaultPrevented || event.nativeEvent.isComposing || (event.target as HTMLElement).closest('input,textarea,select,[contenteditable]') || event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
      move((event.key === 'ArrowRight') !== rtl ? 1 : -1);
    }
  }}>
    <Dialog.Header {...presentation.part('header')} closeButtonProps={{'aria-label':closeLabel}}><Dialog.Title {...presentation.part('title')}>{title}</Dialog.Title></Dialog.Header>
    <Dialog.Body {...presentation.part('body')}>{item ? <Image {...presentation.part('image')} src={item.src} alt={item.alt} aspectRatio={4/3}/> : unavailableLabel}</Dialog.Body>
    <Dialog.Footer {...presentation.part('footer')}><Button {...presentation.part('previous')} variant="outline" disabled={disabled||index<=0} onClick={() => move(-1)}>{previousLabel}</Button>
      <span {...presentation.part('summary')} aria-live="polite">{item ? (renderSummary?renderSummary(index+1,items.length):(index+1)+' / '+items.length) : unavailableLabel}</span>
      <Button {...presentation.part('next')} variant="outline" disabled={disabled||!item || index === items.length-1} onClick={() => move(1)}>{nextLabel}</Button>
    </Dialog.Footer>
  </Dialog.Content>);
}
export const Lightbox = {Root:Dialog.Root,Trigger:Dialog.Trigger,Content:LightboxContent,Close:Dialog.Close};
