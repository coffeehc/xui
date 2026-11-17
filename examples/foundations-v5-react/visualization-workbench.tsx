import * as React from 'react';
import {Stack,Grid,Toolbar,ThemeScope,compileComponentTheme,PageHeader} from '@coffeehc/xui-react/layout';
import {Chart,AreaChart,DotChart,DonutChart,ScatterChart,CandlestickChart} from '@coffeehc/xui-react/chart';
import {Checkbox} from '@coffeehc/xui-react/forms';
import {Button} from '@coffeehc/xui-react/button';
const categories=[{id:'a',label:'第一期'},{id:'b',label:'第二期'},{id:'c',label:'第三期'}];
const series=[{id:'observed',label:'实际',values:[0,8,5]},{id:'expected',label:'参考',values:[3,null,7]}];
const css=compileComponentTheme('specialty',[{component:'chart',part:'point',state:'active',style:{color:'var(--action-primary)'}},{component:'chart',part:'dataToggle',state:'expanded',style:{fontWeight:'var(--font-weight-heading)'}}]);
export function VisualizationWorkbench(){
 const [legend,setLegend]=React.useState(true),[table,setTable]=React.useState(false),[accept,setAccept]=React.useState(true),[refresh,setRefresh]=React.useState(false);
 const data=series.map(item=>({...item,values:item.values.map(value=>value===null?null:value+(refresh?2:0))}));
 return <><style>{css}</style><ThemeScope name="specialty"><Stack paddingInline="section" paddingBlock="section"><PageHeader title="图表记录分析"/><Toolbar><Checkbox label="显示图例" checked={legend} onChange={event=>setLegend(event.target.checked)}/><Checkbox label="接受数据表切换" checked={accept} onChange={event=>setAccept(event.target.checked)}/><Button onClick={()=>setRefresh(value=>!value)}>更新数值</Button></Toolbar><Chart title="同一记录的实际与参考" categories={categories} series={[{...data[0],mark:'bar'},{...data[1],mark:'line'}]} showLegend={legend} dataView={table} onDataViewChange={next=>{if(accept)setTable(next);}}/><Grid minItemWidth="calc(var(--chart-min-inline-size) + var(--card-padding) * 2)" gap="content"><AreaChart title="面积与缺失值" categories={categories} series={data}/><DotChart title="分类点" categories={categories} series={data}/><DonutChart title="记录分布" slices={[{id:'open',label:'开放',value:8},{id:'closed',label:'完成',value:2}]}/><ScatterChart title="数值关系" series={[{id:'sample',label:'测量',points:[{id:'one',x:1,y:2},{id:'two',x:4,y:3},{id:'three',x:8,y:0}]}]}/><CandlestickChart title="开高低收" candles={[{id:'one',x:1,label:'第一期',open:3,high:7,low:1,close:5},{id:'two',x:2,label:'第二期',open:5,high:6,low:2,close:3}]}/></Grid></Stack></ThemeScope></>;
}
