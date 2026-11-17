import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import ts from 'typescript';

const root=fileURLToPath(new URL('../',import.meta.url));
/** Read actual manifests and declarations; never maintain a second list of exports. */
export async function collectPublicAPI({symbols=true,root:packageRoot=root,files}={}){
  const read=files?async path=>{const bytes=files.get(path);if(bytes===undefined)throw Error(`Missing packaged file: ${path}`);return bytes.toString('utf8');}:path=>readFile(path,'utf8');
  const entries=[];
  for(const directory of ['theme','runtime','ui-react']){
    const manifest=JSON.parse(await read(resolve(packageRoot,'packages',directory,'package.json')));
    for(const [entry,value] of Object.entries(manifest.exports)){
      const target=typeof value==='string'?value:value.import;
      entries.push({package:manifest.name,entry,specifier:manifest.name+(entry==='.'?'':entry.slice(1)),directory,target,types:typeof value==='object'?value.types:null,kind:target.endsWith('.css')?'css':target.endsWith('.json')?'json':entry==='./init.js'?'classic':'esm'});
    }
  }
  if(symbols){
    const roots=entries.filter(entry=>entry.types).map(entry=>resolve(packageRoot,'packages',entry.directory,entry.types));
    const options={target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,skipLibCheck:true,
      ...(files?{paths:Object.fromEntries(entries.filter(entry=>entry.types).map(entry=>[entry.specifier,[resolve(packageRoot,'packages',entry.directory,entry.types)]]))}:{})};
    const host=files?packagedCompilerHost(options,packageRoot,files):undefined;
    const program=ts.createProgram(roots,options,host),checker=program.getTypeChecker();
    for(const entry of entries.filter(entry=>entry.types)){
      const source=program.getSourceFile(resolve(packageRoot,'packages',entry.directory,entry.types));
      if(!source)throw Error(`Missing built declarations: ${entry.specifier}`);
      const module=checker.getSymbolAtLocation(source);if(!module)throw Error(`Invalid module declarations: ${entry.specifier}`);
      const exports=checker.getExportsOfModule(module);
      entry.symbols=exports.map(symbol=>symbol.getName()).sort();
      // An explicitly type-only re-export stays type-only even when its target
      // merges a type and a value (e.g. the RouteService singleton contract).
      entry.values=exports.filter(symbol=>!symbol.declarations?.every(declaration=>ts.isExportSpecifier(declaration)&&(declaration.isTypeOnly||declaration.parent.parent.isTypeOnly))&&(((symbol.flags&ts.SymbolFlags.Alias)?checker.getAliasedSymbol(symbol):symbol).flags&ts.SymbolFlags.Value)).map(symbol=>symbol.getName()).sort();
    }
  }
  return entries;
}

/** 声明从已验 tarball 的内存映射读取；工具自身的 TypeScript 标准库仍使用正常依赖。 */
function packagedCompilerHost(options,packageRoot,files){
  const host=ts.createCompilerHost(options),originalRead=host.readFile,originalExists=host.fileExists,originalDirectory=host.directoryExists;
  const directories=new Set();for(const path of files.keys()){let current=resolve(path,'..');while(current.startsWith(packageRoot)){directories.add(current);const parent=resolve(current,'..');if(parent===current)break;current=parent;}}
  const packaged=path=>path===packageRoot||path.startsWith(packageRoot+'/');
  const dependency=path=>!packaged(path)&&path.split(/[\\/]/).includes('node_modules');
  host.readFile=path=>files.has(path)?files.get(path).toString('utf8'):dependency(path)?originalRead(path):undefined;
  host.fileExists=path=>files.has(path)||dependency(path)&&originalExists(path);
  host.directoryExists=path=>directories.has(path)||dependency(path)&&!!originalDirectory?.(path);
  host.getSourceFile=(path,languageVersion)=>{const text=host.readFile(path);if(text===undefined)return undefined;return ts.createSourceFile(path,text,languageVersion,true);};
  return host;
}

export async function checkPublicEntryIndex(source){
  const entries=await collectPublicAPI({symbols:false}),actual=entries.map(entry=>entry.specifier).sort(),documented=Array.from(source.matchAll(/<!-- public-entry: ([^\s]+) -->/g),match=>match[1]).sort();
  if(JSON.stringify(actual)!==JSON.stringify(documented))throw Error('PUBLIC_API.md must map every current manifest export exactly once');
  return actual.length;
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const entries=await collectPublicAPI();await mkdir(resolve(root,'.artifacts'),{recursive:true});
  await writeFile(resolve(root,'.artifacts/public-api.json'),JSON.stringify({entries},null,2)+'\n');
  console.log(`${entries.length} public entries recorded from manifests and built declarations.`);
}
