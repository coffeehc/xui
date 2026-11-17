import {scaleBand,scaleQuantize} from 'd3-scale';
import {arc,line,area,symbol,symbolCircle,symbolSquare,curveLinear,curveMonotoneX,curveStep} from 'd3-shape';
import {scaleChartValue,type ChartCategory,type ChartSeries,type ChartDomain,type PieArc} from '@coffeehc/xui-runtime/chart';
import type {LineChartCurve} from './chart.js';

interface PlotGeometry {width:number;height:number;marker:number;band:number;fill:number}
interface PlotPoint {index:number;x:number;y:number}
/** Pure viewport geometry only; React retains all nodes, interaction and CSS roles. */
export function getCartesianGeometry(categories:readonly ChartCategory[],series:readonly ChartSeries[],domain:ChartDomain,plot:PlotGeometry,curve:LineChartCurve='linear',barSeries:readonly ChartSeries[]=series){
 if(curve!=='linear'&&curve!=='monotone'&&curve!=='step')throw new TypeError('LineChart curve must be linear, monotone or step');
 const category=scaleBand(categories.map(item=>item.id),[0,plot.width]);
 const group=scaleBand(barSeries.map(item=>item.id),[0,category.bandwidth()*plot.band]);
 // Numeric D3 bimap semantics: ascending normalization, midpoint for equal
 // endpoints, unknown for missing/NaN inputs, and no extrapolation clamping.
 let start=+domain.min,end=+domain.max,low=+plot.height,high=0;
 if(end<start){[start,end]=[end,start];[low,high]=[high,low];}
 const span=end-start;
 const linear=(value:number)=>{
  if(value==null||Number.isNaN(value=+value))return undefined!;
  const t=span?(value-start)/span:Number.isNaN(span)?NaN:.5;
  return low*(1-t)+high*t;
 };
 // Reuse the runtime's normalized projection only when raw subtraction overflows.
 const y=Number.isFinite(domain.max-domain.min)?linear:(value:number)=>plot.height*(1-scaleChartValue(value,domain));
 const x=(index:number)=>(category(categories[index]?.id)??0)+category.bandwidth()/2;
 const path=line<PlotPoint|null>().defined(value=>value!==null).x(value=>value!.x).y(value=>value!.y).curve(curve==='monotone'?curveMonotoneX:curve==='step'?curveStep:curveLinear).digits(6);
 const fill=area<PlotPoint|null>().defined(value=>value!==null).x(value=>value!.x).y0(y(0)).y1(value=>value!.y).curve(curve==='monotone'?curveMonotoneX:curve==='step'?curveStep:curveLinear).digits(6);
 const points=(values:readonly (number|null)[])=>values.map((value,index)=>value===null?null:{index,x:x(index),y:value});
 const projectedLine=(values:readonly (number|null)[])=>path(points(values))??'';
 const segments=(values:readonly (number|null)[])=>{
  const groups:PlotPoint[][]=[];let current:PlotPoint[]=[];
  for(const point of points(values)){if(point===null){if(current.length)groups.push(current);current=[];}else current.push(point);}
  if(current.length)groups.push(current);
  return groups.map(points=>({points,d:path(points)??''}));
 };
 const circle=symbol(symbolCircle,Math.PI*plot.marker**2).digits(6)();
 const square=symbol(symbolSquare,4*plot.marker**2).digits(6)();
 const pick=categories.length?scaleQuantize<number>().domain([0,plot.width]).range(categories.map((_item,index)=>index)):()=>-1;
 return {x,y,line:(values:readonly (number|null)[])=>projectedLine(values.map(value=>value===null?null:y(value))),projectedLine,projectedArea:(values:readonly (number|null)[])=>fill(points(values))??'',segments,marker:(shape:number)=>(shape%3===0?circle:square)??'',categoryAt:(position:number)=>pick(position),
  // Include complete endpoint symbols; this is measured plot geometry, not a spacing recipe.
  revealBounds:{x:-plot.marker*2,y:-plot.marker*2,width:plot.width+plot.marker*4,height:plot.height+plot.marker*4},
  bar:(categoryId:string,seriesId:string)=>({x:(category(categoryId)??0)+category.bandwidth()*(1-plot.band)/2+(group(seriesId)??0),width:group.bandwidth()*plot.fill})};
}

/** D3 arcs use radians; the public runtime projection intentionally remains 0..1. */
export function getPiePath(radius:number,innerRadius=0){
 if(!Number.isFinite(innerRadius)||innerRadius<0||innerRadius>radius)throw new RangeError('Pie inner radius must be within the outer radius');
 const shape=arc<Pick<PieArc,'start'|'end'>>().innerRadius(innerRadius).outerRadius(radius).startAngle(item=>item.start*Math.PI*2).endAngle(item=>item.end*Math.PI*2).digits(6);
 return (item:Pick<PieArc,'start'|'end'>)=>shape(item)??'';
}
