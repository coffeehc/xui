import * as React from 'react';
import {create} from 'qrcode';

/** 在本地编码为标准黑白图片，四模块静区与编码矩阵独立于界面主题。 */
export interface QRCodeProps extends Omit<React.ComponentProps<'figure'>,'children'|'dangerouslySetInnerHTML'> {
  label:string;value:string;errorCorrectionLevel?:'L'|'M'|'Q'|'H';
}
export function QRCode({label,value,errorCorrectionLevel='M',className,...props}:QRCodeProps) {
  const src=React.useMemo(()=>{
    if(!value||!['L','M','Q','H'].includes(errorCorrectionLevel))throw new TypeError('QRCode requires nonempty data and a valid correction level');
    const {modules}=create(value,{errorCorrectionLevel}),quiet=4,side=modules.size+quiet*2;
    let path='';
    for(let y=0;y<modules.size;y++)for(let x=0;x<modules.size;x++)if(modules.data[y*modules.size+x])path+=`M${x+quiet} ${y+quiet}h1v1h-1z`;
    return 'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${side}" height="${side}" viewBox="0 0 ${side} ${side}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${side}v${side}H0z"/><path fill="#000" d="${path}"/></svg>`);
  },[value,errorCorrectionLevel]);
  return <figure {...props} className={['xui-machine-code','xui-qrcode',className].filter(Boolean).join(' ')}><img src={src} alt={label}/><figcaption>{label}</figcaption></figure>;
}
