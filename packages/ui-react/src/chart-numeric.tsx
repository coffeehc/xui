import * as React from 'react';
import {scaleLinear} from 'd3-scale';
import {symbol,symbolCircle} from 'd3-shape';
import type {ChartColor} from '@coffeehc/xui-runtime/chart';
import {ChartFrame,usePlotSize,defaults,number,part,type ChartProps,type DataRow} from './chart-common.js';
import {ScrollArea} from './scroll-area.js';

export interface ChartPoint {id:string;x:number;y:number;label?:string}
export interface ChartPointSeries {id:string;label:string;color?:ChartColor;points:readonly ChartPoint[]}
export interface ChartCandle {id:string;x:number;label:string;open:number;high:number;low:number;close:number}
export interface ScatterChartProps extends ChartProps {series:readonly ChartPointSeries[];formatX?:(value:number)=>string}
export interface CandlestickChartProps extends ChartProps {candles:readonly ChartCandle[];formatX?:(value:number)=>string;labelsOHLC?:{open:string;high:string;low:string;close:string}}
const finite=(value:number)=>{if(!Number.isFinite(value))throw new TypeError('Chart coordinates must be finite');};
function unique(items:readonly {id:string}[]){if(items.some(item=>typeof item.id!=='string'||!item.id.trim())||new Set(items.map(item=>item.id)).size!==items.length)throw new TypeError('Chart identities must be nonempty and unique');}
/** 先归一化极端数值，避免跨正负最大数时比例尺差值溢出。 */
function numericScale(values:readonly number[],range:readonly [number,number]){
 let low=Infinity,high=-Infinity;for(const value of values){finite(value);low=Math.min(low,value);high=Math.max(high,value);}
 if(!values.length){low=0;high=1;}
 const magnitude=Math.max(1,Math.abs(low),Math.abs(high)),a=low/magnitude,b=high/magnitude,scale=scaleLinear().domain([a,b]).range(range);
 // 常规值域直接使用 D3 原值刻度，避免归一化再放大产生可见的浮点尾数。
 const span=high-low,ticks=a===b?[low]:Number.isFinite(span)&&span/5>0?scaleLinear().domain([low,high]).ticks(5):[...new Set([low,...scale.ticks(5).map(value=>value*magnitude),high])].filter(Number.isFinite);
 return {project:(value:number)=>scale(value/magnitude),ticks};
}
/** 数值 X/Y 使用 D3 比例尺；检查与数据表复用同一原始点身份。 */
export function ScatterChart({series,formatX=number,...props}:ScatterChartProps){
 unique(series);for(const item of series){if(typeof item.label!=='string'||!item.label.trim())throw new TypeError('Chart series label is required');unique(item.points);if(item.color!==undefined&&(!Number.isInteger(item.color)||item.color<1||item.color>6))throw new RangeError('Chart color must be 1..6');}
 const points=series.flatMap(item=>item.points.map(point=>({point,series:item}))),plot=usePlotSize(),[active,setActive]=React.useState<string|null>(null),labels={...defaults,...props.labels},format=props.formatValue??number;
 const x=numericScale(points.map(item=>item.point.x),[plot.marker*2,Math.max(plot.marker*2,plot.width-plot.marker*2)]),y=numericScale(points.map(item=>item.point.y),[Math.max(plot.marker*2,plot.height-plot.marker*2),plot.marker*2]);
 const key=(item:typeof points[number])=>JSON.stringify([item.series.id,item.point.id]),selected=points.find(item=>key(item)===active),path=symbol(symbolCircle,Math.PI*plot.marker**2)();
 const rows:DataRow[]=points.flatMap(({point,series:item})=>[{id:JSON.stringify([item.id,point.id,'x']),category:point.label??point.id,series:`${item.label} · X`,value:point.x},{id:JSON.stringify([item.id,point.id,'y']),category:point.label??point.id,series:`${item.label} · Y`,value:point.y}]);
 const inspection=selected?(props.renderInspection?props.renderInspection({categoryId:selected.point.id,category:selected.point.label??selected.point.id,seriesId:selected.series.id,series:selected.series.label,value:selected.point.y}):`${selected.series.label} · ${selected.point.label??selected.point.id}: (${formatX(selected.point.x)}, ${format(selected.point.y)})`):null;
 const keyboard=(event:React.KeyboardEvent<SVGSVGElement>)=>{
  if(event.defaultPrevented||event.nativeEvent.isComposing||event.altKey||event.ctrlKey||event.metaKey||event.target!==event.currentTarget)return;
  let index=points.findIndex(item=>key(item)===active);switch(event.key){case 'ArrowRight':case 'ArrowDown':index=Math.min(points.length-1,index+1);break;case 'ArrowLeft':case 'ArrowUp':index=Math.max(0,index-1);break;case 'Home':index=0;break;case 'End':index=points.length-1;break;case 'Escape':event.preventDefault();setActive(null);return;default:return;}event.preventDefault();setActive(points[index]?key(points[index]):null);
 };
 return <ChartFrame props={props} rows={rows} hasData={points.length>0} inspection={inspection}>
  {props.showLegend!==false&&<ul {...part('legend')} className="xui-chart-legend" aria-label={labels.series}>{series.map((item,index)=><li {...part('legendItem')} key={item.id} data-active={selected?.series.id===item.id}><span {...part('swatch')} className="xui-chart-swatch" data-color={item.color??index%6+1} aria-hidden="true">●</span>{item.label}</li>)}</ul>}
  <NumericPlot plot={plot} x={x} y={y} formatX={formatX} formatY={format} props={props} onKeyDown={keyboard} onFocus={()=>{if(!selected&&points[0])setActive(key(points[0]));}}>
   {points.map(item=><path {...part('point')} key={key(item)} className="xui-chart-point" data-point-id={item.point.id} data-color={item.series.color??series.indexOf(item.series)%6+1} data-active={active===key(item)} aria-hidden="true" transform={`translate(${x.project(item.point.x)},${y.project(item.point.y)})`} d={path??''} onPointerEnter={()=>setActive(key(item))} onClick={()=>setActive(key(item))}/>)}
  </NumericPlot>
 </ChartFrame>;
}
/** OHLC 使用数值 X 轴；宿主给出标签、时间单位和实际开高低收，不填补缺失交易。 */
export function CandlestickChart({candles,formatX=number,labelsOHLC={open:'开',high:'高',low:'低',close:'收'},...props}:CandlestickChartProps){
 unique(candles);for(const candle of candles){if(typeof candle.label!=='string'||!candle.label.trim())throw new TypeError('Candle label is required');[candle.x,candle.open,candle.high,candle.low,candle.close].forEach(finite);if(candle.low>Math.min(candle.open,candle.close)||candle.high<Math.max(candle.open,candle.close)||candle.low>candle.high)throw new RangeError('Invalid OHLC range');}
 if(new Set(candles.map(item=>item.x)).size!==candles.length)throw new TypeError('Candle X coordinates must be unique');
 const plot=usePlotSize(),[active,setActive]=React.useState<string|null>(null),format=props.formatValue??number;
 const inset=Math.max(plot.marker*2,plot.width/(Math.max(1,candles.length)*2));
 const x=numericScale(candles.map(item=>item.x),[inset,Math.max(inset,plot.width-inset)]),y=numericScale(candles.flatMap(item=>[item.low,item.high]),[Math.max(plot.marker*2,plot.height-plot.marker*2),plot.marker*2]);
 const sorted=candles.map(item=>x.project(item.x)).sort((a,b)=>a-b),gap=sorted.length<2?plot.width/3:sorted.slice(1).reduce((minimum,value,index)=>Math.min(minimum,value-sorted[index]),Infinity),width=Math.max(0,Math.min(inset*2,gap*plot.band*plot.fill)),selected=candles.find(item=>item.id===active);
 const rows=candles.flatMap(item=>(['open','high','low','close'] as const).map(field=>({id:JSON.stringify([item.id,field]),category:item.label,series:labelsOHLC[field],value:item[field]})));
 const inspection=selected?(props.renderInspection?props.renderInspection({categoryId:selected.id,category:selected.label,seriesId:'close',series:labelsOHLC.close,value:selected.close}):`${selected.label}: ${(['open','high','low','close'] as const).map(field=>`${labelsOHLC[field]} ${format(selected[field])}`).join(' · ')}`):null;
 const keyboard=(event:React.KeyboardEvent<SVGSVGElement>)=>{
  if(event.defaultPrevented||event.nativeEvent.isComposing||event.altKey||event.ctrlKey||event.metaKey||event.target!==event.currentTarget)return;
  let index=candles.findIndex(item=>item.id===active);switch(event.key){case 'ArrowRight':case 'ArrowDown':index=Math.min(candles.length-1,index+1);break;case 'ArrowLeft':case 'ArrowUp':index=Math.max(0,index-1);break;case 'Home':index=0;break;case 'End':index=candles.length-1;break;case 'Escape':event.preventDefault();setActive(null);return;default:return;}event.preventDefault();setActive(candles[index]?.id??null);
 };
 return <ChartFrame props={props} rows={rows} hasData={candles.length>0} inspection={inspection}><NumericPlot plot={plot} x={x} y={y} formatX={formatX} formatY={format} props={props} onKeyDown={keyboard} onFocus={()=>{if(!selected)setActive(candles[0]?.id??null);}}>
  {candles.map(item=><g {...part('series')} className="xui-chart-candle" data-direction={item.close>=item.open?'up':'down'} data-active={active===item.id} data-candle-id={item.id} key={item.id} aria-hidden="true" onPointerEnter={()=>setActive(item.id)} onClick={()=>setActive(item.id)}><line {...part('line')} x1={x.project(item.x)} x2={x.project(item.x)} y1={y.project(item.high)} y2={y.project(item.low)}/><rect {...part('bar')} x={x.project(item.x)-width/2} width={width} y={Math.min(y.project(item.open),y.project(item.close))} height={Math.max(1,Math.abs(y.project(item.open)-y.project(item.close)))}/></g>)}
 </NumericPlot></ChartFrame>;
}
interface NumericPlotProps {plot:ReturnType<typeof usePlotSize>;x:ReturnType<typeof numericScale>;y:ReturnType<typeof numericScale>;formatX:(value:number)=>string;formatY:(value:number)=>string;props:ChartProps;children:React.ReactNode;onKeyDown:React.KeyboardEventHandler<SVGSVGElement>;onFocus:()=>void}
function NumericPlot({plot,x,y,formatX,formatY,props,children,onKeyDown,onFocus}:NumericPlotProps){
 const labels={...defaults,...props.labels};
 return <ScrollArea.Viewport {...part('viewport')} className="xui-chart-viewport" aria-label={props.title}><div className="xui-chart-cartesian" dir="ltr" style={{minInlineSize:'var(--chart-min-inline-size)'}}>
  <div {...part('yAxis')} className="xui-chart-y-axis" aria-hidden="true" style={{visibility:props.showYAxis===false?'hidden':undefined}}><span {...part('axisMeasure')} className="xui-chart-axis-measure">{y.ticks.map(formatY).reduce((a,b)=>a.length>b.length?a:b,'')}</span>{y.ticks.map((tick,index)=><span {...part('tick')} className="xui-chart-tick" style={{insetBlockStart:y.project(tick)}} key={index}>{formatY(tick)}</span>)}</div>
  <svg {...part('plot')} className="xui-chart-plot" ref={plot.ref} tabIndex={0} role="group" aria-roledescription={labels.chart} aria-label={`${props.title}. ${labels.keyboardHelp}`} onKeyDown={onKeyDown} onFocus={onFocus}><g aria-hidden="true">{y.ticks.map((tick,index)=><line {...part('grid')} className="xui-chart-grid" key={index} x1={0} x2={plot.width} y1={y.project(tick)} y2={y.project(tick)}/>)}</g>{children}</svg><div aria-hidden="true"/><div {...part('xAxis')} className="xui-chart-numeric-axis" aria-hidden="true" style={{visibility:props.showXAxis===false?'hidden':undefined}}>{x.ticks.map((tick,index)=><span {...part('category')} key={index} style={{insetInlineStart:x.project(tick)}}>{formatX(tick)}</span>)}</div>
 </div></ScrollArea.Viewport>;
}
