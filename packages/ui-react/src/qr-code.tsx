import {useComponentPresentation,type ComponentPresentationProps} from './component-presentation.js';
import * as React from 'react';
import {create} from 'qrcode';

/** 在本地编码为标准黑白图片，四模块静区与编码矩阵独立于界面主题。 */
export interface QRCodeProps extends Omit<React.ComponentProps<'figure'>,'children'|'dangerouslySetInnerHTML'>, ComponentPresentationProps<'figure'> {
  label:string;value:string;errorCorrectionLevel?:'L'|'M'|'Q'|'H';
}
export function QRCode({controlSize,rootProps,label,value,errorCorrectionLevel='M',className,...props}:QRCodeProps) {
  const presentation=useComponentPresentation('qrCode',controlSize);
  const src=React.useMemo(()=>{
    if(!value||!['L','M','Q','H'].includes(errorCorrectionLevel))throw new TypeError('QRCode requires nonempty data and a valid correction level');
    const {modules}=create(value,{errorCorrectionLevel}),quiet=4,side=modules.size+quiet*2;
    let path='';
    for(let y=0;y<modules.size;y++)for(let x=0;x<modules.size;x++)if(modules.data[y*modules.size+x])path+=`M${x+quiet} ${y+quiet}h1v1h-1z`;
    return 'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${side}" height="${side}" viewBox="0 0 ${side} ${side}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${side}v${side}H0z"/><path fill="#000" d="${path}"/></svg>`);
  },[value,errorCorrectionLevel]);
  return presentation.wrap(<figure {...props} {...presentation.root(rootProps,['xui-machine-code','xui-qrcode',className].filter(Boolean).join(' '))}><img {...presentation.part('image')} src={src} alt={label}/><figcaption {...presentation.part('caption')}>{label}</figcaption></figure>);
}
