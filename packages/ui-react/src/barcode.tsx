import {useComponentPresentation,type ComponentPresentationProps} from './component-presentation.js';
import * as React from 'react';
import JsBarcode from 'jsbarcode';

/** CODE128 支持非空 ASCII 数据；黑白条与静区为信号编码，滚动容器保留长码分辨率。 */
export interface BarcodeProps extends Omit<React.ComponentProps<'figure'>,'children'|'dangerouslySetInnerHTML'>, ComponentPresentationProps<'figure'> {label:string;value:string;displayValue?:boolean}
export function Barcode({controlSize,rootProps,label,value,displayValue=true,className,...props}:BarcodeProps) {
  const presentation=useComponentPresentation('barcode',controlSize);
  const src=React.useMemo(()=>{
    if(!value||/[^\x00-\x7f]/.test(value))throw new TypeError('Barcode CODE128 expects nonempty ASCII data');
    const encoded:{encodings?:{data:string}[]}={};JsBarcode(encoded,value,{format:'CODE128',displayValue:false,margin:0});
    const bits=encoded.encodings?.map(encoding=>encoding.data).join('');if(!bits)throw new Error('Unable to encode barcode');
    const quiet=10,width=bits.length+quiet*2,height=64;
    let path='';for(let x=0;x<bits.length;x++)if(bits[x]==='1')path+=`M${x+quiet} 0h1v${height}h-1z`;
    return 'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${width*2}" height="${height*2}" viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${width}v${height}H0z"/><path fill="#000" d="${path}"/></svg>`);
  },[value]);
  return presentation.wrap(<figure {...props} {...presentation.root(rootProps,['xui-machine-code','xui-barcode',className].filter(Boolean).join(' '))}>
    <div {...presentation.part('viewport')} className="xui-code-scroll" role="region" aria-label={label} tabIndex={0}><img {...presentation.part('image')} src={src} alt={label}/></div>
    <figcaption {...presentation.part('caption')}>{label}{displayValue&&<span {...presentation.part('value')} className="xui-code-caption">{value}</span>}</figcaption>
  </figure>);
}
