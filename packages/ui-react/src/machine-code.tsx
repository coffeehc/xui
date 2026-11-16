import * as React from 'react';
import {create} from 'qrcode';
import JsBarcode from 'jsbarcode';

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

/** CODE128 支持非空 ASCII 数据；黑白条与静区为信号编码，滚动容器保留长码分辨率。 */
export interface BarcodeProps extends Omit<React.ComponentProps<'figure'>,'children'|'dangerouslySetInnerHTML'> {label:string;value:string;displayValue?:boolean}
export function Barcode({label,value,displayValue=true,className,...props}:BarcodeProps) {
  const src=React.useMemo(()=>{
    if(!value||/[^\x00-\x7f]/.test(value))throw new TypeError('Barcode CODE128 expects nonempty ASCII data');
    const encoded:{encodings?:{data:string}[]}={};JsBarcode(encoded,value,{format:'CODE128',displayValue:false,margin:0});
    const bits=encoded.encodings?.map(encoding=>encoding.data).join('');if(!bits)throw new Error('Unable to encode barcode');
    const quiet=10,width=bits.length+quiet*2,height=64;
    let path='';for(let x=0;x<bits.length;x++)if(bits[x]==='1')path+=`M${x+quiet} 0h1v${height}h-1z`;
    return 'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${width*2}" height="${height*2}" viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${width}v${height}H0z"/><path fill="#000" d="${path}"/></svg>`);
  },[value]);
  return <figure {...props} className={['xui-machine-code','xui-barcode',className].filter(Boolean).join(' ')}>
    <div className="xui-code-scroll" role="region" aria-label={label} tabIndex={0}><img src={src} alt={label}/></div>
    <figcaption>{label}{displayValue&&<span className="xui-code-caption">{value}</span>}</figcaption>
  </figure>;
}
