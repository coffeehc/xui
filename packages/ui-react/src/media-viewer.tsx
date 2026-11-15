import * as React from 'react';
import {Button} from './button.js';
import {Dialog} from './dialog.js';
import {Image} from './display.js';
import {cx} from './shared.js';

export function AspectRatio({ratio=1,style,className,...props}: React.ComponentProps<'div'> & {ratio?:number}) {
  if (!Number.isFinite(ratio) || ratio <= 0) throw new RangeError('AspectRatio requires a positive ratio');
  return <div {...props} className={cx('xui-aspect-ratio',className)} style={{...style,aspectRatio:ratio}}/>;
}
export function Overlay({placement='bottom',point,className,style,...props}: React.ComponentProps<'div'> & {
  placement?:'top'|'bottom'|'center'|'fill'; point?:{x:number;y:number};
}) {
  if (point && [point.x,point.y].some(n => !Number.isFinite(n) || n < 0 || n > 100)) throw new RangeError('Overlay coordinates must be percentages');
  return <div {...props} className={cx('xui-media-overlay',className)} data-placement={point ? 'point' : placement}
    style={{...style,...(point ? {left:point.x+'%',top:point.y+'%'} : {})}}/>;
}

export interface ThumbnailProps {
  src:string; alt:string; onOpen?:React.MouseEventHandler<HTMLButtonElement>; onRemove?:()=>void; openLabel?:string; removeLabel?:string;
}
export function Thumbnail({src,alt,onOpen,onRemove,openLabel,removeLabel}: ThumbnailProps) {
  const image = <Image src={src} alt={alt} aspectRatio={1} fit="cover"/>;
  return <div className="xui-thumbnail">
    {onOpen ? <button type="button" className="xui-thumbnail-open" aria-label={openLabel ?? '查看 '+alt} onClick={onOpen}>{image}</button> : image}
    {onRemove && <Button variant="secondary" size="sm" aria-label={removeLabel ?? '移除 '+alt} onClick={onRemove}>×</Button>}
  </div>;
}

export interface LightboxItem {id:string;src:string;alt:string}
export interface LightboxContentProps extends Pick<React.ComponentProps<typeof Dialog.Content>,'initialFocus'|'finalFocus'> {
  title:string; items: readonly LightboxItem[]; value:string; onValueChange:(id:string)=>void;
  previousLabel?:string; nextLabel?:string; closeLabel?:string; unavailableLabel?:string;
}
function LightboxContent({title,items,value,onValueChange,previousLabel='上一张',nextLabel='下一张',closeLabel='关闭',unavailableLabel='图片已不可用',initialFocus,finalFocus}:LightboxContentProps) {
  if (new Set(items.map(item => item.id)).size !== items.length) throw new TypeError('Lightbox requires distinct item IDs');
  const index = items.findIndex(item => item.id === value);
  const item = items[index];
  function move(offset:number) { const next = items[index+offset]; if (next) onValueChange(next.id); }
  return <Dialog.Content initialFocus={initialFocus} finalFocus={finalFocus} className="xui-lightbox" onKeyDown={event => {
    if (!item || event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
      move((event.key === 'ArrowRight') !== rtl ? 1 : -1);
    }
  }}>
    <Dialog.Header closeButtonProps={{'aria-label':closeLabel}}><Dialog.Title>{title}</Dialog.Title></Dialog.Header>
    <Dialog.Body>{item ? <Image src={item.src} alt={item.alt} aspectRatio={4/3}/> : unavailableLabel}</Dialog.Body>
    <Dialog.Footer><Button variant="outline" disabled={index<=0} onClick={() => move(-1)}>{previousLabel}</Button>
      <span aria-live="polite">{item ? (index+1)+' / '+items.length : unavailableLabel}</span>
      <Button variant="outline" disabled={!item || index === items.length-1} onClick={() => move(1)}>{nextLabel}</Button>
    </Dialog.Footer>
  </Dialog.Content>;
}
export const Lightbox = {Root:Dialog.Root,Trigger:Dialog.Trigger,Content:LightboxContent,Close:Dialog.Close};
