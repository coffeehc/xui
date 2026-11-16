import {useComponentPresentation,type ComponentPresentationProps} from './component-presentation.js';
import * as React from 'react';
import {AspectRatio} from './media-viewer.js';
import {Fieldset} from './forms.js';
import {Button} from './button.js';
import {Slider} from './slider.js';
import {hasContent} from './shared.js';
import {Disclosure} from './navigation.js';

/** value 为从左侧显示的 before 图片百分比，两个来源保留各自替代文字。 */
export interface ImageCompareProps extends ComponentPresentationProps<'figure'> {
  label:string;before:{src:string;alt:string};after:{src:string;alt:string};value:number;onValueChange:(value:number)=>void;disabled?:boolean;readOnly?:boolean;ratio?:number;
}
export function ImageCompare({controlSize,rootProps,label,before,after,value,onValueChange,disabled,readOnly,ratio=16/9}:ImageCompareProps) {
  const presentation=useComponentPresentation('imageCompare',controlSize);
  if(!Number.isFinite(value)||value<0||value>100)throw new RangeError('ImageCompare value must be 0..100');
  return presentation.wrap(<figure {...presentation.root(rootProps,"xui-image-compare")} data-disabled={disabled||undefined} data-readonly={readOnly||undefined}><AspectRatio {...presentation.part('viewport')} ratio={ratio}>
    <img {...presentation.part('after')} className="xui-compare-after" src={after.src} alt={after.alt}/>
    <img {...presentation.part('before')} className="xui-compare-before" src={before.src} alt={before.alt} style={{clipPath:`inset(0 ${100-value}% 0 0)`}}/>
  </AspectRatio><Slider.Root {...presentation.part('slider')} disabled={disabled||readOnly} value={value} min={0} max={100} onValueChange={next=>{if(!disabled&&!readOnly&&typeof next==='number')onValueChange(next);}}>
    <Slider.Label>{label}</Slider.Label><Slider.Control><Slider.Track><Slider.Indicator/><Slider.Thumb aria-label={label}/></Slider.Track></Slider.Control>
  </Slider.Root></figure>);
}

/** 裁剪框为原图中的归一化区域，x、y 与宽高均在 0 至 1 之间。 */
export interface CropRect {x:number;y:number;width:number;height:number}
/** 图片应可供 canvas 读取；导出失败保留裁剪值，修改 src 会隔离旧的异步导出。 */
export interface ImageCropperProps extends ComponentPresentationProps<'fieldset'> {
  label:string;src:string;alt:string;value:CropRect;onValueChange:(value:CropRect)=>void;
  onExport?:(blob:Blob)=>void;disabled?:boolean;readOnly?:boolean;labels?:{x?:string;y?:string;width?:string;height?:string;selection?:string;export?:string;exporting?:string;loadError?:string;exportError?:string};crossOrigin?:React.ImgHTMLAttributes<HTMLImageElement>['crossOrigin'];
}
export function ImageCropper({controlSize,rootProps,label,src,alt,value,onValueChange,onExport,disabled,readOnly,labels,crossOrigin='anonymous'}:ImageCropperProps) {
  const presentation=useComponentPresentation('imageCropper',controlSize);
  if(Object.values(value).some(number=>!Number.isFinite(number))||value.x<0||value.y<0||value.width<=0||value.height<=0||value.x+value.width>1.000001||value.y+value.height>1.000001)throw new RangeError('ImageCropper requires a normalized crop inside the image');
  const image=React.useRef<HTMLImageElement>(null),stage=React.useRef<HTMLDivElement>(null),version=React.useRef(0);
  const [loaded,setLoaded]=React.useState<{src:string;node:HTMLImageElement}|null>(null),[error,setError]=React.useState(''),[busy,setBusy]=React.useState(false);
  const ready=loaded?.src===src&&loaded.node===image.current&&loaded.node.complete&&loaded.node.naturalWidth>0;
  const drag=React.useRef<{pointer:number;x:number;y:number;crop:CropRect}|null>(null);
  React.useEffect(()=>{version.current++;setBusy(false);setError('');drag.current=null;return()=>{version.current++;};},[src,disabled,readOnly]);
  const move=(x:number,y:number,crop=value)=>{if(!disabled&&!readOnly)onValueChange({...crop,x:Math.max(0,Math.min(1-crop.width,x)),y:Math.max(0,Math.min(1-crop.height,y))});};
  function exportImage() {
    const node=image.current;if(!node||!node.complete||!node.naturalWidth||!ready||disabled||busy)return;
    const generation=version.current;setBusy(true);setError('');
    try {
      const canvas=node.ownerDocument.createElement('canvas');
      canvas.width=Math.max(1,Math.round(node.naturalWidth*value.width));canvas.height=Math.max(1,Math.round(node.naturalHeight*value.height));
      const context=canvas.getContext('2d');if(!context)throw new Error('无法创建图片画布');
      context.drawImage(node,node.naturalWidth*value.x,node.naturalHeight*value.y,node.naturalWidth*value.width,node.naturalHeight*value.height,0,0,canvas.width,canvas.height);
      canvas.toBlob(blob=>{
        if(generation!==version.current)return;
        setBusy(false);if(blob)onExport?.(blob);else setError(labels?.exportError??'图片导出失败，请重试。');
      },'image/png');
    } catch {setBusy(false);setError(labels?.exportError??'无法导出此图片，请确认图片来源允许跨域读取。');}
  }
  return presentation.wrap(<Fieldset {...presentation.root(rootProps,undefined)} data-disabled={disabled||undefined} data-readonly={readOnly||undefined} legend={label} disabled={disabled} layout="stack"><div {...presentation.part('stage')} ref={stage} className="xui-crop-stage">
    <img {...presentation.part('image')} key={src} ref={image} src={src} alt={alt} crossOrigin={crossOrigin} draggable={false}
      onLoad={event=>setLoaded({src,node:event.currentTarget})} onError={()=>{setLoaded(null);setError(labels?.loadError??'图片加载失败，请更换来源。');}}/>
    {ready&&<button {...presentation.part('selection')} type="button" className="xui-crop-rect" aria-label={`${label} ${labels?.selection??'裁剪区域'}`} disabled={disabled||readOnly}
      style={{left:value.x*100+'%',top:value.y*100+'%',width:value.width*100+'%',height:value.height*100+'%'}}
      onPointerDown={event=>{if(disabled||readOnly||event.button!==0)return;event.currentTarget.setPointerCapture(event.pointerId);drag.current={pointer:event.pointerId,x:event.clientX,y:event.clientY,crop:value};}}
      onPointerMove={event=>{
        const origin=drag.current,bounds=stage.current?.getBoundingClientRect();
        if(disabled||readOnly||!origin||origin.pointer!==event.pointerId||!bounds?.width||!bounds.height)return;
        move(origin.crop.x+(event.clientX-origin.x)/bounds.width,origin.crop.y+(event.clientY-origin.y)/bounds.height,origin.crop);
      }} onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}}
      onKeyDown={event=>{
        if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();move(value.x+(event.key==='ArrowRight'?0.01:-0.01),value.y);}
        if(event.key==='ArrowUp'||event.key==='ArrowDown'){event.preventDefault();move(value.x,value.y+(event.key==='ArrowDown'?0.01:-0.01));}
      }}/>}</div>
    <div {...presentation.part('fields')} className="xui-crop-fields">{(['x','y','width','height'] as const).map((part,index)=>{
      const title=labels?.[part]??['水平位置','垂直位置','宽度','高度'][index];
      const min=index>1?Math.min(0.01,value[part]):0;
      const max=part==='x'?1-value.width:part==='y'?1-value.height:part==='width'?1-value.x:1-value.y;
      if(max<=min)return <div {...presentation.part('field')} key={part} className="xui-crop-field"><span className="xui-label">{title}</span><output aria-label={`${label} ${title}`}>{Math.round(value[part]*100)}%</output></div>;
      return <Slider.Root {...presentation.part('field')} key={part} className="xui-crop-field" disabled={disabled||readOnly} min={min} max={max} step={0.01}
        value={value[part]} onValueChange={next=>{if(!disabled&&!readOnly&&typeof next==='number')onValueChange({...value,[part]:next});}}>
        <Slider.Label>{title}</Slider.Label>
        <Slider.Control><Slider.Track><Slider.Indicator/><Slider.Thumb aria-label={`${label} ${title}`}/></Slider.Track></Slider.Control>
      </Slider.Root>;
    })}</div>
    {onExport&&<Button {...presentation.part('export')} disabled={disabled||!ready||busy} onClick={exportImage}>{busy?(labels?.exporting??'正在导出'):(labels?.export??'导出裁剪图片')}</Button>}
    {error&&<p {...presentation.part('error')} role="alert" className="xui-error">{error}</p>}
  </Fieldset>);
}

/** 每条签名笔画使用归一化点，缩放窗口可保持形状；宿主保存或转换此模型。 */
export type SignatureStroke=readonly {x:number;y:number}[];
export interface SignaturePadProps extends ComponentPresentationProps<'fieldset'> {label:string;value:readonly SignatureStroke[];onValueChange:(value:SignatureStroke[])=>void;name?:string;disabled?:boolean;readOnly?:boolean;labels?:{instructions?:React.ReactNode;undo?:string;clear?:string}}
export function SignaturePad({controlSize,rootProps,label,value,onValueChange,name,disabled,readOnly,labels}:SignaturePadProps) {
  const presentation=useComponentPresentation('signaturePad',controlSize);
  if(value.some(stroke=>stroke.some(point=>!Number.isFinite(point.x)||!Number.isFinite(point.y)||point.x<0||point.x>1||point.y<0||point.y>1)))throw new RangeError('SignaturePad points must be normalized');
  const [draft,setDraft]=React.useState<SignatureStroke>([]),[cursor,setCursor]=React.useState({x:0.5,y:0.5});
  const drawing=React.useRef<SignatureStroke>([]),pointer=React.useRef<number|null>(null),keyboard=React.useRef(false),root=React.useRef<HTMLDivElement>(null);
  const current=React.useRef(value);current.current=value;
  const describe=React.useId();
  const update=(points:SignatureStroke)=>{drawing.current=points;setDraft(points);};
  function finish() {
    const points=drawing.current;update([]);pointer.current=null;keyboard.current=false;
    if(!disabled&&!readOnly&&points.length>1)onValueChange([...current.current,points]);
  }
  React.useEffect(()=>{if(disabled||readOnly){drawing.current=[];setDraft([]);pointer.current=null;keyboard.current=false;}},[disabled,readOnly]);
  const point=(event:React.PointerEvent<HTMLDivElement>)=>{
    const bounds=event.currentTarget.getBoundingClientRect();
    return {x:Math.max(0,Math.min(1,(event.clientX-bounds.left)/bounds.width)),y:Math.max(0,Math.min(1,(event.clientY-bounds.top)/bounds.height))};
  };
  return presentation.wrap(<Fieldset {...presentation.root(rootProps,undefined)} data-disabled={disabled||undefined} data-readonly={readOnly||undefined} legend={label} disabled={disabled} layout="stack"><p {...presentation.part('help')} id={describe} className="xui-help">{labels?.instructions??'使用指针书写，或聚焦签名区后按 Enter 开始，方向键绘制，再按 Enter 完成。Escape 取消当前笔画。'}</p>
    <div {...presentation.part('surface')} ref={root} className="xui-signature-pad" role="group" aria-label={label} aria-describedby={describe} aria-disabled={disabled||undefined} data-readonly={readOnly||undefined} tabIndex={disabled?-1:0}
      onPointerDown={event=>{if(disabled||readOnly||event.button!==0)return;root.current?.focus();event.currentTarget.setPointerCapture(event.pointerId);pointer.current=event.pointerId;keyboard.current=false;update([point(event)]);}}
      onPointerMove={event=>{if(disabled||readOnly||pointer.current!==event.pointerId)return;update([...drawing.current,point(event)]);}}
      onPointerUp={event=>{if(pointer.current===event.pointerId)finish();}} onPointerCancel={()=>{pointer.current=null;update([]);}}
      onBlur={()=>{if(keyboard.current)finish();}}
      onKeyDown={event=>{
        if(disabled||readOnly||event.target!==event.currentTarget)return;
        if(event.key==='Enter'){event.preventDefault();if(keyboard.current)finish();else {keyboard.current=true;update([cursor]);}}
        else if(event.key==='Escape'){event.preventDefault();keyboard.current=false;update([]);}
        else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)){
          event.preventDefault();const next={x:Math.max(0,Math.min(1,cursor.x+(event.key==='ArrowLeft'?-0.01:event.key==='ArrowRight'?0.01:0))),y:Math.max(0,Math.min(1,cursor.y+(event.key==='ArrowUp'?-0.01:event.key==='ArrowDown'?0.01:0)))};
          setCursor(next);if(keyboard.current)update([...drawing.current,next]);
        }
      }}><AspectRatio ratio={3}><svg {...presentation.part('canvas')} viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true">
        {[...value,...(draft.length?[draft]:[])].map((stroke,index)=><polyline {...presentation.part('stroke')} key={index} points={stroke.map(point=>point.x+','+point.y).join(' ')} vectorEffect="non-scaling-stroke"/>)}
        <circle {...presentation.part('cursor')} className="xui-signature-cursor" cx={cursor.x} cy={cursor.y} r=".01"/>
      </svg></AspectRatio></div>
    <div {...presentation.part('actions')} className="xui-inline-actions"><Button {...presentation.part('undo')} variant="secondary" disabled={disabled||readOnly||!value.length} onClick={()=>onValueChange(value.slice(0,-1))}>{labels?.undo??'撤销笔画'}</Button>
      <Button {...presentation.part('clear')} variant="secondary" disabled={disabled||readOnly||!value.length} onClick={()=>onValueChange([])}>{labels?.clear??'清空签名'}</Button></div>
    {name&&<input type="hidden" name={name} disabled={disabled} value={JSON.stringify(value)}/>}
  </Fieldset>);
}

/** 音频采用浏览器播放与解码，失败状态按来源隔离，支持可展开文字稿。 */
export type AudioPlayerProps=React.ComponentProps<'audio'>&{label:string;src:string;transcript?:React.ReactNode;errorLabel?:React.ReactNode;transcriptLabel?:string} & ComponentPresentationProps<'figure'>;
export function AudioPlayer({controlSize,rootProps,label,src,transcript,errorLabel,transcriptLabel,controls=true,onError,onLoadStart,onLoadedData,...props}:AudioPlayerProps) {
  const presentation=useComponentPresentation('audioPlayer',controlSize);
  const [failed,setFailed]=React.useState<string|null>(null);
  return presentation.wrap(<figure {...presentation.root(rootProps,"xui-media-player")}><figcaption {...presentation.part('caption')}>{label}</figcaption><audio {...presentation.part('media')} {...props} key={src} src={src} controls={controls} aria-label={label}
    onError={event=>{setFailed(src);onError?.(event);}} onLoadStart={event=>{setFailed(null);onLoadStart?.(event);}} onLoadedData={event=>{setFailed(null);onLoadedData?.(event);}}/>
    {failed===src&&<p {...presentation.part('error')} role="alert" className="xui-error">{errorLabel??'音频加载失败，请更换来源或查看文字稿。'}</p>}
    {hasContent(transcript)&&<Disclosure {...presentation.part('transcript')} title={transcriptLabel??`${label} 文字稿`}>{transcript}</Disclosure>}</figure>);
}

/** 视频保留原生 controls、poster、字幕 track 和媒体事件，组件只管理来源对应的失败反馈。 */
export type VideoPlayerProps=React.ComponentProps<'video'>&{label:string;src:string;transcript?:React.ReactNode;errorLabel?:React.ReactNode;transcriptLabel?:string} & ComponentPresentationProps<'figure'>;
export function VideoPlayer({controlSize,rootProps,label,src,transcript,errorLabel,transcriptLabel,controls=true,onError,onLoadStart,onLoadedData,...props}:VideoPlayerProps) {
  const presentation=useComponentPresentation('videoPlayer',controlSize);
  const [failed,setFailed]=React.useState<string|null>(null);
  return presentation.wrap(<figure {...presentation.root(rootProps,"xui-media-player")}><figcaption {...presentation.part('caption')}>{label}</figcaption><video {...presentation.part('media')} {...props} key={src} src={src} controls={controls} aria-label={label}
    onError={event=>{setFailed(src);onError?.(event);}} onLoadStart={event=>{setFailed(null);onLoadStart?.(event);}} onLoadedData={event=>{setFailed(null);onLoadedData?.(event);}}/>
    {failed===src&&<p {...presentation.part('error')} role="alert" className="xui-error">{errorLabel??'视频加载失败，请更换来源或查看文字稿。'}</p>}
    {hasContent(transcript)&&<Disclosure {...presentation.part('transcript')} title={transcriptLabel??`${label} 文字稿`}>{transcript}</Disclosure>}</figure>);
}
