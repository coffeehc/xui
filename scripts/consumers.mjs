import { mkdir, readFile, writeFile as writeBytes, symlink, lstat, realpath, readdir, rm, rename } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { resolve, relative, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import {packForConsumer} from './pack-for-consumer.mjs';
import { build as bundle } from 'esbuild';
import assert from 'node:assert/strict';
import { extract } from './tokens.mjs';
import { gzipSync } from 'node:zlib';
import { collectPublicAPI } from './public-api.mjs';
import { sourceGeneration } from './source-generation.mjs';
import {measurePasswordStrength} from './password-strength-budget.mjs';
import {measureComponentBudgets} from './component-budgets.mjs';
import {initialOutputs,contributingInputs} from './bundle-graph.mjs';
// Consumer sources reference the current main checkout; only package installs and
// compiler output live in this cache. Never create a second source generation.
const build=options=>bundle({...options,preserveSymlinks:true});
const optionalEditorModule=/(?:^|\/)node_modules\/(?:lexical|@lexical\/|@codemirror\/|@lezer\/)/;
function denyOptionalEditorEngines(){
    return {name:'deny-optional-editor-engines',setup(build){
        build.onResolve({filter:/^(?:lexical|@lexical\/|@codemirror\/|@lezer\/)/},args=>({errors:[{text:`Unexpected optional editor engine in initial graph: ${args.path}`}]}));
    }};
}
function assertNoOptionalEditorEngines(paths,label){
    const found=paths.find(path=>optionalEditorModule.test(path.replaceAll('\\','/')));
    assert.equal(found,undefined,`${label} includes an optional editor engine: ${found}`);
}
function installedPackagePath(path,name){return path.replaceAll('\\','/').endsWith(`/node_modules/${name}`);}
function containsPackageInput(path,name){return path.replaceAll('\\','/').includes(`/node_modules/${name}/`);}
const consumerSources=new Map();
async function copyFile(source,target){
    await mkdir(dirname(target),{recursive:true});
    await rm(target,{force:true});
    const original=resolve(source);
    if(original.startsWith(resolve('examples')+'/')||original.startsWith(resolve('tests')+'/'))consumerSources.set(original,await sha256(original));
    await symlink(original,target);
}
async function cp(source,target){
    await mkdir(target,{recursive:true});
    for(const entry of await readdir(source,{withFileTypes:true})){
        const from=resolve(source,entry.name),to=resolve(target,entry.name);
        if(entry.isDirectory())await cp(from,to);else await copyFile(from,to);
    }
}
async function writeFile(target,...args){
    // Generated entries may replace a linked template, never write through it.
    const existing=await lstat(target).catch(error=>{if(error.code!=='ENOENT')throw error;});
    if(existing?.isSymbolicLink())await rm(target);
    return writeBytes(target,...args);
}
const root = process.cwd(), archives = resolve('.artifacts');
await mkdir(archives, { recursive: true });
await rm(`${archives}/consumer-validation.json`,{force:true});
const generation=(await sourceGeneration(root)).sourceSha256;
for(const directory of ['theme','runtime','ui-react'])assert.equal(JSON.parse(await readFile(`packages/${directory}/dist/build.json`)).sourceSha256,generation,'Run pnpm build before validating consumers');
const sha256=file=>readFile(file).then(bytes=>createHash('sha256').update(bytes).digest('hex'));
const tarballs = [];
const packedPackages=[];
for (const pkg of ['theme', 'runtime', 'ui-react']) {
    const info = await packForConsumer(pkg, archives);
    assert(info.files.every(file => !file.path.startsWith('src/')), 'Packed source unexpectedly');
    tarballs.push(resolve(archives, info.filename));
    packedPackages.push({name:info.name,version:info.version,path:info.filename,sha256:await sha256(resolve(archives,info.filename))});
}
const config = JSON.parse(await readFile('package.json', 'utf8'));
const publicAPI = await collectPublicAPI();
const uiReactManifest=JSON.parse(await readFile('packages/ui-react/package.json','utf8'));
const optionalEditorPeerNames=Object.entries(uiReactManifest.peerDependenciesMeta??{}).filter(([name,meta])=>meta.optional===true&&/^(?:lexical|@lexical\/|@codemirror\/|@lezer\/)/.test(name)).map(([name])=>name).sort();
assert(optionalEditorPeerNames.length>0,'The specialty editor peers must be marked optional');
for(const name of optionalEditorPeerNames)assert.equal(uiReactManifest.peerDependencies[name],config.devDependencies[name],`${name} must use the workspace-pinned optional peer version`);
assert(optionalEditorPeerNames.includes('lexical')&&optionalEditorPeerNames.some(name=>name.startsWith('@lexical/'))&&optionalEditorPeerNames.some(name=>name.startsWith('@codemirror/')),'Optional editor peer metadata must cover Lexical and CodeMirror');
const uiRoot=publicAPI.find(entry=>entry.package==='@coffeehc/xui-react'&&entry.entry==='.'),labEntry=publicAPI.find(entry=>entry.package==='@coffeehc/xui-react'&&entry.entry==='./lab');
assert(uiRoot&&labEntry,'The ui-react root and lab public entries are required');
const editorOnlyNames=['RichTextEditor','RichTextView','RichTextSerializationOptions','createRichTextState','markdownToRichTextState','richTextStateToMarkdown','richTextPlainText','CodeEditor'];
assert(!uiRoot.symbols.some(name=>editorOnlyNames.includes(name)),'Editor-engine APIs must stay out of the ui-react root entry');
assert(!labEntry.symbols.includes('CodeEditor'),'The lab entry must remain independent from CodeEditor');
for(const path of ['./richtext','./richtext-view','./richtext-markdown','./code-editor','./emoji-picker','./comments','./schedule','./log-stream','./lab'])assert(Object.hasOwn(uiReactManifest.exports,path),`Missing specialty entry ${path}`);
const runtimeManifest = JSON.parse(await readFile('packages/runtime/package.json', 'utf8'));
const runtimeEntryPattern = /(?:^|\/)(?:dom|[^/]*-dom|menu-layout|navigation-presentation|overflow-text|select-control|textarea|widgets-dom|internal)(?:\.js)?$/;
assert(!Object.keys(runtimeManifest.exports).some(entry => runtimeEntryPattern.test(entry)), 'Runtime manifest still exposes a removed UI entry');
assert(!Object.keys(runtimeManifest.peerDependencies ?? {}).some(name => /^(?:react|react-dom)(?:$|\/)/.test(name)), 'React must remain a ui-react-only peer');
assert(!Object.keys(runtimeManifest.dependencies ?? {}).some(name => /^(?:react|react-dom)(?:$|\/)/.test(name)), 'Runtime must not depend on React');
const runtimeRoot = publicAPI.find(entry => entry.package === '@coffeehc/xui-runtime' && entry.entry === '.');
assert(runtimeRoot, 'Runtime root public entry is missing');
assert(!runtimeRoot.symbols.some(name => ['Button','Card','Dialog','Field','Input','Textarea','SimpleSelect','Calendar','DateTimePicker','NavigationMenu','MenuLayout','OverflowText'].includes(name)), 'Runtime root still exports React UI components');
const runtimeDistFiles = await readdir('packages/runtime/dist');
const removedUiFiles = runtimeDistFiles.filter(file => /^(?:dom|[^/]*-dom|dialog-layout|menu-layout|navigation-presentation|overflow-text|select-control|textarea|widgets|dom-id)\.(?:js|d\.ts)$/.test(file));
assert.deepEqual(removedUiFiles, [], 'Runtime dist still contains deleted native UI bundles');
assert(runtimeRoot.symbols.includes('createCalendarModel') && runtimeRoot.symbols.includes('createDateTimeModel'), 'Pure TypeScript runtime models were removed with the UI');
assert(!runtimeRoot.symbols.includes('isDataTableRowEvent'), 'The DOM-backed row event filter belongs to the React package, not the pure runtime');
await writeFile(`${archives}/public-api.json`, JSON.stringify({ entries: publicAPI }, null, 2) + '\n');
// Critical + floating CSS: danger added 56 gzip bytes above the 16 KiB baseline.
// Public form/feedback composition adds 240 more; keep the bounded allowances
// of 128 bytes for danger and 256 bytes for the new layout (16,768 total).
// DESIGN 0.18 adds the shared Card frame and PageHeader metadata slots.
// Allow 256 additional gzip bytes for this feature; keep JS/button budgets unchanged.
// React 1.0 replaces the native Select controller with the public Base UI Select.
// Raise the previous 128 KiB cap by 4 KiB to 132 KiB; the measured total remains gated.
// 1.2 adds public Card regions/equal tracks, content-width Tabs and Icon states.
// The formal consumer measured 18,276 gzip bytes (+488 from 1.1.3); bound this
// compatible presentation release to 18 KiB, without changing JS/Button limits.
// 2.0's foundation now explicitly boots the shared HTTP/auth/config/History/i18n/menu
// infrastructure and uses the new semantic Controllers: 152,143 gzip bytes vs the
// previous 133,849. Bound that expanded entry to 150 KiB (+18 KiB), while keeping
// CSS/Button budgets and independently gating narrow service imports below.
// 2.0.1 login V3 adds derived tokens and the external brand layout: after
// removing its redundant wrapper, CSS was 18,485 bytes (+67 from 2.0.0). Allow
// a bounded 128-byte increment; JS, Button and narrow-service limits are unchanged.
// 3.0 Toast adds its public content/actions slots and a viewport-height token.
// The formal install measured 18,604 vs the prior 18,560 cap; bound this
// feature to another 128 bytes. JS/Button/narrow service caps remain unchanged.
// 4.0 Upload composes existing tokens into picker/file/progress/actions regions.
// The same minified CSS probe measures 19,295 gzip bytes (+691 vs 3.0's 18,604).
// Bound this feature to +768 bytes; retain the JS/Button/narrow-service caps.
// 4.2.13 ships six paired palette recipes in the shared CSS. Bound the new
// CSS-only choice to another 1536 bytes; do not loosen JS/Button/service caps.
// 4.2.16 adds the optional sidebar reveal layer and its interaction grace token.
// After removing redundant compact footer geometry, the CSS-only probe is 21,026
// gzip bytes (+34 from the prior cap); bound this feature to +64 bytes.
// JS/Button/narrow-service caps remain unchanged.
// 4.2.17 text actions use existing tokens in the two independently shipped CSS
// entries. The CSS probe is 21,115 gzip bytes (+59 from the prior cap);
// allow a bounded 128-byte feature increment, without changing JS/Button caps.
// 4.2.19 adds the Toast three-column/status-slot recipe and two derived tokens.
// The standalone style probe grows 407 gzip bytes including narrow reflow; bound to +512.
// JS, Button and narrow-service caps remain unchanged.
// 4.2.20 query width/tracks and scrollport feedback have a bounded +256-byte
// allowance above the prior cap. JS, Button and narrow-service caps stay fixed.
// 4.2.21 adds the compact initials recipe and nine shared chart geometry tokens.
// The isolated critical.css probe grew 137 gzip bytes; allow a bounded +256.
// Chart drawing CSS remains optional and is gated separately from critical CSS.
// 4.2.23 adds four presentation defaults and validation to the shared config.
// Clipboard's standalone probe grows from 4,075 to 4,556 gzip bytes (+481).
// Bound that JSON/schema cost to +512; unrelated-service and UI exclusions stay gated.
// 4.2.30 adds footer metadata compression, its minimum readable track and scroll
// chaining specificity. The formal CSS grows 22,242 -> 22,299 gzip bytes (+57);
// bound the feature to +64 bytes, retaining every JS/Button/service limit.
// 4.2.32 separates circular paint/focus from the original icon target in every state.
// The final CSS probe grows from 22,325 to 22,462 gzip bytes (+137). Use
// the previous 11-byte headroom and a bounded +128-byte allowance; retain JS/Button/service caps.
// 4.2.33 preserves icon geometry inside toolbar/footer slots and inset focus scopes.
// The CSS probe grows 22,462 -> 22,552 gzip bytes (+90), including a bounded
// footer track for large icon targets. Add +128 bytes; every other cap stays fixed.
// 4.2.34 adds scoped column tracks, overflow and cell-action constraints (+about 60 gzip bytes).
// Bound the feature to +64 bytes; retain all JavaScript, Button and service caps.
// 4.2.37 centralizes circular icon backgrounds, a shared default diameter, and
// contained InputGroup paint. The formal probe grows 22,629 -> 22,931 gzip bytes
// (+302); allow a bounded +320 bytes, including the mobile full-row exception.
// Every JavaScript, Button, service and chart cap remains unchanged.
// Breadcrumb named parts add 118 gzip bytes (23,234 total); bound this increment to +128.
// Candidate shared progress/meter geometry: probe 23,116 gzip bytes; bound growth to +64.
// Full Breadcrumbs now includes the optional public overflow menu. Esbuild also
// retains shared Base UI selector initialization in non-split consumers (+4 KiB
// measured); bound the expanded public navigation entry to +8 KiB. Keep the
// Button-only, narrow-service and chart CSS limits unchanged.
// D3's pure calculation modules add about 12.5 KiB to the chart example.
// Only its optional JS cap gains 8 KiB; foundation, Button, services and CSS keep their caps.
// Optional chart motion/path reveal adds a bounded 2 KiB; foundation/Button/service budgets stay unchanged.
// 4.2.47 adds the shared language tools and two JSON preference options.
// Installed probes: CSS 23,265 -> 23,322 gzip; theme service 4,581 -> 4,655.
// Allow only +64 bytes in each affected cap; retain Button, initial JS and chart caps.
// 字段标签操作区和候选反馈使用原预算余量，并仅为基础及图表组合各增加 64 字节 CSS 额度；JavaScript 预算保持。
// 列对齐与截断补齐共享表格呈现，基础及图表组合各增加 128 字节 CSS 额度；JS 预算不变。
// 反馈槽与局部尺寸、状态点基础样式及页码呈现实测增加约 225 gzip 字节；仅为基础及图表组合各增加 256 字节 CSS 额度。
// 选择器公共部件与尺寸作用域使图表共享壳增加约 240 gzip 字节，保留依赖门禁，仅增加 128 字节额度。
// D3 核心消费使图表 JS 从 172,198 增至 173,485 gzip 字节（+1,287），仅将该项额度从 172,288 调至 173,568（+1,280）。
// 图表 CSS 从 25,010 增至 25,148（+138），额度仅从 25,024 调至 25,152（+128）；基础 critical CSS 从约 24,192 增至 24,237（+45），额度调至 24,256（+64）。
const performance = { budgets: { buttonMinified: 65536, buttonGzip: 16384, criticalCssGzip: 24256, reactInitialJsGzip: 161792, narrowServiceGzip: 4672,chartCssGzip:25152,chartJsGzip:173568 }, button: [], services: [], consumers: [] };
await mkdir('.consumers', { recursive: true });
// Recreate one generated cache so npm cannot reuse a stale same-version tarball.
const runDirectory = resolve('.consumers/current');
await rm(runDirectory,{recursive:true,force:true});
await mkdir(runDirectory,{recursive:true});
await writeFile('.consumers/latest.json', JSON.stringify({ runDirectory }, null, 2));
{
    const kind = "react";
    const cwd = resolve(runDirectory, kind);
    await mkdir(cwd, { recursive: true });
    const dependencies = Object.fromEntries(tarballs.slice(0, 3).map((file, index) => [['@coffeehc/xui-theme', '@coffeehc/xui-runtime', '@coffeehc/xui-react'][index], `file:${file}`]));
    for (const name of ['react', 'react-dom', '@base-ui/react', '@types/react', '@types/react-dom'])
        dependencies[name] = config.devDependencies[name];
    await writeFile(`${cwd}/package.json`, JSON.stringify({ name: `xui-${kind}-consumer`, private: true, type: 'module', dependencies }, null, 2));
    // npm installs real packed files in a standalone directory, never workspace aliases.
    // Keep this generated cache under xui's ownership; shared /tmp cache entries
    // may disappear while another install is consuming their content index.
    execFileSync('npm', ['install', '--no-audit', '--no-fund', '--ignore-scripts', '--cache', resolve('.consumers/npm-cache')], { cwd, stdio: 'inherit' });
    let standardInstallListing='';
    try{standardInstallListing=execFileSync('npm',['ls','--all','--parseable'],{cwd,encoding:'utf8'});}
    catch(error){if(error.stdout)standardInstallListing=String(error.stdout);else throw error;}
    const standardInstallPaths=standardInstallListing.trim().split(/\r?\n/);
    const autoInstalledOptionalPeers=optionalEditorPeerNames.filter(name=>standardInstallPaths.some(path=>installedPackagePath(path,name)));
    assert.deepEqual(autoInstalledOptionalPeers,[],'The standard React consumer must not auto-install optional editor peers');
    const isolatedEntries=[];
    for(const [specifier,label] of [['@coffeehc/xui-react','ui-react root'],['@coffeehc/xui-react/button','Button entry'],['@coffeehc/xui-react/lab','lab entry']]){
        const result=await build({stdin:{contents:`import * as Entry from '${specifier}';globalThis.xuiEntry=Entry;`,resolveDir:cwd,sourcefile:'editor-free-entry.mjs'},bundle:true,write:false,format:'esm',platform:'browser',target:'es2022',metafile:true,plugins:[denyOptionalEditorEngines()]});
        assert(Object.keys(result.metafile.inputs).every(file=>resolve(file).startsWith(`${cwd}/`)),`${label} escaped its standard standalone install`);
        const contributing=contributingInputs(result.metafile.outputs);
        assertNoOptionalEditorEngines(contributing.map(input=>input.path),label);
        isolatedEntries.push({specifier,inputs:contributing.map(input=>input.path.replace(cwd+'/',''))});
    }
    const dependenciesWithOptionalPeers={...dependencies};
    for(const name of optionalEditorPeerNames)dependenciesWithOptionalPeers[name]=config.devDependencies[name];
    assert(config.devDependencies['@codemirror/lang-json'],'The writing demo requires a workspace-pinned JSON language extension');
    dependenciesWithOptionalPeers['@codemirror/lang-json']=config.devDependencies['@codemirror/lang-json'];
    await writeFile(`${cwd}/package.json`,JSON.stringify({name:`xui-${kind}-consumer`,private:true,type:'module',dependencies:dependenciesWithOptionalPeers},null,2));
    execFileSync('npm', ['install', '--no-audit', '--no-fund', '--ignore-scripts', '--cache', resolve('.consumers/npm-cache')], { cwd, stdio: 'inherit' });
    performance.optionalEditorEngines={optionalPeerNames:optionalEditorPeerNames,standardInstallMissingOptionalPeers:autoInstalledOptionalPeers,standardInstallEntries:isolatedEntries,isolatedEntries:[]};
    await cp(`examples/${kind}`, cwd, { recursive: true });
    await mkdir(`${cwd}/shared`,{recursive:true});
    await copyFile('examples/shared/bootstrap-browser.ts',`${cwd}/shared/bootstrap-browser.ts`);
    await copyFile('examples/shared/demo-preferences.ts',`${cwd}/shared/demo-preferences.ts`);
    await copyFile('tests/fixtures/controller-modes.tsx',`${cwd}/controller-modes.tsx`);
    await copyFile('tests/fixtures/breadcrumb-carousel-types.tsx',`${cwd}/breadcrumb-carousel-types.tsx`);
    await copyFile('tests/fixtures/controlled-render.tsx',`${cwd}/controlled-render.tsx`);
    await copyFile('tests/fixtures/admin-setup-form-types.tsx',`${cwd}/admin-setup-form-types.tsx`);
    await copyFile('tests/fixtures/toast-types.tsx',`${cwd}/toast-types.tsx`);
    await copyFile('tests/fixtures/upload-types.tsx',`${cwd}/upload-types.tsx`);
    await copyFile('tests/fixtures/data-table-types.tsx',`${cwd}/data-table-types.tsx`);
    await copyFile('tests/fixtures/password-change-types.tsx',`${cwd}/password-change-types.tsx`);
    execFileSync('node',[resolve('node_modules/typescript/bin/tsc'),'--preserveSymlinks','--noEmit','--strict','--skipLibCheck','--module','esnext','--moduleResolution','bundler','--jsx','react-jsx','--target','es2022','breadcrumb-carousel-types.tsx','controller-modes.tsx','controlled-render.tsx','admin-setup-form-types.tsx','toast-types.tsx','upload-types.tsx','data-table-types.tsx','password-change-types.tsx'],{cwd,stdio:'inherit'});
    await copyFile('examples/shared/layout.css', `${cwd}/layout.css`);
    await writeFile(`${cwd}/product.css`, extract(await readFile('docs/DESIGN.md', 'utf8'), 'design-product-css'));
    const require = createRequire(`${cwd}/package.json`);
    {
        const source = resolve(cwd, 'model-profile'), output = resolve('dist/model-profile-react');
        assert.equal(await readFile(resolve(cwd, 'node_modules/@coffeehc/xui-react/model-profile/README.md'), 'utf8'), await readFile('packages/ui-react/model-profile/README.md', 'utf8'), 'Model profile README missing or stale in installed package');
        await cp('examples/model-profile-react', source);
        const result = await build({entryPoints: [`${source}/app.tsx`], outdir: output, bundle: true, format: 'esm', platform: 'browser', target: 'es2022', jsx: 'automatic', minify: true, metafile: true, define: {'process.env.NODE_ENV': '"production"'}});
        assert(Object.keys(result.metafile.inputs).every(file => resolve(file).startsWith(`${cwd}/`)), 'Model profile escaped standalone install');
        assert(!Object.keys(result.metafile.inputs).some(file => file.endsWith('.css') && !file.includes('/@coffeehc/xui-theme/')), 'Model profile requires private CSS');
        await copyFile(`${source}/index.html`, `${output}/index.html`);
        await copyFile(require.resolve('@coffeehc/xui-runtime/init.js'), `${output}/theme-init.js`);
        await writeFile(`${output}/metafile.json`, JSON.stringify(result.metafile, null, 2));
        await copyFile('tests/fixtures/model-profile-policy-types.tsx', `${cwd}/model-profile-policy-types.tsx`);
        execFileSync('node', [resolve('node_modules/typescript/bin/tsc'), '--preserveSymlinks', '--noEmit', '--strict', '--skipLibCheck', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', '--jsx', 'react-jsx', 'model-profile/app.tsx', 'model-profile-policy-types.tsx'], {cwd, stdio: 'inherit'});
    }

    {
        for(const name of ['pages','components']){
        const source=resolve(cwd,name),output=resolve(`dist/${name}-react`);
        await cp(`examples/${name}-react`,source);
        const result=await build({entryPoints:[`${source}/app.tsx`],outdir:output,bundle:true,splitting:name==='components',chunkNames:'chunks/[name]-[hash]',format:'esm',platform:'browser',target:'es2022',jsx:'automatic',minify:true,metafile:true,define:{'process.env.NODE_ENV':'"production"'}});
        assert(Object.keys(result.metafile.inputs).every(file=>resolve(file).startsWith(`${cwd}/`)),'Page gallery escaped standalone install');
        if(name==='components'){
          const outputs=new Map(Object.entries(result.metafile.outputs).map(([path,value])=>[resolve(path),value])),initial=new Set();
          const visit=path=>{path=resolve(path);if(initial.has(path))return;initial.add(path);for(const item of outputs.get(path)?.imports??[])if(!item.external&&item.kind==='import-statement')visit(item.path);};
          visit(output+'/app.js');
          const initialD3=[...initial].flatMap(path=>Object.entries(outputs.get(path)?.inputs??{}).filter(([file,value])=>value.bytesInOutput>0&&/\/node_modules\/d3(?:-[^/]+)?\//.test(file)));
          assert.equal(initialD3.length,0,'The gallery eagerly loads the optional D3 chart kernel');
          const charts=[...outputs].filter(([,value])=>Object.entries(value.inputs).some(([file,input])=>file.endsWith('/components/charts.tsx')&&input.bytesInOutput>0));
          assert.equal(charts.length,1,'Gallery chart demo must be an independent optional module');
          performance.componentCharts={initialD3Bytes:0,optionalChunk:relative(output,charts[0][0])};
        }
        await copyFile(`${source}/index.html`,`${output}/index.html`);
        await copyFile(require.resolve('@coffeehc/xui-runtime/init.js'),`${output}/theme-init.js`);
        await writeFile(`${output}/metafile.json`,JSON.stringify(result.metafile,null,2));
        execFileSync('node',[resolve('node_modules/typescript/bin/tsc'),'--preserveSymlinks','--noEmit','--strict','--skipLibCheck','--target','es2022','--moduleResolution','bundler','--module','esnext','--jsx','react-jsx',`${name}/app.tsx`],{cwd,stdio:'inherit'});
    }

    }
    for(const [entry,symbol] of [['clipboard','getClipboardService'],['theme','getThemeService'],['i18n','getI18nService'],['menu-service','getMenuService']]){
        const service=await build({stdin:{contents:`import {${symbol}} from '@coffeehc/xui-runtime/${entry}';window.xuiService=${symbol};`,resolveDir:cwd,sourcefile:'service-only.js'},bundle:true,format:'esm',minify:true,write:false,metafile:true,platform:'browser',target:'es2022'});
        const contributing=Object.values(service.metafile.outputs).flatMap(output=>Object.entries(output.inputs).filter(([,data])=>data.bytesInOutput>0).map(([path])=>path));
        assert(contributing.every(file=>resolve(file).startsWith(`${cwd}/`)),'Narrow service escaped its standalone install');
        assertNoOptionalEditorEngines(contributing,`${entry} narrow service graph`);
        assert(!contributing.some(file=>/\/node_modules\/d3(?:-[^/]+)?\//.test(file)),`${entry} eagerly includes the optional D3 kernel`);
        assert(!contributing.some(file=>/\/(?:services-core|http-service|auth-service|download-service)\.js$/.test(file)),`${entry} pulls unrelated service implementations`);
        const bytes=service.outputFiles[0].contents,gzip=gzipSync(bytes).length;
        assert(gzip<=performance.budgets.narrowServiceGzip,`${entry} gzip budget: ${gzip}/${performance.budgets.narrowServiceGzip}`);
        performance.services.push({entry,minified:bytes.length,gzip,contributing:contributing.map(file=>file.replace(cwd+'/',''))});
    }
    for(const [entry,symbol,allowed] of [['bootstrap','bootstrap',['theme-service']],['bootstrap','disposeXuiServices',['theme-service']],['http','HTTPService',['http-service']],['auth','AuthService',['http-service','auth-service']],['download','DownloadService',['http-service','download-service']],['upload','UploadService',['http-service','upload-service']]]){
        const result=await build({stdin:{contents:`import {${symbol}} from '@coffeehc/xui-runtime/${entry}';window.xuiService=${symbol};`,resolveDir:cwd,sourcefile:'progressive-service.js'},bundle:true,format:'esm',minify:true,write:false,metafile:true,platform:'browser',target:'es2022'});
        const contributing=Object.values(result.metafile.outputs).flatMap(output=>Object.entries(output.inputs).filter(([,data])=>data.bytesInOutput>0).map(([path])=>path));
        assertNoOptionalEditorEngines(contributing,`${entry} progressive service graph`);
        for(const implementation of ['http-service','auth-service','theme-service','route-core','i18n-core','menu-service-core','download-service','upload-service'])assert.equal(contributing.some(file=>file.endsWith('/'+implementation+'.js')),allowed.includes(implementation),`${entry} dependency: ${implementation}`);
        const bytes=result.outputFiles[0].contents;performance.services.push({entry,minified:bytes.length,gzip:gzipSync(bytes).length,contributing:contributing.map(file=>file.replace(cwd+'/',''))});
    }
    assert(!String(await realpath(`${cwd}/node_modules/@coffeehc/xui-runtime`)).includes('/packages/'));
    for (const [name, entry] of [['runtime', 'index.js'], ['theme', 'style.css'], ...([['react', 'index.js']])]) {
        const localName = name === 'react' ? 'ui-react' : name;
        assert.equal(await readFile(`${cwd}/node_modules/@coffeehc/xui-${name}/dist/${entry}`, 'utf8'), await readFile(`packages/${localName}/dist/${entry}`, 'utf8'), 'Installed tarball is stale');
    }
    const available = publicAPI, esm = available.filter(entry => entry.kind === 'esm');
    await writeFile(`${cwd}/public-exports.mjs`, esm.map((entry, index) => `import * as Entry${index} from '${entry.specifier}';`).join('\n') + `\nconsole.log(JSON.stringify([${esm.map((entry, index) => `Object.keys(Entry${index}).sort()`).join(',')}]));\n`);
    const runtimeNames = JSON.parse(execFileSync('node', ['public-exports.mjs'], { cwd, encoding: 'utf8' }));
    for (const entry of available) {
        const installed = resolve(cwd, 'node_modules', entry.package, entry.target);
        assert.equal(await readFile(installed, 'utf8'), await readFile(resolve('packages', entry.directory, entry.target), 'utf8'), `Stale public entry ${entry.specifier}`);
        if (entry.types) {
            assert.equal(await readFile(resolve(cwd, 'node_modules', entry.package, entry.types), 'utf8'), await readFile(resolve('packages', entry.directory, entry.types), 'utf8'), `Stale declaration ${entry.specifier}`);
            assert.deepEqual(runtimeNames[esm.indexOf(entry)], entry.values, `Runtime/declaration export drift ${entry.specifier}`);
        }
    }
    const allTypes = esm.map((entry, index) => `import type {${entry.symbols.map((name, n) => `${name} as Entry${index}Symbol${n}`).join(',')}} from '${entry.specifier}';`).join('\n');
    await writeFile(`${cwd}/public-types.ts`, allTypes + '\n');
    execFileSync('node', [`${root}/node_modules/typescript/bin/tsc`, '--preserveSymlinks','--noEmit', '--strict', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', 'public-types.ts'], { cwd, stdio: 'inherit' });
    await writeFile(`${cwd}/public-feedback-types.ts`, [
        "import {type AdminSetupLabels,type AdminSetupCheck,createAdminSetupController} from '@coffeehc/xui-runtime/admin-setup';",
        "import {type TextareaProps} from '@coffeehc/xui-react/forms';",
        "import {type LoginPageConfig,type LoginPageLabels} from '@coffeehc/xui-runtime/auth';",
        "import {type NewPasswordLabels} from '@coffeehc/xui-runtime/password';",
        "const config:LoginPageConfig={productName:'Example',labels:{showPassword:'显示密码',hidePassword:'隐藏密码'}};",
        "const legacyPassword:NewPasswordLabels={} as Omit<NewPasswordLabels,'showPassword'|'hidePassword'>;",
        "const legacyLogin:LoginPageLabels={} as Omit<LoginPageLabels,'showPassword'|'hidePassword'>;const legacySetup:AdminSetupLabels={} as Omit<AdminSetupLabels,'check'|'checking'|'checkError'>;",
        "const onCheck:AdminSetupCheck=({signal})=>signal.aborted?'unconfirmed':'complete';",
        "createAdminSetupController({state:{status:'unconfirmed'},onSubmit:()=> 'unconfirmed',onCheck}).check();",
        "const props:TextareaProps={autoResize:{maxRows:6},rows:2,readOnly:true};",
        "// @ts-expect-error a read cannot authorize another initialization write",
        "const invalidRead:AdminSetupCheck=()=> 'idle';",
        "// @ts-expect-error row caps are numeric",
        "const invalidSize:TextareaProps={autoResize:{maxRows:'six'}};",
        "void [config,legacyPassword,legacyLogin,legacySetup,props,invalidRead,invalidSize];",
    ].join('\n'));
    execFileSync('node', [`${root}/node_modules/typescript/bin/tsc`, '--preserveSymlinks','--noEmit', '--strict', '--skipLibCheck', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', 'public-feedback-types.ts'], { cwd, stdio: 'inherit' });
    await copyFile('tests/fixtures/interface-scale-types.ts', `${cwd}/interface-scale-types.ts`);
    execFileSync('node', [`${root}/node_modules/typescript/bin/tsc`, '--preserveSymlinks','--noEmit', '--strict', '--skipLibCheck', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', 'interface-scale-types.ts'], { cwd, stdio: 'inherit' });
    await copyFile('tests/fixtures/identity-contract.ts', `${cwd}/identity-contract.ts`);
    execFileSync('node', [`${root}/node_modules/typescript/bin/tsc`, '--preserveSymlinks','--noEmit', '--strict', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', 'identity-contract.ts'], { cwd, stdio: 'inherit' });
    const allValues = esm.map((entry, index) => `import * as Entry${index} from '${entry.specifier}';`).concat(available.filter(entry => entry.kind === 'css').map(entry => `import '${entry.specifier}';`)).join('\n') + `\nglobalThis.xuiPublicEntries={${esm.map((entry, index) => `${JSON.stringify(entry.specifier)}:Entry${index}`).join(',')}};`;
    const allEntriesBuild = await build({ stdin: { contents: allValues, resolveDir: cwd, sourcefile: 'public-entries.js' }, outdir: resolve(cwd, 'public-entries'), bundle: true, format: 'esm', platform: 'browser', target: 'es2022', write: false, metafile: true, define: { 'process.env.NODE_ENV': '"production"' } });
    assert(Object.keys(allEntriesBuild.metafile.inputs).every(file => resolve(file).startsWith(`${cwd}/`)), 'All-entry consumer escaped its standalone install');
    for(const [entry,expectedPackages] of [
        ['./richtext',['lexical','@lexical/react']],
        ['./richtext-view',['lexical','@lexical/headless']],
        ['./richtext-markdown',['lexical','@lexical/headless']],
        ['./code-editor',['@codemirror/state','@codemirror/view','@codemirror/commands','@codemirror/language']],
    ]){
        const specifier=`@coffeehc/xui-react${entry.slice(1)}`;
        const result=await build({stdin:{contents:`import * as Entry from '${specifier}';globalThis.xuiEntry=Entry;`,resolveDir:cwd,sourcefile:'specialty-engine-consumer.mjs'},bundle:true,write:false,format:'esm',platform:'browser',target:'es2022',metafile:true});
        assert(Object.keys(result.metafile.inputs).every(file=>resolve(file).startsWith(`${cwd}/`)),`${entry} escaped its standalone install`);
        const contributing=contributingInputs(result.metafile.outputs).map(input=>input.path);
        for(const name of expectedPackages)assert(contributing.some(path=>containsPackageInput(path,name)),`${entry} did not bundle the installed ${name} engine`);
        performance.optionalEditorEngines.isolatedEntries.push({specifier,engines:expectedPackages});
    }
    console.log(`${kind}: every installed public ESM/CSS entry, named type and runtime export checked.`);
    await mkdir(`dist/${kind}`, { recursive: true });
    const result = await build({ entryPoints: [`${cwd}/app.${'tsx'}`], outfile: `dist/${kind}/app.js`, bundle: true, format: 'esm', platform: 'browser', target: 'es2022', jsx: 'automatic', minify: true, metafile: true, define: { 'process.env.NODE_ENV': '"production"' } });
    assert(Object.keys(result.metafile.inputs).every(file => resolve(file).startsWith(`${cwd}/`)), 'Main example escaped its standalone installed packages');
    await copyFile(`${cwd}/index.html`, `dist/${kind}/index.html`);
    await copyFile(require.resolve('@coffeehc/xui-runtime/init.js'), `dist/${kind}/theme-init.js`);
    const initializer = await build({ stdin: { contents: "import '@coffeehc/xui-runtime/init.js';", resolveDir: cwd, sourcefile: 'theme-init-consumer.js' }, bundle: true, format: 'iife', platform: 'browser', target: 'es2022', write: false, metafile: true });
    assert(Object.values(initializer.metafile.outputs).some(output => Object.entries(output.inputs).some(([path, data]) => path.endsWith('/@coffeehc/xui-runtime/dist/init.js') && data.bytesInOutput > 0)), 'Theme initializer was tree-shaken from the packed consumer');
    execFileSync('node', [`${root}/node_modules/typescript/bin/tsc`, '--preserveSymlinks','--noEmit', '--strict', '--skipLibCheck', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', '--jsx', 'react-jsx', 'app.tsx'], { cwd, stdio: 'inherit' });
    const popoverFixture = `popover-boundary.${'tsx'}`;
    await copyFile(`tests/fixtures/${popoverFixture}`, `${cwd}/${popoverFixture}`);
    await copyFile('tests/fixtures/popover-boundary.css', `${cwd}/popover-boundary.css`);
    const popoverOutput = `dist/${kind}/popover-boundary`;
    await mkdir(popoverOutput, { recursive: true });
    const popoverBuild = await build({ entryPoints: [`${cwd}/${popoverFixture}`], outfile: `${popoverOutput}/app.js`, bundle: true, format: 'esm', platform: 'browser', target: 'es2022', jsx: 'automatic', minify: true, metafile: true, define: { 'process.env.NODE_ENV': '"production"' } });
    assert(Object.keys(popoverBuild.metafile.inputs).every(file => resolve(file).startsWith(`${cwd}/`)), 'Popover bounds escaped the standalone tarball install');
    execFileSync('node', [`${root}/node_modules/typescript/bin/tsc`, '--preserveSymlinks','--noEmit', '--strict', '--skipLibCheck', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', '--jsx', 'react-jsx', popoverFixture], { cwd, stdio: 'inherit' });
    await writeFile(`${popoverOutput}/index.html`, '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><script src="../theme-init.js"></script><link rel="stylesheet" href="./app.css"></head><body class="xui"><div id="root"></div><script type="module" src="./app.js"></script></body></html>');
    await writeFile(`${popoverOutput}/metafile.json`, JSON.stringify(popoverBuild.metafile, null, 2));
    const buttonStateFixture = `button-state-contract.${'tsx'}`;
    await copyFile(`tests/fixtures/${buttonStateFixture}`, `${cwd}/${buttonStateFixture}`);
    const buttonStateBuild = await build({ entryPoints: [`${cwd}/${buttonStateFixture}`], outfile: `dist/${kind}/button-state-contract.js`, bundle: true, format: 'esm', platform: 'browser', target: 'es2022', jsx: 'automatic', metafile: true, define: { 'process.env.NODE_ENV': '"production"' } });
    assert(Object.keys(buttonStateBuild.metafile.inputs).every(file => resolve(file).startsWith(`${cwd}/`)), 'Button states escaped the standalone tarball install');
    assert(!Object.keys(buttonStateBuild.metafile.inputs).some(file => file.endsWith('.css') && !file.includes('/@coffeehc/xui-theme/')), 'Button states require private CSS');
    execFileSync('node', [`${root}/node_modules/typescript/bin/tsc`, '--preserveSymlinks','--noEmit', '--strict', '--skipLibCheck', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', '--jsx', 'react-jsx', buttonStateFixture], { cwd, stdio: 'inherit' });
    await writeFile(`dist/${kind}/button-state-contract.html`, '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><script src="./theme-init.js"></script><link rel="stylesheet" href="./button-state-contract.css"></head><body class="xui"><div id="root"></div><script type="module" src="./button-state-contract.js"></script></body></html>');
    await writeFile(`dist/${kind}/button-state-contract-metafile.json`, JSON.stringify(buttonStateBuild.metafile, null, 2));
    const feedbackFixture = `feedback-foundation-contract.${'tsx'}`;
    await copyFile(`tests/fixtures/${feedbackFixture}`, `${cwd}/${feedbackFixture}`);
    const feedbackBuild = await build({ entryPoints: [`${cwd}/${feedbackFixture}`], outfile: `dist/${kind}/feedback-foundation-contract.js`, bundle: true, format: 'esm', platform: 'browser', target: 'es2022', jsx: 'automatic', metafile: true, define: { 'process.env.NODE_ENV': '"production"' } });
    assert(Object.keys(feedbackBuild.metafile.inputs).every(file => resolve(file).startsWith(`${cwd}/`)), 'Feedback foundations escaped the standalone tarball install');
    assert(!Object.keys(feedbackBuild.metafile.inputs).some(file => file.endsWith('.css') && !file.includes('/@coffeehc/xui-theme/')), 'Feedback foundations require private CSS');
    execFileSync('node', [`${root}/node_modules/typescript/bin/tsc`, '--preserveSymlinks','--noEmit', '--strict', '--skipLibCheck', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', '--jsx', 'react-jsx', feedbackFixture], { cwd, stdio: 'inherit' });
    await writeFile(`dist/${kind}/feedback-foundation-contract.html`, '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><script src="./theme-init.js"></script><link rel="stylesheet" href="./feedback-foundation-contract.css"></head><body class="xui"><div id="root"></div><script type="module" src="./feedback-foundation-contract.js"></script></body></html>');
    await writeFile(`dist/${kind}/feedback-foundation-contract-metafile.json`, JSON.stringify(feedbackBuild.metafile, null, 2));
    const mediaFixture = `media-foundation-contract.${'tsx'}`;
    await copyFile(`tests/fixtures/${mediaFixture}`, `${cwd}/${mediaFixture}`);
    const mediaBuild = await build({ entryPoints: [`${cwd}/${mediaFixture}`], outfile: `dist/${kind}/media-foundation-contract.js`, bundle: true, format: 'esm', platform: 'browser', target: 'es2022', jsx: 'automatic', metafile: true, define: { 'process.env.NODE_ENV': '"production"' } });
    assert(Object.keys(mediaBuild.metafile.inputs).every(file => resolve(file).startsWith(`${cwd}/`)), 'Media foundations escaped the standalone tarball install');
    assert(!Object.keys(mediaBuild.metafile.inputs).some(file => file.endsWith('.css') && !file.includes('/@coffeehc/xui-theme/')), 'Media foundations require private CSS');
    execFileSync('node', [`${root}/node_modules/typescript/bin/tsc`, '--preserveSymlinks','--noEmit', '--strict', '--skipLibCheck', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', '--jsx', 'react-jsx', mediaFixture], { cwd, stdio: 'inherit' });
    await writeFile(`dist/${kind}/media-foundation-contract.html`, '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><script src="./theme-init.js"></script><link rel="stylesheet" href="./media-foundation-contract.css"></head><body class="xui"><div id="root"></div><script type="module" src="./media-foundation-contract.js"></script></body></html>');
    await writeFile(`dist/${kind}/media-foundation-contract-metafile.json`, JSON.stringify(mediaBuild.metafile, null, 2));
    const inputFoundationFixture = `input-foundation-contract.${'tsx'}`;
    await copyFile(`tests/fixtures/${inputFoundationFixture}`, `${cwd}/${inputFoundationFixture}`);
    const inputFoundationBuild = await build({ entryPoints: [`${cwd}/${inputFoundationFixture}`], outfile: `dist/${kind}/input-foundation-contract.js`, bundle: true, format: 'esm', platform: 'browser', target: 'es2022', jsx: 'automatic', metafile: true, define: { 'process.env.NODE_ENV': '"production"' } });
    assert(Object.keys(inputFoundationBuild.metafile.inputs).every(file => resolve(file).startsWith(`${cwd}/`)), 'Input foundations escaped the standalone tarball install');
    assert(!Object.keys(inputFoundationBuild.metafile.inputs).some(file => file.endsWith('.css') && !file.includes('/@coffeehc/xui-theme/')), 'Input foundations require private CSS');
    execFileSync('node', [`${root}/node_modules/typescript/bin/tsc`, '--preserveSymlinks','--noEmit', '--strict', '--skipLibCheck', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', '--jsx', 'react-jsx', inputFoundationFixture], { cwd, stdio: 'inherit' });
    await writeFile(`dist/${kind}/input-foundation-contract.html`, '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><script src="./theme-init.js"></script><link rel="stylesheet" href="./input-foundation-contract.css"></head><body class="xui"><div id="root"></div><script type="module" src="./input-foundation-contract.js"></script></body></html>');
    await writeFile(`dist/${kind}/input-foundation-contract-metafile.json`, JSON.stringify(inputFoundationBuild.metafile, null, 2));
    const choiceStateFixture = `choice-state-contract.${'tsx'}`;
    await copyFile(`tests/fixtures/${choiceStateFixture}`, `${cwd}/${choiceStateFixture}`);
    const choiceStateBuild = await build({ entryPoints: [`${cwd}/${choiceStateFixture}`], outfile: `dist/${kind}/choice-state-contract.js`, bundle: true, format: 'esm', platform: 'browser', target: 'es2022', jsx: 'automatic', metafile: true, define: { 'process.env.NODE_ENV': '"production"' } });
    assert(Object.keys(choiceStateBuild.metafile.inputs).every(file => resolve(file).startsWith(`${cwd}/`)), 'Choice states escaped the standalone tarball install');
    assert(!Object.keys(choiceStateBuild.metafile.inputs).some(file => file.endsWith('.css') && !file.includes('/@coffeehc/xui-theme/')), 'Choice states require private CSS');
    execFileSync('node', [`${root}/node_modules/typescript/bin/tsc`, '--preserveSymlinks','--noEmit', '--strict', '--skipLibCheck', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', '--jsx', 'react-jsx', choiceStateFixture], { cwd, stdio: 'inherit' });
    await writeFile(`dist/${kind}/choice-state-contract.html`, '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><script src="./theme-init.js"></script><link rel="stylesheet" href="./choice-state-contract.css"></head><body class="xui"><div id="root"></div><script type="module" src="./choice-state-contract.js"></script></body></html>');
    await writeFile(`dist/${kind}/choice-state-contract-metafile.json`, JSON.stringify(choiceStateBuild.metafile, null, 2));
    {
        const portal = resolve(cwd, 'popover-portal'), portalOutput = resolve('dist/popover-portal-react');
        await cp('examples/popover-portal-react', portal, { recursive: true });
        await copyFile('tests/fixtures/popover-portal-types.tsx', `${cwd}/popover-portal-types.tsx`);
        const portalBuild = await build({ entryPoints: [`${portal}/app.tsx`], outdir: portalOutput, bundle: true, format: 'esm', platform: 'browser', target: 'es2022', jsx: 'automatic', minify: true, metafile: true, define: { 'process.env.NODE_ENV': '"production"' } });
        assert(Object.keys(portalBuild.metafile.inputs).every(file => resolve(file).startsWith(`${cwd}/`)), 'Popover portal escaped its standalone tarball install');
        assert(!Object.keys(portalBuild.metafile.inputs).some(file => file.endsWith('.css') && !file.includes('/@coffeehc/xui-theme/')), 'Popover portal requires private CSS');
        execFileSync('node', [`${root}/node_modules/typescript/bin/tsc`, '--preserveSymlinks','--noEmit', '--strict', '--skipLibCheck', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', '--jsx', 'react-jsx', 'popover-portal-types.tsx', 'popover-portal/app.tsx'], { cwd, stdio: 'inherit' });
        await copyFile(`${portal}/index.html`, `${portalOutput}/index.html`);
        await copyFile(require.resolve('@coffeehc/xui-runtime/init.js'), `${portalOutput}/theme-init.js`);
        await writeFile(`${portalOutput}/metafile.json`, JSON.stringify(portalBuild.metafile, null, 2));
        await copyFile('tests/fixtures/peer-contract.tsx', `${cwd}/peer-contract.tsx`);
        const fixture = await build({ entryPoints: [`${cwd}/peer-contract.tsx`], outfile: 'dist/react/peer-contract.js', bundle: true, format: 'esm', platform: 'browser', target: 'es2022', jsx: 'automatic', metafile: true, define: { 'process.env.NODE_ENV': '"production"' } });
        assert(Object.keys(fixture.metafile.inputs).every(file => resolve(file).startsWith(`${cwd}/`)), 'Peer fixture read outside the packed consumer');
        execFileSync('node', [`${root}/node_modules/typescript/bin/tsc`, '--preserveSymlinks','--noEmit', '--strict', '--skipLibCheck', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', '--jsx', 'react-jsx', 'peer-contract.tsx'], { cwd, stdio: 'inherit' });
        await writeFile('dist/react/peer-contract.html', '<!doctype html><html><head><meta charset="utf-8"><link rel="icon" href="data:,"><link rel="stylesheet" href="./peer-contract.css"></head><body><div id="root"></div><script type="module" src="./peer-contract.js"></script></body></html>');
        await copyFile('tests/fixtures/native-controls-audit.tsx', `${cwd}/native-controls-audit.tsx`);
        const nativeAudit = await build({ entryPoints: [`${cwd}/native-controls-audit.tsx`], outfile: 'dist/react/native-controls-audit.js', bundle: true, format: 'esm', platform: 'browser', target: 'es2022', jsx: 'automatic', metafile: true, define: { 'process.env.NODE_ENV': '"production"' } });
        assert(Object.keys(nativeAudit.metafile.inputs).every(file => resolve(file).startsWith(`${cwd}/`)), 'Native controls audit escaped its packed consumer');
        execFileSync('node', [`${root}/node_modules/typescript/bin/tsc`, '--preserveSymlinks','--noEmit', '--strict', '--skipLibCheck', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', '--jsx', 'react-jsx', 'native-controls-audit.tsx'], { cwd, stdio: 'inherit' });
        await writeFile('dist/react/native-controls-audit.html', '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><script src="./theme-init.js"></script><link rel="stylesheet" href="./native-controls-audit.css"></head><body class="xui"><div id="root"></div><script type="module" src="./native-controls-audit.js"></script></body></html>');
        await copyFile('tests/fixtures/foundation-contract.tsx', `${cwd}/foundation-contract.tsx`);
        const foundationFixture = await build({ entryPoints: [`${cwd}/foundation-contract.tsx`], outfile: 'dist/react/foundation-contract.js', bundle: true, format: 'esm', platform: 'browser', target: 'es2022', jsx: 'automatic', metafile: true, define: { 'process.env.NODE_ENV': '"production"' } });
        assert(Object.keys(foundationFixture.metafile.inputs).every(file => resolve(file).startsWith(`${cwd}/`)), 'Foundation fixture read outside packed consumer');
        execFileSync('node', [`${root}/node_modules/typescript/bin/tsc`, '--preserveSymlinks','--noEmit', '--strict', '--skipLibCheck', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', '--jsx', 'react-jsx', 'foundation-contract.tsx'], { cwd, stdio: 'inherit' });
        await writeFile('dist/react/foundation-contract.html', '<!doctype html><html><head><meta charset="utf-8"><link rel="icon" href="data:,"><link rel="stylesheet" href="./foundation-contract.css"></head><body class="xui"><div id="root"></div><script type="module" src="./foundation-contract.js"></script></body></html>');
        await copyFile('tests/fixtures/nav-contract.tsx', `${cwd}/nav-contract.tsx`);
        const navFixture = await build({ entryPoints: [`${cwd}/nav-contract.tsx`], outfile: 'dist/react/nav-contract.js', bundle: true, format: 'esm', platform: 'browser', target: 'es2022', jsx: 'automatic', metafile: true, define: { 'process.env.NODE_ENV': '"production"' } });
        assert(Object.keys(navFixture.metafile.inputs).every(file => resolve(file).startsWith(`${cwd}/`)), 'Nav fixture read outside packed consumer');
        for (const [name, entry] of [['react', 'navigation.js'], ['theme', 'navigation.css']])
            assert.equal(await readFile(`${cwd}/node_modules/@coffeehc/xui-${name}/dist/${entry}`, 'utf8'), await readFile(`packages/${name === 'react' ? 'ui-react' : name}/dist/${entry}`, 'utf8'), 'Nav fixture installed stale output');
        execFileSync('node', [`${root}/node_modules/typescript/bin/tsc`, '--preserveSymlinks','--noEmit', '--strict', '--skipLibCheck', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', '--jsx', 'react-jsx', 'nav-contract.tsx'], { cwd, stdio: 'inherit' });
        await writeFile('dist/react/nav-contract.html', '<!doctype html><html><head><meta charset="utf-8"><link rel="icon" href="data:,"><link rel="stylesheet" href="./nav-contract.css"></head><body class="xui"><div id="root"></div><script type="module" src="./nav-contract.js"></script></body></html>');
        await writeFile('dist/react/nav-destination.html', '<!doctype html><html><head><meta charset="utf-8"><title>Native link destination</title></head><body>Native link destination</body></html>');
    }
    await writeFile(`dist/${kind}/metafile.json`, JSON.stringify(result.metafile, null, 2));
    const menu = resolve(cwd, 'menu'), menuOutput = resolve(`dist/menu-${kind}`);
    await cp(`examples/menu-${kind}`, menu, { recursive: true });
    await mkdir(`${cwd}/shared`, { recursive: true });
    await copyFile('examples/shared/menu-data.json', `${cwd}/shared/menu-data.json`);
    const menuBuild = await build({ entryPoints: [`${menu}/app.${'tsx'}`], outdir: menuOutput, bundle: true, format: 'esm', platform: 'browser', target: 'es2022', jsx: 'automatic', minify: true, metafile: true, define: { 'process.env.NODE_ENV': '"production"' } });
    assert(Object.keys(menuBuild.metafile.inputs).every(file => resolve(file).startsWith(`${cwd}/`)), 'Menu consumer escaped its standalone install');
    assert(!Object.keys(menuBuild.metafile.inputs).some(file => file.endsWith('.css') && !file.includes('/@coffeehc/xui-theme/')), 'Menu consumer depends on private CSS');
    await copyFile(`${menu}/index.html`, `${menuOutput}/index.html`);
    await copyFile(require.resolve('@coffeehc/xui-runtime/init.js'), `${menuOutput}/theme-init.js`);
    await copyFile('examples/shared/menu-destination.html', `${menuOutput}/destination.html`);
    await writeFile(`${menuOutput}/metafile.json`, JSON.stringify(menuBuild.metafile, null, 2));
    execFileSync('node', [`${root}/node_modules/typescript/bin/tsc`, '--preserveSymlinks','--noEmit', '--strict', '--skipLibCheck', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', '--jsx', 'react-jsx', '--resolveJsonModule', 'menu/app.tsx'], { cwd, stdio: 'inherit' });
    const layoutTypography = resolve(cwd, 'layout-typography'), layoutTypographyOutput = resolve(`dist/layout-typography-${kind}`);
    await cp(`examples/layout-typography-${kind}`, layoutTypography, { recursive: true });
    await copyFile('examples/shared/layout-typography-model.ts', `${cwd}/shared/layout-typography-model.ts`);
    const layoutTypographyBuild = await build({ entryPoints: [`${layoutTypography}/app.${'tsx'}`], outdir: layoutTypographyOutput, bundle: true, format: 'esm', platform: 'browser', target: 'es2022', jsx: 'automatic', minify: true, metafile: true, define: { 'process.env.NODE_ENV': '"production"' } });
    assert(Object.keys(layoutTypographyBuild.metafile.inputs).every(file => resolve(file).startsWith(`${cwd}/`)), 'Layout/typography consumer escaped its standalone install');
    assert(!Object.keys(layoutTypographyBuild.metafile.inputs).some(file => file.endsWith('.css') && !file.includes('/@coffeehc/xui-theme/')), 'Layout/typography consumer depends on private CSS');
    await copyFile(`${layoutTypography}/index.html`, `${layoutTypographyOutput}/index.html`);
    await copyFile(require.resolve('@coffeehc/xui-runtime/init.js'), `${layoutTypographyOutput}/theme-init.js`);
    await writeFile(`${layoutTypographyOutput}/metafile.json`, JSON.stringify(layoutTypographyBuild.metafile, null, 2));
    execFileSync('node', [`${root}/node_modules/typescript/bin/tsc`, '--preserveSymlinks','--noEmit', '--strict', '--skipLibCheck', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', '--jsx', 'react-jsx', 'layout-typography/app.tsx'], { cwd, stdio: 'inherit' });
    // These fixtures are built only from independently installed formal packages.
    for(const name of ['typography-slots','action-menu','toast','upload','continuity','collection-refresh','tabs-overlay','dialog-resume','public-layout']){
      const fixture=resolve(cwd,name),output=resolve(`dist/${name}-react`);
      await cp(`examples/${name}-react`,fixture,{recursive:true});
      const options={entryPoints:[`${fixture}/app.tsx`],outdir:output,bundle:true,format:'esm',platform:'browser',target:'es2022',jsx:'automatic',minify:true,metafile:true,define:{'process.env.NODE_ENV':'"production"'}};
      const result=await build(options);
      assert(Object.keys(result.metafile.inputs).every(file=>resolve(file).startsWith(`${cwd}/`)),`${name} escaped standalone install`);
      assert(!Object.keys(result.metafile.inputs).some(file=>file.endsWith('.css')&&!file.includes('/@coffeehc/xui-theme/')),`${name} requires private CSS`);
      await copyFile(`${fixture}/index.html`,`${output}/index.html`);
      await copyFile(require.resolve('@coffeehc/xui-runtime/init.js'),`${output}/theme-init.js`);
      await writeFile(`${output}/metafile.json`,JSON.stringify(result.metafile,null,2));
      if(name==='tabs-overlay')await copyFile('tests/fixtures/tabs-line-types.tsx',`${cwd}/tabs-line-types.tsx`);
      if(name==='continuity')await copyFile('tests/fixtures/continuity-types.tsx',`${cwd}/continuity-types.tsx`);
      if(name==='action-menu')await copyFile('tests/fixtures/public-followup-types.tsx',`${cwd}/public-followup-types.tsx`);
      execFileSync('node',[`${root}/node_modules/typescript/bin/tsc`,'--preserveSymlinks','--noEmit','--strict','--skipLibCheck','--target','es2022','--moduleResolution','bundler','--module','esnext','--jsx','react-jsx',`${name}/app.tsx`,...(name==='action-menu'?['public-followup-types.tsx']:name==='continuity'?['continuity-types.tsx']:name==='tabs-overlay'?['tabs-line-types.tsx']:[])],{cwd,stdio:'inherit'});
      if(name==='action-menu'||name==='toast'||name==='upload'||name==='continuity'||name==='tabs-overlay'||name==='dialog-resume'){
        const strictOutput=resolve(`dist/${name}-react-strict`);
        await build({...options,outdir:strictOutput,minify:false,define:{'process.env.NODE_ENV':'"development"'}});
        await copyFile(`${fixture}/index.html`,`${strictOutput}/index.html`);
        await copyFile(require.resolve('@coffeehc/xui-runtime/init.js'),`${strictOutput}/theme-init.js`);
      }
    }
    const searchToolbar = resolve(cwd, 'search-toolbar'), searchToolbarOutput = resolve(`dist/search-toolbar-${kind}`);
    await cp(`examples/search-toolbar-${kind}`, searchToolbar, { recursive: true });
    const searchToolbarBuild = await build({ entryPoints: [`${searchToolbar}/app.${'tsx'}`], outdir: searchToolbarOutput, bundle: true, format: 'esm', platform: 'browser', target: 'es2022', jsx: 'automatic', minify: true, metafile: true, define: { 'process.env.NODE_ENV': '"production"' } });
    assert(Object.keys(searchToolbarBuild.metafile.inputs).every(file => resolve(file).startsWith(`${cwd}/`)), 'SearchToolbar escaped standalone install');
    assert(!Object.keys(searchToolbarBuild.metafile.inputs).some(file => file.endsWith('.css') && !file.includes('/@coffeehc/xui-theme/')), 'SearchToolbar requires private CSS');
    await copyFile(`${searchToolbar}/index.html`, `${searchToolbarOutput}/index.html`);
    await copyFile(require.resolve('@coffeehc/xui-runtime/init.js'), `${searchToolbarOutput}/theme-init.js`);
    await writeFile(`${searchToolbarOutput}/metafile.json`, JSON.stringify(searchToolbarBuild.metafile, null, 2));
    const searchToolbarTypes = 'search-toolbar-types.tsx';
    await copyFile(`tests/fixtures/${searchToolbarTypes}`, `${cwd}/${searchToolbarTypes}`);
    execFileSync('node', [`${root}/node_modules/typescript/bin/tsc`, '--preserveSymlinks','--noEmit', '--strict', '--skipLibCheck', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', '--jsx', 'react-jsx', searchToolbarTypes, ...(['search-toolbar/app.tsx'])], { cwd, stdio: 'inherit' });
    const choiceGroup = resolve(cwd, 'choice-group'), choiceGroupOutput = resolve(`dist/choice-group-${kind}`);
    await cp(`examples/choice-group-${kind}`, choiceGroup, { recursive: true });
    const choiceGroupBuild = await build({ entryPoints: [`${choiceGroup}/app.${'tsx'}`], outdir: choiceGroupOutput, bundle: true, format: 'esm', platform: 'browser', target: 'es2022', jsx: 'automatic', minify: true, metafile: true, define: { 'process.env.NODE_ENV': '"production"' } });
    assert(Object.keys(choiceGroupBuild.metafile.inputs).every(file => resolve(file).startsWith(`${cwd}/`)), 'ChoiceGroup escaped standalone install');
    assert(!Object.keys(choiceGroupBuild.metafile.inputs).some(file => file.endsWith('.css') && !file.includes('/@coffeehc/xui-theme/')), 'ChoiceGroup requires private CSS');
    await copyFile(`${choiceGroup}/index.html`, `${choiceGroupOutput}/index.html`);
    await copyFile(require.resolve('@coffeehc/xui-runtime/init.js'), `${choiceGroupOutput}/theme-init.js`);
    await writeFile(`${choiceGroupOutput}/metafile.json`, JSON.stringify(choiceGroupBuild.metafile, null, 2));
    const choiceGroupTypes = 'choice-group-types.tsx';
    await copyFile(`tests/fixtures/${choiceGroupTypes}`, `${cwd}/${choiceGroupTypes}`);
    execFileSync('node', [`${root}/node_modules/typescript/bin/tsc`, '--preserveSymlinks','--noEmit', '--strict', '--skipLibCheck', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', '--jsx', 'react-jsx', choiceGroupTypes, ...(['choice-group/app.tsx'])], { cwd, stdio: 'inherit' });
    const textInputs = resolve(cwd, 'text-inputs'), textInputsOutput = resolve(`dist/text-inputs-${kind}`);
    await cp(`examples/text-inputs-${kind}`, textInputs, { recursive: true });
    const textInputsBuild = await build({ entryPoints: [`${textInputs}/app.${'tsx'}`], outdir: textInputsOutput, bundle: true, format: 'esm', platform: 'browser', target: 'es2022', jsx: 'automatic', minify: true, metafile: true, define: { 'process.env.NODE_ENV': '"production"' } });
    assert(Object.keys(textInputsBuild.metafile.inputs).every(file => resolve(file).startsWith(`${cwd}/`)), 'TextInputs escaped standalone install');
    assert(!Object.keys(textInputsBuild.metafile.inputs).some(file => file.endsWith('.css') && !file.includes('/@coffeehc/xui-theme/')), 'TextInputs requires private CSS');
    await copyFile(`${textInputs}/index.html`, `${textInputsOutput}/index.html`);
    await copyFile(require.resolve('@coffeehc/xui-runtime/init.js'), `${textInputsOutput}/theme-init.js`);
    await writeFile(`${textInputsOutput}/metafile.json`, JSON.stringify(textInputsBuild.metafile, null, 2));
    const textInputsTypes = 'text-inputs-types.tsx';
    await copyFile(`tests/fixtures/${textInputsTypes}`, `${cwd}/${textInputsTypes}`);
    execFileSync('node', [`${root}/node_modules/typescript/bin/tsc`, '--preserveSymlinks','--noEmit', '--strict', '--skipLibCheck', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', '--jsx', 'react-jsx', textInputsTypes, ...(['text-inputs/app.tsx'])], { cwd, stdio: 'inherit' });
    const metricCard = resolve(cwd, 'metric-card'), metricCardOutput = resolve(`dist/metric-card-${kind}`);
    await cp(`examples/metric-card-${kind}`, metricCard, { recursive: true });
    const metricCardBuild = await build({ entryPoints: [`${metricCard}/app.${'tsx'}`], outdir: metricCardOutput, bundle: true, format: 'esm', platform: 'browser', target: 'es2022', jsx: 'automatic', minify: true, metafile: true, define: { 'process.env.NODE_ENV': '"production"' } });
    assert(Object.keys(metricCardBuild.metafile.inputs).every(file => resolve(file).startsWith(`${cwd}/`)), 'MetricCard consumer escaped standalone install');
    assert(!Object.keys(metricCardBuild.metafile.inputs).some(file => file.endsWith('.css') && !file.includes('/@coffeehc/xui-theme/')), 'MetricCard consumer requires private CSS');
    await copyFile(`${metricCard}/index.html`, `${metricCardOutput}/index.html`);
    await copyFile(require.resolve('@coffeehc/xui-runtime/init.js'), `${metricCardOutput}/theme-init.js`);
    await writeFile(`${metricCardOutput}/metafile.json`, JSON.stringify(metricCardBuild.metafile, null, 2));
    {
        await copyFile('tests/fixtures/metric-card-types.tsx', `${cwd}/metric-card-types.tsx`);
        execFileSync('node', [`${root}/node_modules/typescript/bin/tsc`, '--preserveSymlinks','--noEmit', '--strict', '--skipLibCheck', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', '--jsx', 'react-jsx', 'metric-card/app.tsx', 'metric-card-types.tsx'], { cwd, stdio: 'inherit' });
    }
    const headerControls = resolve(cwd, 'header-controls'), headerControlsOutput = resolve(`dist/header-controls-${kind}`);
    await cp(`examples/header-controls-${kind}`, headerControls, { recursive: true });
    const headerControlsBuild = await build({ entryPoints: [`${headerControls}/app.${'tsx'}`], outdir: headerControlsOutput, bundle: true, format: 'esm', platform: 'browser', target: 'es2022', jsx: 'automatic', minify: true, metafile: true, define: { 'process.env.NODE_ENV': '"production"' } });
    assert(Object.keys(headerControlsBuild.metafile.inputs).every(file => resolve(file).startsWith(`${cwd}/`)), 'Header controls escaped standalone install');
    assert(!Object.keys(headerControlsBuild.metafile.inputs).some(file => file.endsWith('.css') && !file.includes('/@coffeehc/xui-theme/')), 'Header controls require private CSS');
    await copyFile(`${headerControls}/index.html`, `${headerControlsOutput}/index.html`);
    await copyFile(require.resolve('@coffeehc/xui-runtime/init.js'), `${headerControlsOutput}/theme-init.js`);
    await writeFile(`${headerControlsOutput}/metafile.json`, JSON.stringify(headerControlsBuild.metafile, null, 2));
    execFileSync('node', [`${root}/node_modules/typescript/bin/tsc`, '--preserveSymlinks','--noEmit', '--strict', '--skipLibCheck', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', '--jsx', 'react-jsx', 'header-controls/app.tsx'], { cwd, stdio: 'inherit' });
    const display = resolve(cwd, 'display'), displayOutput = resolve(`dist/display-${kind}`);
    await cp(`examples/display-${kind}`, display, { recursive: true });
    const displayBuild = await build({ entryPoints: [`${display}/app.${'tsx'}`], outdir: displayOutput, bundle: true, format: 'esm', platform: 'browser', target: 'es2022', jsx: 'automatic', minify: true, metafile: true, define: { 'process.env.NODE_ENV': '"production"' } });
    assert(Object.keys(displayBuild.metafile.inputs).every(file => resolve(file).startsWith(`${cwd}/`)), 'Display consumer escaped standalone install');
    assert(!Object.keys(displayBuild.metafile.inputs).some(file => file.endsWith('.css') && !file.includes('/@coffeehc/xui-theme/')), 'Display consumer needs private CSS');
    await copyFile(`${display}/index.html`, `${displayOutput}/index.html`);
    await copyFile(require.resolve('@coffeehc/xui-runtime/init.js'), `${displayOutput}/theme-init.js`);
    await writeFile(`${displayOutput}/metafile.json`, JSON.stringify(displayBuild.metafile, null, 2));
    await copyFile('examples/shared/display-image.svg', `${displayOutput}/display-image-a.svg`);
    const displayTypes = 'display-contract.tsx';
    await copyFile(`tests/fixtures/${displayTypes}`, `${cwd}/${displayTypes}`);
    execFileSync('node', [`${root}/node_modules/typescript/bin/tsc`, '--preserveSymlinks','--noEmit', '--strict', '--skipLibCheck', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', '--jsx', 'react-jsx', displayTypes, ...(['display/app.tsx'])], { cwd, stdio: 'inherit' });
    {
        await copyFile('tests/fixtures/display-hydration-tree.tsx', `${display}/hydration-tree.tsx`);
        await writeFile(`${display}/hydrate.tsx`, "import * as React from 'react';import {hydrateRoot} from 'react-dom/client';import {DisplayHydrationTree} from './hydration-tree';import '@coffeehc/xui-theme/style.css';(window as any).hydrationErrors=[];hydrateRoot(document.getElementById('root')!,<DisplayHydrationTree/>,{onRecoverableError:error=>(window as any).hydrationErrors.push(String(error))});");
        await writeFile(`${display}/server.tsx`, "import * as React from 'react';import {renderToString} from 'react-dom/server';import {DisplayHydrationTree} from './hydration-tree';console.log(renderToString(<DisplayHydrationTree/>));");
        await build({ entryPoints: [`${display}/server.tsx`], outfile: `${display}/server.mjs`, bundle: true, platform: 'node', format: 'esm', jsx: 'automatic', packages: 'external' });
        const markup = execFileSync('node', [`${display}/server.mjs`], { cwd, encoding: 'utf8' }).trim();
        const hydrationBuild = await build({ entryPoints: [`${display}/hydrate.tsx`], outfile: `${displayOutput}/hydrate.js`, bundle: true, platform: 'browser', format: 'esm', jsx: 'automatic', metafile: true, define: { 'process.env.NODE_ENV': '"production"' } });
        assert(Object.keys(hydrationBuild.metafile.inputs).every(file => resolve(file).startsWith(`${cwd}/`)), 'Display hydration escaped standalone install');
        await writeFile(`${displayOutput}/hydrate.html`, '<!doctype html><html><head><meta charset="utf-8"><link rel="icon" href="data:,"><link rel="stylesheet" href="./hydrate.css"></head><body class="xui"><div id="root">' + markup + '</div><script type="module" src="./hydrate.js"></script></body></html>');
    }
    const strength = resolve(cwd, 'password-strength'), strengthOutput = resolve(`dist/password-strength-${kind}`);
    await mkdir(strength, { recursive: true });
    await copyFile(`tests/fixtures/password-strength-${'react.tsx'}`, `${strength}/app.${'tsx'}`);
    const strengthBuild = await build({ entryPoints: [`${strength}/app.${'tsx'}`], outdir: strengthOutput, bundle: true, splitting: false, format: 'esm', platform: 'browser', target: 'es2022', jsx: 'automatic', minify: true, metafile: true, chunkNames: 'chunks/[name]-[hash]', define: { 'process.env.NODE_ENV': '"production"' } });
    assert(Object.keys(strengthBuild.metafile.inputs).every(file => resolve(file).startsWith(`${cwd}/`)), 'Password strength consumer escaped standalone install');
    assert(!Object.keys(strengthBuild.metafile.inputs).some(file=>file.includes('@zxcvbn-ts/')||file.includes('password-strength-worker')), 'Basic password input includes a removed heavy resource');
    const strengthMetadata=await measurePasswordStrength(cwd);
    performance.passwordStrength=strengthMetadata;
    execFileSync('node', [`${root}/node_modules/typescript/bin/tsc`, '--preserveSymlinks','--noEmit', '--strict', '--skipLibCheck', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', '--jsx', 'react-jsx', `password-strength/app.tsx`], { cwd, stdio: 'inherit' });
    await writeFile(`${strengthOutput}/strength-bundle.json`, JSON.stringify(strengthMetadata, null, 2));
    console.log(`${kind} basic password strength: ${JSON.stringify(strengthMetadata)}`);
    await writeFile(`${strengthOutput}/index.html`, '<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="./app.css"></head><body class="xui"><main id="app"></main><script type="module" src="./app.js"></script></body></html>');
    const workspace = resolve(cwd, 'workspace'), workspaceOutput = resolve(`dist/workspace-${kind}`);
    await cp(`examples/workspace-${kind}`, workspace, { recursive: true });
    const workspaceBuild = await build({ entryPoints: [`${workspace}/app.${'tsx'}`], outdir: workspaceOutput, bundle: true, format: 'esm', platform: 'browser', target: 'es2022', jsx: 'automatic', minify: true, metafile: true, define: { 'process.env.NODE_ENV': '"production"' } });
    assert(Object.keys(workspaceBuild.metafile.inputs).every(file => resolve(file).startsWith(`${cwd}/`)), 'Workspace consumer escaped standalone install');
    assert(!Object.keys(workspaceBuild.metafile.inputs).some(file => file.endsWith('.css') && !file.includes('/@coffeehc/xui-theme/')), 'Workspace consumer requires private CSS');
    await copyFile(`${workspace}/index.html`, `${workspaceOutput}/index.html`);
    await copyFile(require.resolve('@coffeehc/xui-runtime/init.js'), `${workspaceOutput}/theme-init.js`);
    await writeFile(`${workspaceOutput}/metafile.json`, JSON.stringify(workspaceBuild.metafile, null, 2));
    execFileSync('node', [`${root}/node_modules/typescript/bin/tsc`, '--preserveSymlinks','--noEmit', '--strict', '--skipLibCheck', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', '--jsx', 'react-jsx', 'workspace/app.tsx'], { cwd, stdio: 'inherit' });
    {
        await writeFile(`${workspace}/composition-types.tsx`, [
            "import * as React from 'react';",
            "import {AppShell,type ShellContentInset} from '@coffeehc/xui-react/layout';",
            "import {MenuLayout} from '@coffeehc/xui-react/menu-layout';",
            "import {ScrollArea,type ScrollAreaViewportProps} from '@coffeehc/xui-react/scroll-area';",
            "import {Surface,type SurfaceProps} from '@coffeehc/xui-react/feedback';",
            "import {InputGroup,type InputGroupRootProps} from '@coffeehc/xui-react/forms';",
            "import type {ShellContentInset as RootInset,ScrollAreaFocusMode,SurfaceProps as RootSurfaceProps,InputGroupRootProps as RootGroupProps} from '@coffeehc/xui-react';",
            "const contentInset:ShellContentInset='edge';const rootInset:RootInset=contentInset;const focusMode:ScrollAreaFocusMode='inset';",
            "const viewport:ScrollAreaViewportProps={focusMode};const surface:SurfaceProps={padding:'none'};const group:InputGroupRootProps={layout:'stacked'};const rootSurface:RootSurfaceProps=surface;const rootGroup:RootGroupProps=group;",
            "const control=<InputGroup.Root {...rootGroup}><InputGroup.Addon><InputGroup.Button>Attach</InputGroup.Button></InputGroup.Addon><InputGroup.Textarea ref={React.createRef<HTMLTextAreaElement>()} id='draft' name='draft' required readOnly aria-describedby='draft-help' onCompositionEnd={event=>event.currentTarget.value}/></InputGroup.Root>;",
            "const content=<Surface {...rootSurface}><ScrollArea.Root><ScrollArea.Viewport {...viewport}>{control}</ScrollArea.Viewport></ScrollArea.Root></Surface>;",
            "const shells=[<AppShell sidebar='Navigation' scrollMode='workspace' contentInset={rootInset}>{content}</AppShell>,<MenuLayout items={[]} scrollMode='workspace' contentInset={contentInset}>{content}</MenuLayout>];void shells;",
        ].join('\n'));
        execFileSync('node', [`${root}/node_modules/typescript/bin/tsc`, '--preserveSymlinks','--noEmit', '--strict', '--skipLibCheck', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', '--jsx', 'react-jsx', 'workspace/composition-types.tsx'], { cwd, stdio: 'inherit' });
    }
    const sidebarFooter = resolve(cwd, 'sidebar-footer'), sidebarFooterOutput = resolve(`dist/sidebar-footer-${kind}`);
    await cp(`examples/sidebar-footer-${kind}`, sidebarFooter, { recursive: true });
    await copyFile('examples/shared/sidebar-footer-model.ts', `${cwd}/shared/sidebar-footer-model.ts`);
    const sidebarFooterBuild = await build({ entryPoints: [`${sidebarFooter}/app.${'tsx'}`], outdir: sidebarFooterOutput, bundle: true, format: 'esm', platform: 'browser', target: 'es2022', jsx: 'automatic', minify: true, metafile: true, define: { 'process.env.NODE_ENV': '"production"' } });
    assert(Object.keys(sidebarFooterBuild.metafile.inputs).every(file => resolve(file).startsWith(`${cwd}/`)), 'Sidebar footer consumer escaped its standalone install');
    assert(!Object.keys(sidebarFooterBuild.metafile.inputs).some(file => file.endsWith('.css') && !file.includes('/@coffeehc/xui-theme/')), 'Sidebar footer consumer depends on private CSS');
    await copyFile(`${sidebarFooter}/index.html`, `${sidebarFooterOutput}/index.html`);
    await copyFile(require.resolve('@coffeehc/xui-runtime/init.js'), `${sidebarFooterOutput}/theme-init.js`);
    await writeFile(`${sidebarFooterOutput}/metafile.json`, JSON.stringify(sidebarFooterBuild.metafile, null, 2));
    execFileSync('node', [`${root}/node_modules/typescript/bin/tsc`, '--preserveSymlinks','--noEmit', '--strict', '--skipLibCheck', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', '--jsx', 'react-jsx', 'sidebar-footer/app.tsx'], { cwd, stdio: 'inherit' });
    const http = resolve(cwd, 'http'), httpOutput = resolve(`dist/http-${kind}`);
    await cp(`examples/http-${kind}`, http, { recursive: true });
    await copyFile('examples/shared/http-model.ts', `${cwd}/shared/http-model.ts`);
    const httpBuild = await build({ entryPoints: [`${http}/app.${'tsx'}`], outdir: httpOutput, bundle: true, format: 'esm', platform: 'browser', target: 'es2022', jsx: 'automatic', minify: true, metafile: true, define: { 'process.env.NODE_ENV': '"production"' } });
    assert(Object.keys(httpBuild.metafile.inputs).every(file => resolve(file).startsWith(`${cwd}/`)), 'HTTP consumer escaped its standalone install');
    assert(!Object.keys(httpBuild.metafile.inputs).some(file => file.endsWith('.css') && !file.includes('/@coffeehc/xui-theme/')), 'HTTP consumer depends on private CSS');
    await copyFile(`${http}/index.html`, `${httpOutput}/index.html`);
    await copyFile(require.resolve('@coffeehc/xui-runtime/init.js'), `${httpOutput}/theme-init.js`);
    await writeFile(`${httpOutput}/metafile.json`, JSON.stringify(httpBuild.metafile, null, 2));
    execFileSync('node', [`${root}/node_modules/typescript/bin/tsc`, '--preserveSymlinks','--noEmit', '--strict', '--skipLibCheck', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', '--jsx', 'react-jsx', 'http/app.tsx'], { cwd, stdio: 'inherit' });
    const keys = resolve(cwd, 'api-key'), keysOutput = resolve(`dist/api-key-${kind}`);
    {
      const input=resolve(cwd,'http-events'),output=resolve(`dist/http-events-${kind}`);await cp('examples/http-events-react',input,{recursive:true});
      await copyFile('tests/fixtures/http-sse-types.tsx',`${cwd}/http-sse-types.tsx`);
      const built=await build({entryPoints:[`${input}/app.tsx`],outdir:output,bundle:true,format:'esm',platform:'browser',target:'es2022',jsx:'automatic',minify:true,metafile:true,define:{'process.env.NODE_ENV':'"production"'}});
      assert(Object.keys(built.metafile.inputs).every(file=>resolve(file).startsWith(`${cwd}/`)),'SSE consumer escaped its installed packages');
      assert(!Object.keys(built.metafile.inputs).some(file=>file.endsWith('.css')&&!file.includes('/@coffeehc/xui-theme/')),'SSE consumer depends on private CSS');
      await copyFile(`${input}/index.html`,`${output}/index.html`);await copyFile(require.resolve('@coffeehc/xui-runtime/init.js'),`${output}/theme-init.js`);await writeFile(`${output}/metafile.json`,JSON.stringify(built.metafile,null,2));
      execFileSync('node',[`${root}/node_modules/typescript/bin/tsc`,'--preserveSymlinks','--noEmit','--strict','--skipLibCheck','--target','es2022','--moduleResolution','bundler','--module','esnext','--jsx','react-jsx','http-events/app.tsx','http-sse-types.tsx'],{cwd,stdio:'inherit'});
    }
    await cp(`examples/api-key-${kind}`, keys, { recursive: true });
    for (const file of ['api-key-model.ts', 'api-key-labels.json','api-key-showcase.ts','api-key-http-model.ts'])
        await copyFile(`examples/shared/${file}`, `${cwd}/shared/${file}`);
    const keysBuild = await build({ entryPoints: [`${keys}/app.${'tsx'}`], outdir: keysOutput, bundle: true, format: 'esm', platform: 'browser', target: 'es2022', jsx: 'automatic', minify: true, metafile: true, define: { 'process.env.NODE_ENV': '\"production\"' } });
    assert(Object.keys(keysBuild.metafile.inputs).every(file => resolve(file).startsWith(`${cwd}/`)), 'API key consumer escaped its standalone install');
    assert(!Object.keys(keysBuild.metafile.inputs).some(file => file.endsWith('.css') && !file.includes('/@coffeehc/xui-theme/')), 'API key consumer depends on private CSS');
    await copyFile(`${keys}/index.html`, `${keysOutput}/index.html`);
    await copyFile(require.resolve('@coffeehc/xui-runtime/init.js'), `${keysOutput}/theme-init.js`);
    await writeFile(`${keysOutput}/metafile.json`, JSON.stringify(keysBuild.metafile, null, 2));
    execFileSync('node', [`${root}/node_modules/typescript/bin/tsc`, '--preserveSymlinks','--noEmit', '--strict', '--skipLibCheck', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', '--jsx', 'react-jsx', '--resolveJsonModule', 'api-key/app.tsx'], { cwd, stdio: 'inherit' });
    await copyFile('tests/fixtures/api-key-v3-types.tsx', `${cwd}/api-key-v3-types.tsx`);
    execFileSync('node', [`${root}/node_modules/typescript/bin/tsc`, '--preserveSymlinks','--noEmit', '--strict', '--skipLibCheck', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', '--jsx', 'react-jsx', 'api-key-v3-types.tsx'], { cwd, stdio: 'inherit' });
    const logs = resolve(cwd, 'log'), logsOutput = resolve(`dist/log-${kind}`);
    await cp(`examples/log-${kind}`, logs, { recursive: true });
    for (const file of ['log-model.ts', 'log-labels.json'])
        await copyFile(`examples/shared/${file}`, `${cwd}/shared/${file}`);
    const logsBuild = await build({ entryPoints: [`${logs}/app.${'tsx'}`], outdir: logsOutput, bundle: true, format: 'esm', platform: 'browser', target: 'es2022', jsx: 'automatic', minify: true, metafile: true, define: { 'process.env.NODE_ENV': '\"production\"' } });
    assert(Object.keys(logsBuild.metafile.inputs).every(file => resolve(file).startsWith(`${cwd}/`)), 'Log consumer escaped its standalone install');
    assert(!Object.keys(logsBuild.metafile.inputs).some(file => file.endsWith('.css') && !file.includes('/@coffeehc/xui-theme/')), 'Log consumer depends on private CSS');
    await copyFile(`${logs}/index.html`, `${logsOutput}/index.html`);
    await copyFile(require.resolve('@coffeehc/xui-runtime/init.js'), `${logsOutput}/theme-init.js`);
    await copyFile('examples/shared/log-reference.html', `${logsOutput}/reference.html`);
    await writeFile(`${logsOutput}/metafile.json`, JSON.stringify(logsBuild.metafile, null, 2));
    execFileSync('node', [`${root}/node_modules/typescript/bin/tsc`, '--preserveSymlinks','--noEmit', '--strict', '--skipLibCheck', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', '--jsx', 'react-jsx', '--resolveJsonModule', 'log/app.tsx'], { cwd, stdio: 'inherit' });
    const businessLog = resolve(cwd, 'business-log'), businessLogOutput = resolve(`dist/business-log-${kind}`);
    await cp(`examples/business-log-${kind}`, businessLog, { recursive: true });
    for (const file of ['business-log-model.ts', 'business-log-labels.json'])
        await copyFile(`examples/shared/${file}`, `${cwd}/shared/${file}`);
    const businessLogBuild = await build({ entryPoints: [`${businessLog}/app.${'tsx'}`], outdir: businessLogOutput, bundle: true, format: 'esm', platform: 'browser', target: 'es2022', jsx: 'automatic', minify: true, metafile: true, define: { 'process.env.NODE_ENV': '"production"' } });
    assert(Object.keys(businessLogBuild.metafile.inputs).every(file => resolve(file).startsWith(`${cwd}/`)), 'Business log consumer escaped its standalone install');
    assert(!Object.keys(businessLogBuild.metafile.inputs).some(file => file.endsWith('.css') && !file.includes('/@coffeehc/xui-theme/')), 'Business log consumer depends on private CSS');
    await copyFile(`${businessLog}/index.html`, `${businessLogOutput}/index.html`);
    await copyFile(require.resolve('@coffeehc/xui-runtime/init.js'), `${businessLogOutput}/theme-init.js`);
    await copyFile('examples/shared/business-log-reference.html', `${businessLogOutput}/reference.html`);
    await writeFile(`${businessLogOutput}/metafile.json`, JSON.stringify(businessLogBuild.metafile, null, 2));
    execFileSync('node', [`${root}/node_modules/typescript/bin/tsc`, '--preserveSymlinks','--noEmit', '--strict', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', '--jsx', 'react-jsx', '--resolveJsonModule', 'business-log/app.tsx'], { cwd, stdio: 'inherit' });
    const login = resolve(cwd, 'login'), loginOutput = resolve(`dist/login-${kind}`);
    await cp(`examples/login-${kind}`, login, { recursive: true });
    for (const file of ['login-model.ts', 'login-config.json', 'login-extensions.ts'])
        await copyFile(`examples/shared/${file}`, `${cwd}/shared/${file}`);
    const loginBuild = await build({ entryPoints: [`${login}/app.${'tsx'}`], outdir: loginOutput, bundle: true, format: 'esm', platform: 'browser', target: 'es2022', jsx: 'automatic', minify: true, metafile: true, define: { 'process.env.NODE_ENV': '"production"' } });
    assert(Object.keys(loginBuild.metafile.inputs).every(file => resolve(file).startsWith(`${cwd}/`)), 'Login consumer escaped its standalone install');
    assert(!Object.keys(loginBuild.metafile.inputs).some(file => file.endsWith('.css') && !file.includes('/@coffeehc/xui-theme/')), 'Login consumer depends on private CSS');
    await copyFile('examples/shared/login-mark.svg', `${loginOutput}/mark.svg`);
    await copyFile('examples/shared/login-visual.svg', `${loginOutput}/visual.svg`);
    await copyFile(`${login}/index.html`, `${loginOutput}/index.html`);
    await copyFile(require.resolve('@coffeehc/xui-runtime/init.js'), `${loginOutput}/theme-init.js`);
    await writeFile(`${loginOutput}/metafile.json`, JSON.stringify(loginBuild.metafile, null, 2));
    execFileSync('node', [`${root}/node_modules/typescript/bin/tsc`, '--preserveSymlinks','--noEmit', '--strict', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', '--jsx', 'react-jsx', '--resolveJsonModule', 'login/app.tsx'], { cwd, stdio: 'inherit' });
    {
        const strictOutput = resolve('dist/login-react-strict');
        await build({ entryPoints: [`${login}/app.tsx`], outdir: strictOutput, bundle: true, format: 'esm', platform: 'browser', target: 'es2022', jsx: 'automatic', define: { 'process.env.NODE_ENV': '"development"' } });
        for (const file of ['index.html', 'theme-init.js', 'mark.svg', 'visual.svg'])
            await copyFile(`${loginOutput}/${file}`, `${strictOutput}/${file}`);
    }
    const passwordChange = resolve(cwd, 'password-change'), passwordChangeOutput = resolve(`dist/password-change-${kind}`);
    await cp(`examples/password-change-${kind}`, passwordChange, { recursive: true });
    const passwordChangeBuild = await build({ entryPoints: [`${passwordChange}/app.${'tsx'}`], outdir: passwordChangeOutput, bundle: true, format: 'esm', platform: 'browser', target: 'es2022', jsx: 'automatic', minify: true, metafile: true, define: { 'process.env.NODE_ENV': '"production"' } });
    assert(Object.keys(passwordChangeBuild.metafile.inputs).every(file => resolve(file).startsWith(`${cwd}/`)), 'Password labels escaped the standalone install');
    execFileSync('node', [`${root}/node_modules/typescript/bin/tsc`, '--preserveSymlinks','--noEmit', '--strict', '--skipLibCheck', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', '--jsx', 'react-jsx', 'password-change/app.tsx'], { cwd, stdio: 'inherit' });
    await copyFile(`${passwordChange}/index.html`, `${passwordChangeOutput}/index.html`);
    await copyFile(require.resolve('@coffeehc/xui-runtime/init.js'), `${passwordChangeOutput}/theme-init.js`);
    await writeFile(`${passwordChangeOutput}/metafile.json`, JSON.stringify(passwordChangeBuild.metafile, null, 2));
    const adminSetup = resolve(cwd, 'admin-setup'), adminSetupOutput = resolve(`dist/admin-setup-${kind}`);
    await cp(`examples/admin-setup-${kind}`, adminSetup, { recursive: true });
    const adminBuild = await build({ entryPoints: [`${adminSetup}/app.${'tsx'}`], outdir: adminSetupOutput, bundle: true, format: 'esm', platform: 'browser', target: 'es2022', jsx: 'automatic', minify: true, metafile: true, define: { 'process.env.NODE_ENV': '"production"' } });
    assert(Object.keys(adminBuild.metafile.inputs).every(file => resolve(file).startsWith(`${cwd}/`)), 'Admin setup escaped its standalone install');
    let adminHtml = await readFile(`${adminSetup}/index.html`, 'utf8');
    {
        const ssr = execFileSync('node', ['--input-type=module', '-e', "import React from 'react';import {renderToString} from 'react-dom/server';import {AdminSetupPage} from '@coffeehc/xui-react/admin-setup';console.log(renderToString(React.createElement(AdminSetupPage,{config:{productName:'Example',title:'创建管理员'},state:{status:'idle'},passwordLabels:{showPassword:'显示密码',hidePassword:'隐藏密码'},onSubmit:()=>{throw Error('SSR must not submit')}})));"], { cwd, encoding: 'utf8' });
        adminHtml = adminHtml.replace('<!--ssr-->', ssr.trim());
        execFileSync('node', [require.resolve('typescript/bin/tsc'), '--preserveSymlinks','--noEmit', '--strict', '--skipLibCheck', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', '--jsx', 'react-jsx', 'admin-setup/app.tsx'], { cwd, stdio: 'inherit' });
    }
    await writeFile(`${adminSetupOutput}/index.html`, adminHtml);
    await copyFile(require.resolve('@coffeehc/xui-runtime/init.js'), `${adminSetupOutput}/theme-init.js`);
    const setupForm = resolve(cwd, 'admin-setup-form'), setupFormOutput = resolve('dist/admin-setup-form-react');
    await cp('examples/admin-setup-form-react',setupForm,{recursive:true});
    const setupFormBuild=await build({entryPoints:[`${setupForm}/app.tsx`],outdir:setupFormOutput,bundle:true,format:'esm',platform:'browser',target:'es2022',jsx:'automatic',minify:true,metafile:true,define:{'process.env.NODE_ENV':'"production"'}});
    assert(Object.keys(setupFormBuild.metafile.inputs).every(file=>resolve(file).startsWith(`${cwd}/`)),'Setup form escaped its standalone install');
    assert(!Object.keys(setupFormBuild.metafile.inputs).some(file=>file.endsWith('.css')&&!file.includes('/@coffeehc/xui-theme/')),'Setup form depends on private CSS');
    await writeFile(`${setupForm}/server.tsx`,"import * as React from 'react';import {renderToString} from 'react-dom/server';import {StartupSetupExample} from './view.js';console.log(renderToString(<React.StrictMode><StartupSetupExample/></React.StrictMode>));");
    await build({entryPoints:[`${setupForm}/server.tsx`],outfile:`${setupForm}/server.mjs`,bundle:true,platform:'node',format:'esm',jsx:'automatic',packages:'external'});
    const setupFormMarkup=execFileSync('node',[`${setupForm}/server.mjs`],{cwd,encoding:'utf8'}).trim();
    const setupFormHtml=(await readFile(`${setupForm}/index.html`,'utf8')).replace('<!--ssr-->',setupFormMarkup);
    for(const [directory,development] of [[setupFormOutput,false],[resolve('dist/admin-setup-form-react-strict'),true]]){
      await mkdir(directory,{recursive:true});
      if(development)await build({entryPoints:[`${setupForm}/app.tsx`],outdir:directory,bundle:true,format:'esm',platform:'browser',target:'es2022',jsx:'automatic',define:{'process.env.NODE_ENV':'"development"'}});
      await writeFile(`${directory}/index.html`,setupFormHtml);
      await copyFile(require.resolve('@coffeehc/xui-runtime/init.js'),`${directory}/theme-init.js`);
      await copyFile('examples/shared/login-mark.svg',`${directory}/mark.svg`);
    }
    await writeFile(`${setupFormOutput}/metafile.json`,JSON.stringify(setupFormBuild.metafile,null,2));
    execFileSync('node',[require.resolve('typescript/bin/tsc'),'--preserveSymlinks','--noEmit','--strict','--skipLibCheck','--target','es2022','--moduleResolution','bundler','--module','esnext','--jsx','react-jsx','admin-setup-form/app.tsx'],{cwd,stdio:'inherit'});
    const authPage = resolve(cwd, 'auth-page'), authPageOutput = resolve(`dist/auth-page-${kind}`);
    await cp(`examples/auth-page-${kind}`, authPage, { recursive: true });
    const authPageBuild = await build({ entryPoints: [`${authPage}/app.${'tsx'}`], outdir: authPageOutput, bundle: true, format: 'esm', platform: 'browser', target: 'es2022', jsx: 'automatic', minify: true, metafile: true, define: { 'process.env.NODE_ENV': '"production"' } });
    assert(Object.keys(authPageBuild.metafile.inputs).every(file => resolve(file).startsWith(`${cwd}/`)), 'AuthPage consumer escaped its standalone install');
    assert(!Object.keys(authPageBuild.metafile.inputs).some(file => file.endsWith('.css') && !file.includes('/@coffeehc/xui-theme/')), 'AuthPage consumer depends on private CSS');
    await copyFile(`${authPage}/index.html`, `${authPageOutput}/index.html`);
    await copyFile(require.resolve('@coffeehc/xui-runtime/init.js'), `${authPageOutput}/theme-init.js`);
    await copyFile('examples/shared/login-mark.svg', `${authPageOutput}/mark.svg`);
    await copyFile('examples/shared/login-visual.svg', `${authPageOutput}/visual.svg`);
    await writeFile(`${authPageOutput}/metafile.json`, JSON.stringify(authPageBuild.metafile, null, 2));
    execFileSync('node', [require.resolve('typescript/bin/tsc'), '--preserveSymlinks','--noEmit', '--strict', '--skipLibCheck', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', '--jsx', 'react-jsx', 'auth-page/app.tsx'], { cwd, stdio: 'inherit' });
    const capabilities = resolve(cwd, 'capabilities'), capabilitiesOutput = resolve(`dist/capabilities-${kind}`);
    await cp(`examples/capabilities-${kind}`, capabilities, { recursive: true });
    await copyFile('examples/shared/capability-model.ts', `${cwd}/shared/capability-model.ts`);
    const capabilityBuild = await build({ entryPoints: [`${capabilities}/app.${'tsx'}`], outdir: capabilitiesOutput, bundle: true, format: 'esm', platform: 'browser', target: 'es2022', jsx: 'automatic', minify: true, metafile: true, define: { 'process.env.NODE_ENV': '"production"' } });
    assert(Object.keys(capabilityBuild.metafile.inputs).every(file => resolve(file).startsWith(`${cwd}/`)), 'Capability consumer escaped its standalone install');
    assert(!Object.keys(capabilityBuild.metafile.inputs).some(file => file.endsWith('.css') && !file.includes('/@coffeehc/xui-theme/')), 'Capability consumer depends on private CSS');
    await copyFile(`${capabilities}/index.html`, `${capabilitiesOutput}/index.html`);
    await copyFile(require.resolve('@coffeehc/xui-runtime/init.js'), `${capabilitiesOutput}/theme-init.js`);
    await writeFile(`${capabilitiesOutput}/metafile.json`, JSON.stringify(capabilityBuild.metafile, null, 2));
    execFileSync('node', [`${root}/node_modules/typescript/bin/tsc`, '--preserveSymlinks','--noEmit', '--strict', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', '--jsx', 'react-jsx', 'capabilities/app.tsx'], { cwd, stdio: 'inherit' });
    const grouped = resolve(cwd, 'grouped-search'), groupedOutput = resolve(`dist/grouped-search-${kind}`);
    await cp(`examples/grouped-search-${kind}`, grouped, { recursive: true });
    await copyFile('examples/shared/grouped-search-model.ts', `${cwd}/shared/grouped-search-model.ts`);
    const groupedBuild = await build({ entryPoints: [`${grouped}/app.${'tsx'}`], outdir: groupedOutput, bundle: true, format: 'esm', platform: 'browser', target: 'es2022', jsx: 'automatic', minify: true, metafile: true, define: { 'process.env.NODE_ENV': '"production"' } });
    assert(Object.keys(groupedBuild.metafile.inputs).every(file => resolve(file).startsWith(`${cwd}/`)), 'Grouped search escaped standalone install');
    assert(!Object.keys(groupedBuild.metafile.inputs).some(file => file.endsWith('.css') && !file.includes('/@coffeehc/xui-theme/')), 'Grouped search requires private CSS');
    await copyFile(`${grouped}/index.html`, `${groupedOutput}/index.html`);
    await copyFile(require.resolve('@coffeehc/xui-runtime/init.js'), `${groupedOutput}/theme-init.js`);
    await writeFile(`${groupedOutput}/metafile.json`, JSON.stringify(groupedBuild.metafile, null, 2));
    await copyFile('tests/fixtures/grouped-search-types.tsx', `${cwd}/grouped-search-types.tsx`);
    execFileSync('node', [`${root}/node_modules/typescript/bin/tsc`, '--preserveSymlinks','--noEmit', '--strict', '--skipLibCheck', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', '--jsx', 'react-jsx', ...(['grouped-search/app.tsx', 'grouped-search-types.tsx'])], { cwd, stdio: 'inherit' });
    const dataTable = resolve(cwd, 'data-table'), dataTableOutput = resolve(`dist/data-table-${kind}`);
    await cp(`examples/data-table-${kind}`, dataTable, { recursive: true });
    await copyFile('examples/shared/data-table-model.ts', `${cwd}/shared/data-table-model.ts`);
    const dataTableBuild = await build({ entryPoints: [`${dataTable}/app.${'tsx'}`], outdir: dataTableOutput, bundle: true, format: 'esm', platform: 'browser', target: 'es2022', jsx: 'automatic', minify: true, metafile: true, define: { 'process.env.NODE_ENV': '"production"' } });
    assert(Object.keys(dataTableBuild.metafile.inputs).every(file => resolve(file).startsWith(`${cwd}/`)), 'DataTable consumer escaped standalone install');
    assert(!Object.keys(dataTableBuild.metafile.inputs).some(file => file.endsWith('.css') && !file.includes('/@coffeehc/xui-theme/')), 'DataTable consumer requires private CSS');
    await copyFile(`${dataTable}/index.html`, `${dataTableOutput}/index.html`);
    await copyFile(require.resolve('@coffeehc/xui-runtime/init.js'), `${dataTableOutput}/theme-init.js`);
    await writeFile(`${dataTableOutput}/metafile.json`, JSON.stringify(dataTableBuild.metafile, null, 2));
    await copyFile('tests/fixtures/data-table-types.tsx', `${cwd}/data-table-types.tsx`);
    execFileSync('node', [`${root}/node_modules/typescript/bin/tsc`, '--preserveSymlinks','--noEmit', '--strict', '--skipLibCheck', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', '--jsx', 'react-jsx', ...(['data-table/app.tsx', 'data-table-types.tsx'])], { cwd, stdio: 'inherit' });
    const richNavigation = resolve(cwd, 'rich-navigation'), richNavigationOutput = resolve(`dist/rich-navigation-${kind}`);
    await cp(`examples/rich-navigation-${kind}`, richNavigation, { recursive: true });
    await copyFile('examples/shared/rich-navigation-model.ts', `${cwd}/shared/rich-navigation-model.ts`);
    const richNavigationBuild = await build({ entryPoints: [`${richNavigation}/app.${'tsx'}`], outdir: richNavigationOutput, bundle: true, format: 'esm', platform: 'browser', target: 'es2022', jsx: 'automatic', minify: true, metafile: true, define: { 'process.env.NODE_ENV': '"production"' } });
    assert(Object.keys(richNavigationBuild.metafile.inputs).every(file => resolve(file).startsWith(`${cwd}/`)), 'Rich navigation escaped standalone install');
    assert(!Object.keys(richNavigationBuild.metafile.inputs).some(file => file.endsWith('.css') && !file.includes('/@coffeehc/xui-theme/')), 'Rich navigation requires private CSS');
    await copyFile(`${richNavigation}/index.html`, `${richNavigationOutput}/index.html`);
    await copyFile(require.resolve('@coffeehc/xui-runtime/init.js'), `${richNavigationOutput}/theme-init.js`);
    await writeFile(`${richNavigationOutput}/metafile.json`, JSON.stringify(richNavigationBuild.metafile, null, 2));
    await copyFile('tests/fixtures/navigation-slots-types.tsx', `${cwd}/navigation-slots-types.tsx`);
    execFileSync('node', [`${root}/node_modules/typescript/bin/tsc`, '--preserveSymlinks','--noEmit', '--strict', '--skipLibCheck', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', '--jsx', 'react-jsx', ...(['rich-navigation/app.tsx', 'navigation-slots-types.tsx'])], { cwd, stdio: 'inherit' });
    await copyFile('examples/shared/query-page-model.ts', `${cwd}/shared/query-page-model.ts`);
    await copyFile('examples/shared/page-composition-model.ts', `${cwd}/shared/page-composition-model.ts`);
    for (const name of ['foundations-v5', 'card-group', 'calendar-month', 'menu-danger', 'row-events', 'date-time', 'page-composition', 'query-page', 'bootstrap', 'theme-presets', 'sidebar-reveal','text-actions','navigation-tones','public-capabilities','charts']) {
        const directory = resolve(cwd, name), output = resolve('dist/' + name + '-' + kind);
        await cp('examples/' + name + '-' + kind, directory, { recursive: true });
        const pages=name==='foundations-v5'?JSON.parse(await readFile(directory+'/pages.json','utf8')):null;
        const entryPoints=pages?{app:directory+'/app.tsx',...Object.fromEntries(Object.entries(pages).map(([key,page])=>['pages/'+key,directory+'/'+page.source]))}:[directory+'/app.tsx'];
        const result = await build({ entryPoints, outdir: output, splitting:!!pages,chunkNames:'chunks/[name]-[hash]',bundle: true, format: 'esm', platform: 'browser', target: 'es2022', jsx: 'automatic', minify: true, metafile: true, define: { 'process.env.NODE_ENV': '"production"' } });
        assert(Object.keys(result.metafile.inputs).every(file => resolve(file).startsWith(cwd + '/')), 'Interaction consumer escaped standalone install');
        assert(!Object.keys(result.metafile.inputs).some(file => file.endsWith('.css') && !file.includes('/@coffeehc/xui-theme/') && !(name==='theme-presets'&&resolve(file)===directory+'/layout.css')), 'Interaction consumer requires private CSS');
        if(pages){
          const initial=initialOutputs(result.metafile,output+'/app.js');
          const inputs=contributingInputs(Object.fromEntries(Object.entries(result.metafile.outputs).filter(([path])=>initial.has(resolve(path)))));
          assert(![...initial].some(path=>path.startsWith(output+'/pages/')),'A deferred page entered the bootstrap graph');
          assert(!inputs.some(({path})=>/\/node_modules\/(?:qrcode|jsbarcode|diff|react-markdown|remark-gfm|d3(?:-[^/]+)?)\//.test(path)),'An optional page dependency entered the bootstrap graph');
          assertNoOptionalEditorEngines(inputs.map(input=>input.path),`${name} page bootstrap graph`);
          let gzip=0;for(const path of initial)gzip+=gzipSync(await readFile(path)).length;
          assert(gzip<=96*1024,`Page bootstrap gzip budget: ${gzip}/${96*1024}`);
          const styles=[...new Set(Object.values(pages).flatMap(page=>page.styles))];
          for(const part of styles)await copyFile(require.resolve('@coffeehc/xui-theme/'+part+'.css'),output+'/styles/'+part+'.css');
          const loadedPages={};
          for(const key of Object.keys(pages)){
            const files=new Set([...initial,...initialOutputs(result.metafile,output+'/pages/'+key+'.js')]);
            let pageGzip=0;for(const path of files)pageGzip+=gzipSync(await readFile(path)).length;
            loadedPages[key]={javascriptGzip:pageGzip,files:[...files].map(path=>relative(output,path))};
          }
          performance.modularPages={bootstrapJsGzip:gzip,budgetGzip:96*1024,bootstrapFiles:[...initial].map(path=>relative(output,path)),pages,loadedPages};
        }
        if(name==='charts'){
          const javascriptGzip=gzipSync(await readFile(output+'/app.js')).length,cssGzip=gzipSync(await readFile(output+'/app.css')).length;
          assert(javascriptGzip<=performance.budgets.chartJsGzip,`Chart consumer JS gzip budget: ${javascriptGzip}/${performance.budgets.chartJsGzip}`);
          const contributing=Object.values(result.metafile.outputs).flatMap(file=>Object.entries(file.inputs).filter(([,value])=>value.bytesInOutput>0).map(([path])=>path));
          for(const module of ['d3-array','d3-scale','d3-shape'])assert(contributing.some(file=>file.includes('/node_modules/'+module+'/')),`Chart does not use the installed ${module} kernel`);
          assert(!contributing.some(file=>/\/node_modules\/d3-(?:selection|transition|axis|fetch)\//.test(file)),'Chart imported DOM or IO D3 modules');
          assert(cssGzip<=performance.budgets.chartCssGzip,'Chart + critical CSS exceeds its optional feature budget');
          performance.charts={javascriptGzip,cssGzip};
        }
        if(name==='theme-presets'){
          const early=await build({entryPoints:[directory+'/prepaint.ts'],outfile:output+'/config-init.js',bundle:true,format:'iife',platform:'browser',target:'es2022',minify:true,metafile:true});
          assert(Object.keys(early.metafile.inputs).every(file=>resolve(file).startsWith(cwd+'/')),'Pre-paint config escaped standalone install');
          assert(!Object.keys(early.metafile.inputs).some(file=>file.includes('/node_modules/')),'Pre-paint config pulled application dependencies');
        }
        if(name==='public-capabilities'){
          await build({entryPoints:[directory+'/feature.ts'],outfile:output+'/feature.js',bundle:true,format:'esm',platform:'browser',target:'es2022'});
          await copyFile(require.resolve('@coffeehc/xui-theme/floating.css'),output+'/optional.css');
        }
        await copyFile(directory + '/index.html', output + '/index.html');
        await copyFile(require.resolve('@coffeehc/xui-runtime/init.js'), output + '/theme-init.js');
        await writeFile(output + '/metafile.json', JSON.stringify(result.metafile, null, 2));
        {
            await copyFile('tests/fixtures/' + name + '-types.tsx', cwd + '/' + name + '-types.tsx');
            execFileSync('node', [root + '/node_modules/typescript/bin/tsc', '--preserveSymlinks','--noEmit', '--strict', '--skipLibCheck', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', '--jsx', 'react-jsx', '--resolveJsonModule', name + '/app.tsx', name + '-types.tsx'], { cwd, stdio: 'inherit' });
        }
    }
    const widgets = resolve(cwd, 'widgets'), widgetsOutput = resolve(`dist/widgets-${kind}`);
    await cp(`examples/widgets-${kind}`, widgets, { recursive: true });
    const widgetsBuild = await build({ entryPoints: [`${widgets}/app.${'tsx'}`], outdir: widgetsOutput, bundle: true, format: 'esm', platform: 'browser', target: 'es2022', jsx: 'automatic', minify: true, metafile: true, define: { 'process.env.NODE_ENV': '"production"' } });
    assert(Object.keys(widgetsBuild.metafile.inputs).every(file => resolve(file).startsWith(`${cwd}/`)), 'Widget consumer escaped standalone install');
    assert(!Object.keys(widgetsBuild.metafile.inputs).some(file => file.endsWith('.css') && !file.includes('/@coffeehc/xui-theme/')), 'Widgets depend on private CSS');
    await copyFile(`${widgets}/index.html`, `${widgetsOutput}/index.html`);
    await copyFile(require.resolve('@coffeehc/xui-runtime/init.js'), `${widgetsOutput}/theme-init.js`);
    await writeFile(`${widgetsOutput}/metafile.json`, JSON.stringify(widgetsBuild.metafile, null, 2));
    execFileSync('node', [`${root}/node_modules/typescript/bin/tsc`, '--preserveSymlinks','--noEmit', '--strict', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', '--jsx', 'react-jsx', 'widgets/app.tsx'], { cwd, stdio: 'inherit' });
    const foundation = resolve(cwd, 'foundation');
    await cp(`examples/foundation-${kind}`, foundation, { recursive: true });
    const output = resolve(`dist/foundation-${kind}`);
    const built = await build({ entryPoints: { app: `${foundation}/app.${'tsx'}`, 'heavy-panel': `${foundation}/heavy-panel.${'tsx'}` }, outdir: output, chunkNames: 'chunks/[name]-[hash]', bundle: true, splitting: true, format: 'esm', platform: 'browser', target: 'es2022', jsx: 'automatic', minify: true, metafile: true, define: { 'process.env.NODE_ENV': '"production"' } });
    assert(Object.keys(built.metafile.inputs).every(file => resolve(file).startsWith(`${cwd}/`)), 'Foundation consumer escaped its standalone install');
    assert(!Object.keys(built.metafile.inputs).some(file => file.endsWith('/layout.css') && !file.includes('/@coffeehc/xui-theme/')), 'Foundation depends on private demo layout CSS');
    await copyFile(`${foundation}/index.html`, `${output}/index.html`);
    await copyFile(require.resolve('@coffeehc/xui-runtime/init.js'), `${output}/theme-init.js`);
    await copyFile(require.resolve('@coffeehc/xui-theme/floating.css'), `${output}/optional.css`);
    execFileSync('node', [`${root}/node_modules/typescript/bin/tsc`, '--preserveSymlinks','--noEmit', '--strict', '--skipLibCheck', '--target', 'es2022', '--moduleResolution', 'bundler', '--module', 'esnext', '--jsx', 'react-jsx', 'foundation/app.tsx', 'foundation/heavy-panel.tsx'], { cwd, stdio: 'inherit' });
    const initial=initialOutputs(built.metafile,`${output}/app.js`);
    assertNoOptionalEditorEngines(contributingInputs(Object.fromEntries(Object.entries(built.metafile.outputs).filter(([path])=>initial.has(resolve(path))))).map(input=>input.path),'Foundation bootstrap graph');
    let initialJs = 0, initialJsGzip = 0;
    for (const file of initial) {
        const bytes = await readFile(file);
        initialJs += bytes.length;
        initialJsGzip += gzipSync(bytes).length;
    }
    const initBytes = await readFile(`${output}/theme-init.js`);
    initialJs += initBytes.length;
    initialJsGzip += gzipSync(initBytes).length;
    const html = await readFile(`${output}/index.html`);
    const inline = [...html.toString().matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(match => match[1]).filter(Boolean);
    const inlineJs = inline.reduce((sum, text) => sum + Buffer.byteLength(text), 0), inlineJsGzip = inline.reduce((sum, text) => sum + gzipSync(text).length, 0);
    initialJs += inlineJs;
    initialJsGzip += inlineJsGzip;
    const css = await readFile(`${output}/app.css`), cssGzip = gzipSync(css).length;
    assert(cssGzip <= performance.budgets.criticalCssGzip, `Critical CSS gzip budget: ${cssGzip}/${performance.budgets.criticalCssGzip}`);
    assert(initialJsGzip <= performance.budgets['reactInitialJsGzip'], `Initial JS gzip budget: ${initialJsGzip}/${performance.budgets['reactInitialJsGzip']}`);
    assert(!initial.has(`${output}/heavy-panel.js`), 'Optional panel included in initial graph');
    performance.consumers.push({ kind, initialJs, initialJsGzip, inlineJs, inlineJsGzip, htmlGzip: gzipSync(html).length, criticalCss: css.length, criticalCssGzip: cssGzip, initialFiles: [...initial].map(file => file.replace(output + '/', '')).concat('theme-init.js'), optionalPanel: (await readFile(`${output}/heavy-panel.js`)).length });
    await writeFile(`${output}/metafile.json`, JSON.stringify(built.metafile, null, 2));
    for (const entry of ['', '/button']) {
        const only = await build({ stdin: { contents: `import {Button} from '@coffeehc/xui-react${entry}';window.xuiButton=Button;`, resolveDir: cwd, sourcefile: 'button-only.js' }, bundle: true, format: 'esm', minify: true, write: false, metafile: true, platform: 'browser', target: 'es2022', define: { 'process.env.NODE_ENV': '"production"' }, plugins:[denyOptionalEditorEngines()] });
        const contributing = contributingInputs(only.metafile.outputs);
        assertNoOptionalEditorEngines(contributing.map(file=>file.path),`Button-only ${entry||'root'} graph`);
        assert(!contributing.some(file => /\/(?:dialog|tabs|menu|popover|combobox|select|toast)\/|\/dist\/(?:toggle-group|avatar|accordion|scroll-area|calendar|command|widgets-dom|sheet|alert-dialog|context-menu|download|api-key-http|business-log-http|auth|login|login-dom|business-log|business-log-dom|structured-log|structured-log-dom|api-key|api-key-dom|dialog|tabs|menu|menu-layout|navigation|breadcrumbs|carousel|popover|combobox|select|toast)\.js/.test(file.path)), 'Button-only includes unrelated component code');
        assert(!contributing.some(file=>/\/node_modules\/d3(?:-[^/]+)?\//.test(file.path)), 'Button-only includes optional D3 code');
        // 只消费按钮时不保留未使用的组件主题部件表。
        assert(!/\b(?:calendar|upload|treeList):\[/.test(only.outputFiles[0].text),'Button-only retains unused component theme metadata');
        const bytes = only.outputFiles[0].contents, minified = bytes.length, gzip = gzipSync(bytes).length;
        assert(minified <= performance.budgets.buttonMinified && gzip <= performance.budgets.buttonGzip, 'Button-only size budget');
        performance.button.push({ entry: entry || 'root', minified, gzip, contributing: contributing.map(file => ({ ...file, path: file.path.replace(cwd + '/', '') })) });
    }
    performance.components=await measureComponentBudgets(cwd);
    console.log(`${kind}: tarballs installed, built exports and types consumed; no source aliases.`);
}
await writeFile('.artifacts/performance-baseline.json', JSON.stringify(performance, null, 2) + '\n');
assert.equal((await sourceGeneration(root)).sourceSha256,generation,'Source changed during consumer validation');
for(const [file,digest] of consumerSources)assert.equal(await sha256(file),digest,'Consumer compiler modified its main source input');
for(const item of packedPackages)assert.equal(await sha256(resolve(archives,item.path)),item.sha256,'Tarball changed during consumer validation');
const consumer=resolve(runDirectory,'react'),peerNames=['react','react-dom','@base-ui/react'];
const peerPaths=execFileSync('npm',['ls','--all','--parseable',...peerNames],{cwd:consumer,encoding:'utf8'}).trim().split('\n');
const peers={};
for(const name of peerNames){
    const matches=[...new Set(peerPaths.filter(file=>file.endsWith(`/node_modules/${name}`)))];
    assert.equal(matches.length,1,`${name} must have one installed instance`);
    peers[name]=JSON.parse(await readFile(`${matches[0]}/package.json`)).version;
    assert.equal(peers[name],config.devDependencies[name],`${name} version drift`);
}
const optionalPeerVersions={};
for(const name of optionalEditorPeerNames){
    const manifest=JSON.parse(await readFile(resolve(consumer,'node_modules',...name.split('/'),'package.json'),'utf8'));
    assert.equal(manifest.version,config.devDependencies[name],`${name} optional peer version drift`);
    optionalPeerVersions[name]=manifest.version;
}
const receipt={schemaVersion:1,sourceGeneration:generation,packages:packedPackages,publicApiSha256:await sha256(`${archives}/public-api.json`),performanceSha256:await sha256(`${archives}/performance-baseline.json`),consumer:relative(root,consumer),packageJsonSha256:await sha256(`${consumer}/package.json`),packageLockSha256:await sha256(`${consumer}/package-lock.json`),peers,optionalPeers:optionalPeerVersions};
await writeFile(`${archives}/consumer-validation.json.tmp`,JSON.stringify(receipt,null,2)+'\n');
await rename(`${archives}/consumer-validation.json.tmp`,`${archives}/consumer-validation.json`);
console.log('Public layouts, dynamic panel entries, Button-only contribution and gzip gates passed.');
