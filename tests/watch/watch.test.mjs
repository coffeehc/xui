import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile,rm,rename} from 'node:fs/promises';
import {resolve} from 'node:path';
import {spawn,execFileSync} from 'node:child_process';
import {sourceGeneration} from '../../scripts/source-generation.mjs';
import {checkContract} from '../../scripts/tokens.mjs';
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
// An edit to package metadata must rebuild even in an unversioned checkout.
function editDescription(text) {
  const manifest = JSON.parse(text);
  manifest.description = (manifest.description ?? '') + ' watch';
  return JSON.stringify(manifest, null, 2) + '\n';
}
// Every checkpoint rebuilds all public examples; added choice/input fixtures increase the
// total work. Keep each build's 30-second deadline and every recovery assertion unchanged.
test('real watch rebuilds CSS, tokens, TSX, declarations and init; errors preserve the last generation and recover', {timeout:300000},async()=>{
 // 只验证当前工作区，内存中保存待改文件的原文；不复制源码或另建构建版本。
 const fixture=process.cwd(),originals=new Map(),initialGeneration=(await sourceGeneration()).sourceSha256;let child,log='';
 const paths=['docs/DESIGN.md','docs/design-source.json','packages/theme/src/button.css','packages/runtime/src/theme-service.ts','packages/runtime/src/theme.ts','packages/ui-react/src/button.tsx','scripts/tokens.mjs','packages/ui-react/package.json'];
 for(const path of paths)originals.set(path,await readFile(path));
 try{
  await rm(resolve(fixture,'.artifacts/watch-status.json'),{force:true});
  child=spawn(process.execPath,['scripts/watch.mjs'],{cwd:fixture,stdio:['ignore','pipe','pipe']});child.stdout.on('data',chunk=>log+=chunk);child.stderr.on('data',chunk=>log+=chunk);
  const status=async(predicate)=>{const end=Date.now()+30000;while(Date.now()<end){try{const state=JSON.parse(await readFile(resolve(fixture,'.artifacts/watch-status.json'),'utf8'));if(predicate(state))return state;}catch{}await sleep(100);}throw Error(`Watch timed out: ${log.slice(-4000)}`);};
  let current=await status(state=>state.state==='success');
  const pages=JSON.parse(await readFile('examples/foundations-v5-react/pages.json','utf8'));
  for(const key of Object.keys(pages))assert.match(await readFile(`dist/foundations-v5-react/pages/${key}.js`,'utf8'),/export/);
  for(const part of new Set(Object.values(pages).flatMap(page=>page.styles)))assert.ok((await readFile(`dist/foundations-v5-react/styles/${part}.css`)).length>0);
  assert.match(await readFile(resolve(fixture,'dist/foundation-react/app.css'),'utf8'),/xui-shell/);
  for(const kind of ['react']){assert.match(await readFile(resolve(fixture,`dist/login-${kind}/app.css`),'utf8'),/xui-login-card/);assert.match(await readFile(resolve(fixture,`dist/business-log-${kind}/reference.html`),'utf8'),/html/);}
  for(const kind of ['react']){assert.match(await readFile(resolve(fixture,`dist/grouped-search-${kind}/app.js`),'utf8'),/xui-grouped-combobox/);assert.match(await readFile(resolve(fixture,`dist/grouped-search-${kind}/app.css`),'utf8'),/xui-disclosure-indicator/);assert.match(await readFile(resolve(fixture,`dist/grouped-search-${kind}/index.html`),'utf8'),/可折叠分组搜索/);}
  for(const kind of ['react']){assert.match(await readFile(resolve(fixture,`dist/search-toolbar-${kind}/app.js`),'utf8'),/xui-search-toolbar/);assert.match(await readFile(resolve(fixture,`dist/search-toolbar-${kind}/app.css`),'utf8'),/xui-search-toolbar-search/);}
  for(const kind of ['react']){assert.match(await readFile(resolve(fixture,`dist/display-${kind}/app.js`),'utf8'),/xui-copyable/);assert.match(await readFile(resolve(fixture,`dist/display-${kind}/app.css`),'utf8'),/xui-image/);}
  for(const kind of ['react']){assert.match(await readFile(resolve(fixture,`dist/choice-group-${kind}/app.js`),'utf8'),/xui-choice-group/);assert.match(await readFile(resolve(fixture,`dist/text-inputs-${kind}/app.js`),'utf8'),/aria-valuenow/);assert.match(await readFile(resolve(fixture,`dist/text-inputs-${kind}/app.css`),'utf8'),/xui-input-group/);}
  for(const kind of ['react']){assert.match(await readFile(resolve(fixture,`dist/admin-setup-${kind}/app.js`),'utf8'),/xui-login-submit/);assert.match(await readFile(resolve(fixture,`dist/admin-setup-${kind}/app.css`),'utf8'),/xui-login-card/);}
  const edit=async(path,transform)=>{const full=resolve(fixture,path);await writeFile(full,transform(await readFile(full,'utf8')));const prior=current.sourceSha256;current=await status(state=>state.state==='success'&&state.sourceSha256!==prior);for(const name of ['theme','runtime','ui-react'])assert.equal(JSON.parse(await readFile(resolve(fixture,`packages/${name}/dist/build.json`))).sourceSha256,current.sourceSha256);};
  const designPath=resolve(fixture,'docs/DESIGN.md'),metadataPath=resolve(fixture,'docs/design-source.json'),design=(await readFile(designPath,'utf8')).replace(':root {',':root {\n  /* watch-token-proof */'),metadata=JSON.parse(await readFile(metadataPath,'utf8'));
  metadata.defaultCssSha256=createHash('sha256').update(checkContract(design).css).digest('hex');
  await Promise.all([writeFile(designPath,design),writeFile(metadataPath,JSON.stringify(metadata,null,2)+'\n')]);
  const priorDesign=current.sourceSha256;current=await status(state=>state.state==='success'&&state.sourceSha256!==priorDesign);
  for(const name of ['theme','runtime','ui-react'])assert.equal(JSON.parse(await readFile(resolve(fixture,`packages/${name}/dist/build.json`))).sourceSha256,current.sourceSha256);
  assert.match(await readFile(resolve(fixture,'packages/theme/dist/tokens.css'),'utf8'),/watch-token-proof/);
  await edit('packages/theme/src/button.css',text=>text.replace(/\n\}\s*$/, '\n  /* watch-css-proof */\n}\n'));
  assert.match(await readFile(resolve(fixture,'packages/theme/dist/button.css'),'utf8'),/watch-css-proof/);
  await edit('packages/runtime/src/theme-service.ts',text=>text.replace('ui.theme.mode','watch.theme.mode'));
  await edit('packages/runtime/src/theme.ts',text=>text+'\nexport const watchTypeProof: string = "changed";\n');
  assert.match(await readFile(resolve(fixture,'packages/runtime/dist/theme.d.ts'),'utf8'),/watchTypeProof/);
  assert.match(await readFile(resolve(fixture,'packages/runtime/dist/init.js'),'utf8'),/watch.theme.mode/);
  await edit('packages/ui-react/src/button.tsx',text=>text+'\nexport function WatchControlProof(){return <span>watch-control</span>;}\n');
  assert.match(await readFile(resolve(fixture,'packages/ui-react/dist/button.js'),'utf8'),/watch-control/);
  assert.match(await readFile(resolve(fixture,'packages/ui-react/dist/button.d.ts'),'utf8'),/WatchControlProof/);
  await edit('scripts/tokens.mjs',text=>text.replace('  await mkdir(outputDirectory', "  files['tokens.css'] += '\\n/* watch-script-proof */\\n';\n  await mkdir(outputDirectory"));
  assert.match(await readFile(resolve(fixture,'packages/theme/dist/tokens.css'),'utf8'),/watch-script-proof/);
  await edit('packages/ui-react/package.json',editDescription);
  const button=resolve(fixture,'packages/ui-react/src/button.tsx');
  await writeFile(button+'.next',(await readFile(button,'utf8'))+'\n// 原子保存验证\n');
  await rename(button+'.next',button);const beforeButton=current.sourceSha256;current=await status(state=>state.state==='success'&&state.sourceSha256!==beforeButton);
  await edit('packages/ui-react/src/button.tsx',text=>text.replace('watch-control','watch-control-after-atomic'));
  assert.match(await readFile(resolve(fixture,'packages/ui-react/dist/button.js'),'utf8'),/watch-control-after-atomic/);
  const manifest=resolve(fixture,'packages/ui-react/package.json');
  await writeFile(manifest+'.next',editDescription(await readFile(manifest,'utf8')));
  await rename(manifest+'.next',manifest);const beforeAtomic=current.sourceSha256;current=await status(state=>state.state==='success'&&state.sourceSha256!==beforeAtomic);
  await edit('packages/ui-react/package.json',editDescription);
  const good=await readFile(resolve(fixture,'packages/runtime/src/theme.ts'),'utf8'),sha=current.sourceSha256;
  await writeFile(resolve(fixture,'packages/runtime/src/theme.ts'),good+'\nconst failedTypeProof: string = 4;\n');
  await status(state=>state.state==='error');assert.equal(JSON.parse(await readFile(resolve(fixture,'.artifacts/latest-build.json'))).sourceSha256,sha);assert.equal(JSON.parse(await readFile(resolve(fixture,'packages/runtime/dist/build.json'))).sourceSha256,sha);
  await writeFile(resolve(fixture,'packages/runtime/src/theme.ts'),good+'\n// 恢复后的构建代次\n');
  current=await status(state=>state.state==='success'&&state.sourceSha256!==sha);assert.match(log,/BUILD_ERROR/);assert.match(log,/BUILD_SUCCESS/);
 }finally{
  if(child){child.kill('SIGTERM');await Promise.race([new Promise(resolve=>child.once('exit',resolve)),sleep(2000)]);if(child.exitCode===null)child.kill('SIGKILL');}
  for(const [path,contents]of originals)await writeFile(path,contents);
  for(const path of paths)await rm(path+'.next',{force:true});
  assert.equal((await sourceGeneration()).sourceSha256,initialGeneration,'Watch must restore the exact original source generation');
  // 清理同时恢复正常包与预览，不能把测试中间代次交给下一步消费者。
  execFileSync(process.execPath,['scripts/dev-build.mjs'],{cwd:fixture,stdio:'pipe',timeout:30000});
  const restored=JSON.parse(await readFile('.artifacts/dev-build-result.json','utf8'));
  assert.equal(restored.sourceSha256,initialGeneration);
  for(const name of ['theme','runtime','ui-react'])assert.equal(JSON.parse(await readFile(`packages/${name}/dist/build.json`)).sourceSha256,initialGeneration);
  await writeFile('.artifacts/watch-status.json',JSON.stringify({state:'success',...restored}));
 }
});
