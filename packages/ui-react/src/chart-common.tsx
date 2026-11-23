import * as React from 'react';
import type {ChartCategory,ChartSeries,ChartSlice,ChartStatus,ChartMarkSeries} from '@coffeehc/xui-runtime/chart';
import {Card,type CardProps} from './display.js';
import {DataRegion,LoadingState,EmptyState,ErrorState} from './feedback.js';
import {DataTable,type DataTableColumn,type DataTableColumnSizingProps} from './data-table.js';
import {Button} from './button.js';
import {cx} from './shared.js';
import {compoundPart} from './foundation.js';
import {useComponentPresentation,type ComponentPresentationProps} from './component-presentation.js';
export interface ChartLabels {
  loading:string;refreshing:string;empty:string;idle:string;error:string;retry:string;
  viewData:string;hideData:string;category:string;series:string;value:string;percentage:string;missing:string;
  keyboardHelp:string;chart:string;
}
export const defaults:ChartLabels={loading:'Loading…',refreshing:'Refreshing…',empty:'No chart data',idle:'Run a query to view data',error:'Unable to load chart data',retry:'Retry',viewData:'View data',hideData:'Hide data',category:'Category',series:'Series',value:'Value',percentage:'Percentage',missing:'Missing',keyboardHelp:'Use arrow keys to inspect values; Home/End for first/last; Escape to clear. The data table provides all values.',chart:'Chart'};
export interface ChartProps extends Pick<CardProps,'title'|'headingLevel'|'description'|'actions'|'footerMeta'|'footerActions'|'className'|'id'>,ComponentPresentationProps<'section'> {
  /** Data view widths belong to DataTable; plot geometry and selection are unaffected. */
  columnSizing?:DataTableColumnSizingProps;
  /** 仅隐藏视觉图例/坐标，原始数据与可访问数据表不受影响。 */
  showLegend?:boolean;showXAxis?:boolean;showYAxis?:boolean;
  /** 数据表开关可由宿主控制；未传时组件只持有展开这一局部界面状态。 */
  dataView?:boolean;defaultDataView?:boolean;onDataViewChange?:(open:boolean)=>void;
  /** 仅替换检查内容；数值、身份与坐标继续来自原记录。 */
  renderInspection?:(value:ChartInspection)=>React.ReactNode;
  /** Keep same-scope data during loading/refresh/error. Clear old data on a new scope. */
  status?:ChartStatus;
  /** Token-based motion, on by default. Reduced motion always renders immediately. */
  animation?:boolean;
  /** Host-approved text. Never pass an exception or secrets. */
  error?:string;
  onRetry?:()=>void;
  labels?:Partial<ChartLabels>;
  /** Formats display only; it does not change geometry, units or timezone. */
  formatValue?:(value:number)=>string;
}
export interface CartesianChartProps extends ChartProps {categories:readonly ChartCategory[];series:readonly ChartSeries[]}
/** Line interpolation only; missing values always end the current segment. */
export type LineChartCurve='linear'|'monotone'|'step';
export interface LineChartProps extends CartesianChartProps {
  /** Defaults to linear. monotone preserves y monotonicity; step changes at the x midpoint. */
  curve?:LineChartCurve;
  yTickMode?:'auto'|'integer';
}
export type BarChartProps=CartesianChartProps;
/** 混合序列共享同一比例尺，mark 只决定如何绘制当前序列。 */
export interface MixedChartProps extends Omit<CartesianChartProps,'series'> {series:readonly ChartMarkSeries[];curve?:LineChartCurve}
export type AreaChartProps=Omit<LineChartProps,'yTickMode'>;
export type DotChartProps=CartesianChartProps;
/** 内半径为外半径的比例，取值范围 [0,1)。 */
export interface DonutChartProps extends PieChartProps {innerRadius?:number}
/** 检查某个原始数据点的呈现投影，null 继续表示缺失值。 */
export interface ChartInspection {categoryId:string;category:string;seriesId:string;series:string;value:number|null}
export interface PieChartProps extends ChartProps {slices:readonly ChartSlice[]}
export type DataRow={id:string;category:string;series:string;value:number|null;fraction?:number};
type Inspection={categoryId:string;seriesId:string};
export const part=(name:Parameters<typeof compoundPart<'chart'>>[1])=>compoundPart('chart',name);
export const number=(value:number)=>String(value);
export const percent=(value:number)=>new Intl.NumberFormat(undefined,{style:'percent',maximumFractionDigits:1}).format(value);

/** Observe rendered CSS geometry, without a viewBox that would shrink rem text. */
export function usePlotSize(){
  const [node,ref]=React.useState<SVGSVGElement|null>(null),[size,setSize]=React.useState({width:0,height:0,marker:0,band:0,fill:0});
  React.useLayoutEffect(()=>{
    if(!node)return;
    const measure=()=>{const {width,height}=node.getBoundingClientRect(),style=getComputedStyle(node);const next={width,height,marker:parseFloat(style.fontSize)/4,band:Number(style.getPropertyValue('--chart-bar-band-ratio')),fill:Number(style.getPropertyValue('--chart-bar-fill-ratio'))};setSize(previous=>Object.keys(next).every(key=>previous[key as keyof typeof next]===next[key as keyof typeof next])?previous:next);};
    measure();const observer=new ResizeObserver(measure);observer.observe(node);return()=>observer.disconnect();
  },[node]);
  return {ref,node,...size};
}
/** Keyboard inspection reveals its horizontal position without moving document scroll. */
export function revealPlotX(node:SVGSVGElement|null,x:number){
  const viewport=node?.closest<HTMLElement>('.xui-scroll-viewport');if(!node||!viewport)return;
  const box=viewport.getBoundingClientRect(),position=node.getBoundingClientRect().left+x,padding=parseFloat(getComputedStyle(viewport).paddingLeft);
  if(position<box.left+padding)viewport.scrollBy({left:position-box.left-padding});
  else if(position>box.right-padding)viewport.scrollBy({left:position-box.right+padding});
}
export function ChartFrame({hasData,rows,children,inspection,pie=false,props}:{hasData:boolean;rows:readonly DataRow[];children:React.ReactNode;inspection:React.ReactNode;pie?:boolean;props:ChartProps}){
  const {title,status='ready',animation,labels:overrides,error,onRetry,formatValue=number,className,actions,columnSizing={},controlSize,rootProps,showLegend,showXAxis,showYAxis,renderInspection,dataView,defaultDataView=false,onDataViewChange,...card}=props,labels={...defaults,...overrides};
  const presentation=useComponentPresentation('chart',controlSize);
  if(animation!==undefined&&typeof animation!=='boolean')throw new TypeError('Chart animation must be boolean');
  if(!['idle','loading','ready','refreshing','error'].includes(status))throw new TypeError('Invalid chart status');
  const [localOpen,setLocalOpen]=React.useState(defaultDataView),tableOpen=dataView??localOpen,tableId=React.useId();
  const setTableOpen=(next:boolean)=>{if(dataView===undefined)setLocalOpen(next);onDataViewChange?.(next);};
  const busy=status==='loading'||status==='refreshing',failure=<ErrorState title={error||labels.error} onRetry={onRetry} retryLabel={labels.retry} retryDisabled={busy}/>;
  const columns:DataTableColumn<DataRow>[]=[{id:'category',header:labels.category,cell:row=>row.category},{id:'series',header:labels.series,cell:row=>row.series},{id:'value',header:labels.value,cell:row=>row.value===null?labels.missing:formatValue(row.value)},...(pie?[{id:'percentage',header:labels.percentage,cell:(row:DataRow)=>percent(row.fraction??0)}]:[])];
  return presentation.wrap(<Card {...card} title={title} {...presentation.root(rootProps,cx('xui-chart',className))} actions={<>{actions}<Button {...part('dataToggle')} data-expanded={tableOpen} variant="text" aria-expanded={tableOpen} aria-controls={tableId} onClick={()=>setTableOpen(!tableOpen)}>{tableOpen?labels.hideData:labels.viewData}</Button></>}>
    <DataRegion busy={busy} {...part('region')} className="xui-chart-region" feedback={<><div {...part('inspection')} className="xui-chart-inspection" role="status" aria-live="polite" aria-atomic="true">{hasData?inspection:null}</div>{hasData&&(status==='error'?failure:busy?<LoadingState layout="inline">{labels.refreshing}</LoadingState>:null)}</>}>
      <div {...part('content')} className="xui-chart-content" data-has-data={hasData}>
        {hasData?children:<div {...part('placeholder')} className="xui-chart-placeholder">{busy?<LoadingState>{labels.loading}</LoadingState>:status==='error'?failure:<EmptyState title={status==='idle'?labels.idle:labels.empty} align="center"/>}</div>}
      </div>
    </DataRegion>
    <div id={tableId} hidden={!tableOpen} {...part('dataTable')} className="xui-chart-data">{tableOpen&&<DataTable columnSizing={columnSizing} label={`${title} — ${labels.viewData}`} rows={rows} rowKey={row=>row.id} columns={columns} status={status} emptyState={<EmptyState title={labels.empty} align="center"/>} errorState={failure} layout="natural"/>}</div>
  </Card>);
}
