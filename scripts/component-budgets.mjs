import {build} from 'esbuild';
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {contributingInputs} from './bundle-graph.mjs';

const optionalDependency=/\/node_modules\/(qrcode|jsbarcode|diff|react-markdown|remark-gfm|d3(?:-[^/]+)?)\//;
const cases=[
  {name:'QRCode',entries:['','machine-code','qr-code'],gzip:14*1024,allowed:['qrcode']},
  {name:'Barcode',entries:['','machine-code','barcode'],gzip:18*1024,allowed:['jsbarcode']},
  {name:'FormRepeater',entries:['','dynamic-form','form-repeater'],gzip:10*1024,allowed:[],native:true},
  {name:'KeyValueEditor',entries:['','dynamic-form','key-value-editor'],gzip:12*1024,allowed:[],native:true},
  {name:'JsonEditor',entries:['','dynamic-form','json-editor'],gzip:13*1024,allowed:[],native:true},
  {name:'Kanban',entries:['','work-queue','kanban'],gzip:7*1024,allowed:[],native:true},
  {name:'NotificationCenter',entries:['','work-queue','notification-center'],gzip:50*1024,rootGzip:53*1024,allowed:[]},
  {name:'DiffViewer',entries:['','diff-viewer'],gzip:8*1024,allowed:['diff'],native:true},
];

/** 从独立安装包同时验根入口、既有分组与细入口，防止新增组件污染其他消费路径。 */
export async function measureComponentBudgets(cwd){
  const results=[];
  for(const contract of cases)for(const entry of contract.entries){
    const result=await build({stdin:{contents:`import {${contract.name}} from '@coffeehc/xui-react${entry?'/'+entry:''}';window.xuiComponent=${contract.name};`,resolveDir:cwd,sourcefile:'component-only.js'},
      preserveSymlinks:true,bundle:true,format:'esm',minify:true,write:false,metafile:true,platform:'browser',target:'es2022',logLevel:'silent',define:{'process.env.NODE_ENV':'"production"'}});
    const contributing=contributingInputs(result.metafile.outputs),label=`${contract.name} from ${entry||'root'}`;
    const dependencies=[...new Set(contributing.flatMap(({path})=>optionalDependency.exec(path)?.[1]??[]))].sort();
    assert.deepEqual(dependencies,[...contract.allowed].sort(),`${label}: unrelated optional dependency or missing encoder`);
    if(contract.native)assert(!contributing.some(({path})=>/\/@base-ui\/react\/(?:esm\/)?(?:select|popover|dialog|menu)\//.test(path)),`${label}: native controls retained popup dependencies`);
    const bytes=result.outputFiles[0].contents,gzip=gzipSync(bytes).length,budgetGzip=!entry&&contract.rootGzip?contract.rootGzip:contract.gzip;
    assert(gzip<=budgetGzip,`${label}: gzip budget ${gzip}/${budgetGzip}`);
    results.push({component:contract.name,entry:entry||'root',minified:bytes.length,gzip,budgetGzip,optionalDependencies:dependencies});
  }
  return results;
}
