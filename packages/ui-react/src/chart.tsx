import * as React from 'react';
import {validateChartData,getChartDomain,scaleChartValue,getPieArcs,type ChartCategory,type ChartSeries,type ChartSlice,type ChartStatus,type ChartMarkSeries,type ChartMark} from '@coffeehc/xui-runtime/chart';
import {getCartesianGeometry,getPiePath} from './chart-geometry.js';
import {useChartMotion} from './chart-motion.js';
import {ChartLine} from './chart-line.js';
import {ScrollArea} from './scroll-area.js';
export type {ChartCategory,ChartSeries,ChartSlice,ChartColor,ChartStatus,ChartMark,ChartMarkSeries} from '@coffeehc/xui-runtime/chart';

import {ChartFrame,usePlotSize,revealPlotX,defaults,number,percent,part,type CartesianChartProps,type LineChartCurve,type MixedChartProps,type AreaChartProps,type DotChartProps,type LineChartProps,type BarChartProps,type PieChartProps,type DonutChartProps} from './chart-common.js';
export type {ChartProps,ChartLabels,CartesianChartProps,LineChartCurve,MixedChartProps,AreaChartProps,DotChartProps,LineChartProps,BarChartProps,PieChartProps,DonutChartProps,ChartInspection} from './chart-common.js';
export {ScatterChart,CandlestickChart,type ScatterChartProps,type CandlestickChartProps,type ChartPoint,type ChartPointSeries,type ChartCandle} from './chart-numeric.js';
type Inspection={categoryId:string;seriesId:string};
function CartesianChart({categories,series,kind,curve='linear',yTickMode,...props}:Omit<CartesianChartProps,'series'>&{series:readonly (ChartSeries|ChartMarkSeries)[];kind:ChartMark|'mixed';curve?:LineChartCurve;yTickMode?:LineChartProps['yTickMode']}){
  validateChartData(categories,series);
  const labels={...defaults,...props.labels},format=props.formatValue??number,domain=getChartDomain(series,yTickMode),plot=usePlotSize(),[active,setActive]=React.useState<Inspection|null>(null);
  const mark=(item:ChartSeries|ChartMarkSeries):ChartMark=>kind==='mixed'?('mark' in item?item.mark:undefined!):kind;
  if(series.some(item=>!['line','bar','area','dot'].includes(mark(item))))throw new TypeError('Unknown chart mark');
  const geometry=getCartesianGeometry(categories,series,domain,plot,curve,series.filter(item=>mark(item)==='bar'));
  const selectedCategory=categories.findIndex(item=>item.id===active?.categoryId),selectedSeries=series.findIndex(item=>item.id===active?.seriesId);
  const selected=selectedCategory>=0&&selectedSeries>=0?{category:categories[selectedCategory],series:series[selectedSeries],value:series[selectedSeries].values[selectedCategory]}:null;
  const rows=categories.flatMap((category,c)=>series.map(item=>({id:JSON.stringify([category.id,item.id]),category:category.label,series:item.label,value:item.values[c]}))),hasData=rows.some(row=>row.value!==null);
  const {x,y}=geometry,zero=y(0);
  const coordinates=series.flatMap(item=>item.values.map(value=>value===null?zero:y(value)));
  const boundary=JSON.stringify([kind,curve,plot.width,plot.height,plot.marker,plot.band,plot.fill,domain.min,domain.max,categories.map(item=>item.id),series.map(item=>[item.id,mark(item),item.values.map(value=>value===null)])]);
  const motion=useChartMotion(plot.node,props.animation!==false,{boundary,values:coordinates,initial:series.flatMap(item=>item.values.map(value=>mark(item)==='bar'?zero:value===null?zero:y(value))),ready:plot.width>0&&plot.height>0,hasData});
  const inspect=(categoryIndex:number,seriesIndex:number)=>{motion.finish();const category=categories[categoryIndex],item=series[seriesIndex];if(category&&item)setActive(previous=>previous?.categoryId===category.id&&previous.seriesId===item.id?previous:{categoryId:category.id,seriesId:item.id});};
  const keyboard=(event:React.KeyboardEvent<SVGSVGElement>)=>{
    if(event.defaultPrevented||event.nativeEvent.isComposing||event.altKey||event.ctrlKey||event.metaKey||event.target!==event.currentTarget)return;
    if(event.key==='Escape'){event.preventDefault();setActive(null);return;}
    let c=Math.max(0,selectedCategory),s=Math.max(0,selectedSeries);
    switch(event.key){case 'ArrowRight':c=Math.min(categories.length-1,c+1);break;case 'ArrowLeft':c=Math.max(0,c-1);break;case 'ArrowDown':s=Math.min(series.length-1,s+1);break;case 'ArrowUp':s=Math.max(0,s-1);break;case 'Home':c=0;break;case 'End':c=categories.length-1;break;default:return;}
    event.preventDefault();inspect(c,s);revealPlotX(plot.node,x(c));
  };
  const pointer=(event:React.PointerEvent<SVGSVGElement>|React.MouseEvent<SVGSVGElement>)=>{const rect=event.currentTarget.getBoundingClientRect(),c=geometry.categoryAt(event.clientX-rect.left);let nearest=0,distance=Infinity;series.forEach((item,index)=>{const value=item.values[c];if(value!==null&&Math.abs(y(value)-(event.clientY-rect.top))<distance){nearest=index;distance=Math.abs(y(value)-(event.clientY-rect.top));}});inspect(c,nearest);};
  const inspection=selected&&props.renderInspection?props.renderInspection({categoryId:selected.category.id,category:selected.category.label,seriesId:selected.series.id,series:selected.series.label,value:selected.value}):selected?`${selected.category.label} · ${selected.series.label}: ${selected.value===null?labels.missing:format(selected.value)}`:null;
  return <ChartFrame props={props} hasData={hasData} rows={rows} inspection={inspection}>
    {props.showLegend!==false&&<ul {...part('legend')} className="xui-chart-legend" aria-label={labels.series}>{series.map((item,index)=>{const color=item.color??index%6+1,shape=(color-1)%3,pattern=(Math.floor((color-1)/3)+shape)%3;return <li {...part('legendItem')} data-active={active?.seriesId===item.id} key={item.id}><span aria-hidden="true" {...part('swatch')} className="xui-chart-swatch" data-color={color} data-shape={shape}>{mark(item)==='line'?['─','┄','⋯'][pattern]:''}{shape===1?'■':shape===2?'◆':'●'}</span><span>{mark(item)==='bar'?`${index+1}. `:''}{item.label}</span></li>;})}</ul>}
    <ScrollArea.Viewport {...part('viewport')} className="xui-chart-viewport" aria-label={props.title}>
      <div className="xui-chart-cartesian" dir="ltr" style={{minInlineSize:`max(var(--chart-min-inline-size), calc(var(--chart-category-min-inline-size) * ${categories.length}))`}}>
        <div {...part('yAxis')} className="xui-chart-y-axis" aria-hidden="true" style={{visibility:props.showYAxis===false?'hidden':undefined}}><span {...part('axisMeasure')} className="xui-chart-axis-measure">{domain.ticks.map(format).reduce((a,b)=>a.length>b.length?a:b,'')}</span>{domain.ticks.map((tick,index)=><span key={index} {...part('tick')} className="xui-chart-tick" style={{insetBlockStart:`${(1-scaleChartValue(tick,domain))*100}%`}}>{format(tick)}</span>)}</div>
        <svg ref={plot.ref} {...part('plot')} className="xui-chart-plot" data-motion={motion.frame.phase} role="group" aria-roledescription={labels.chart} aria-label={`${props.title}. ${labels.keyboardHelp}`} tabIndex={0} onKeyDown={keyboard} onPointerMove={pointer} onClick={pointer} onFocus={()=>{motion.finish();if(!selected)inspect(0,0);}}>
          <g aria-hidden="true">{domain.ticks.map((tick,index)=><line key={index} {...part('grid')} className="xui-chart-grid" x1={0} x2={plot.width} y1={y(tick)} y2={y(tick)} data-zero={tick===0}/>)}{!domain.ticks.includes(0)&&<line {...part('grid')} className="xui-chart-grid" data-zero="true" x1={0} x2={plot.width} y1={zero} y2={zero}/>}</g>
          {series.map((item,s)=>{
            const color=item.color??s%6+1,shape=(color-1)%3,pattern=(Math.floor((color-1)/3)+shape)%3;
            return <g {...part('series')} data-active={active?.seriesId===item.id} data-mark={mark(item)} key={item.id} data-series-id={item.id} data-color={color} data-shape={shape} data-line-pattern={pattern} className="xui-chart-series" aria-hidden="true">
              {mark(item)==='area'&&<path {...part('area')} className="xui-chart-area" d={geometry.projectedArea(item.values.map((value,c)=>value===null?null:motion.frame.values[s*categories.length+c]))}/>}
              {mark(item)!=='bar'?<ChartLine geometry={geometry} values={item.values.map((value,c)=>value===null?null:motion.frame.values[s*categories.length+c])} categories={categories} shape={shape} activeId={active?.seriesId===item.id?active?.categoryId:undefined} entering={mark(item)!=='dot'&&motion.frame.phase==='enter'} progress={motion.frame.progress} inspect={c=>inspect(c,s)} showLine={mark(item)!=='dot'}/>:categories.map((category,c)=>{const value=item.values[c];if(value===null)return null;const pointY=motion.frame.values[s*categories.length+c];
                return <rect {...part('bar')} key={category.id} data-category-id={category.id} data-active={active?.categoryId===category.id&&active?.seriesId===item.id} className="xui-chart-bar" {...geometry.bar(category.id,item.id)} y={Math.min(zero,pointY)} height={Math.abs(zero-pointY)} onPointerEnter={()=>inspect(c,s)} onClick={()=>inspect(c,s)}/>;
              })}
            </g>;
          })}
        </svg>
        <div aria-hidden="true"/>
        <div {...part('xAxis')} className="xui-chart-x-axis" aria-hidden="true" style={{visibility:props.showXAxis===false?'hidden':undefined,gridTemplateColumns:`repeat(${Math.max(1,categories.length)}, minmax(0, 1fr))`}}>{categories.map(item=><span {...part('category')} key={item.id}>{item.label}</span>)}</div>
      </div>
    </ScrollArea.Viewport>
  </ChartFrame>;
}
/** 声明式 D3 混合图；柱、线、面积和点共用比例尺与检查状态。 */
export function Chart(props:MixedChartProps){return <CartesianChart {...props} kind="mixed"/>;}
/** 面积沿同一 D3 路径绘制，缺失数据仍分段。 */
export function AreaChart(props:AreaChartProps){return <CartesianChart {...props} kind="area"/>;}
/** 分类点图，不把缺失值绘制成零值。 */
export function DotChart(props:DotChartProps){return <CartesianChart {...props} kind="dot"/>;}
export function LineChart(props:LineChartProps){return <CartesianChart {...props} kind="line"/>;}
export function BarChart(props:BarChartProps){return <CartesianChart {...props} kind="bar"/>;}

/** Nonnegative categorical shares, rendered as a true pie, without invented totals or units. */
function RadialChart({slices,innerRadius=0,...props}:DonutChartProps){
  if(!Number.isFinite(innerRadius)||innerRadius<0||innerRadius>=1)throw new RangeError('Donut innerRadius must be in [0,1)');
  const arcs=getPieArcs(slices),labels={...defaults,...props.labels},format=props.formatValue??number,plot=usePlotSize(),[activeId,setActiveId]=React.useState<string|null>(null);
  const selected=slices.findIndex(item=>item.id===activeId),hasData=arcs.some(arc=>arc.fraction>0),cx=plot.width/2,cy=plot.height/2,r=Math.max(0,Math.min(cx,cy)-plot.marker*2);
  const path=getPiePath(r,r*innerRadius);
  const coordinates=arcs.flatMap(arc=>[arc.start,arc.end]);
  const motion=useChartMotion(plot.node,props.animation!==false,{boundary:JSON.stringify([plot.width,plot.height,r,innerRadius,arcs.map(arc=>[arc.id,arc.fraction>0,arc.fraction>=1])]),values:coordinates,initial:coordinates.map(()=>0),ready:plot.width>0&&plot.height>0,hasData});
  const keyboard=(event:React.KeyboardEvent<SVGSVGElement>)=>{
    if(event.defaultPrevented||event.nativeEvent.isComposing||event.altKey||event.ctrlKey||event.metaKey||event.target!==event.currentTarget)return;motion.finish();let next=Math.max(0,selected);switch(event.key){case 'ArrowRight':case 'ArrowDown':next=(next+1)%slices.length;break;case 'ArrowLeft':case 'ArrowUp':next=(next-1+slices.length)%slices.length;break;case 'Home':next=0;break;case 'End':next=slices.length-1;break;case 'Escape':event.preventDefault();setActiveId(null);return;default:return;}event.preventDefault();setActiveId(slices[next]?.id??null);};
  const rows=slices.map((slice,index)=>({id:slice.id,category:slice.label,series:props.title,value:slice.value,fraction:arcs[index].fraction})),inspection=selected>=0&&props.renderInspection?props.renderInspection({categoryId:slices[selected].id,category:slices[selected].label,seriesId:props.title,series:props.title,value:slices[selected].value}):selected>=0?`${slices[selected].label}: ${format(slices[selected].value)} · ${percent(arcs[selected].fraction)}`:null;
  return <ChartFrame props={props} hasData={hasData} rows={rows} inspection={inspection} pie>
    <div className="xui-chart-pie-layout"><ScrollArea.Viewport {...part('viewport')} className="xui-chart-pie-viewport" aria-label={props.title}><svg {...part('plot')} ref={plot.ref} className="xui-chart-plot xui-chart-pie" data-motion={motion.frame.phase} role="group" aria-roledescription={labels.chart} aria-label={`${props.title}. ${labels.keyboardHelp}`} tabIndex={0} onKeyDown={keyboard} onFocus={()=>{motion.finish();if(selected<0)setActiveId(slices[0]?.id??null);}}>
      {arcs.map((arc,index)=>{if(!arc.fraction)return null;const inspect=()=>{motion.finish();setActiveId(arc.id);},common={...part('slice'),'data-slice-id':arc.id,'data-color':slices[index].color??index%6+1,'data-active':activeId===arc.id,className:'xui-chart-slice','aria-hidden':true as const,onPointerEnter:inspect,onClick:inspect};
        return arc.fraction>=1&&!innerRadius?<circle key={arc.id} {...common} cx={cx} cy={cy} r={r*motion.frame.progress}/>:<path key={arc.id} {...common} transform={`translate(${cx},${cy})`} d={path({start:motion.frame.values[index*2],end:motion.frame.values[index*2+1]})}/>;
      })}
    </svg></ScrollArea.Viewport>{props.showLegend!==false&&<ul {...part('legend')} className="xui-chart-pie-legend" aria-label={labels.series}>{slices.map((slice,index)=><li {...part('legendItem')} data-active={activeId===slice.id} key={slice.id}><span {...part('swatch')} className="xui-chart-swatch" data-color={slice.color??index%6+1} aria-hidden="true">■</span><span>{index+1}. {slice.label}</span><span {...part('number')} className="xui-chart-number">{format(slice.value)} · {percent(arcs[index].fraction)}</span></li>)}</ul>}</div>
  </ChartFrame>;
}

/** 饼图保持无内孔的默认表现。 */
export function PieChart(props:PieChartProps){return <RadialChart {...props}/>;}
/** 环图与饼图共享 D3 弧度、比例和可访问数据表。 */
export function DonutChart({innerRadius=.6,...props}:DonutChartProps){return <RadialChart {...props} innerRadius={innerRadius}/>;}
