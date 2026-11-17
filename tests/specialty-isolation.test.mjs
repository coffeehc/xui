import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';
import {collectPublicAPI} from '../scripts/public-api.mjs';
import {contributingInputs} from '../scripts/bundle-graph.mjs';

const root=process.cwd();
const workspace=JSON.parse(await readFile('package.json','utf8'));
const uiReact=JSON.parse(await readFile('packages/ui-react/package.json','utf8'));
const publicAPI=await collectPublicAPI();
const enginePackage=/^(?:lexical|@lexical\/|@codemirror\/|@lezer\/)/;
const engineInput=/(?:^|\/)node_modules\/(?:lexical|@lexical\/|@codemirror\/|@lezer\/)/;
const engineGuard={name:'reject-optional-editor-engines',setup(context){
 context.onResolve({filter:/^(?:lexical|@lexical\/|@codemirror\/|@lezer\/)/},args=>({errors:[{text:`Unexpected optional editor engine: ${args.path}`}]}));
}};

async function bundleEntry(specifier,plugins=[]){
 return build({stdin:{contents:`import * as Entry from '${specifier}';globalThis.xuiEntry=Entry;`,resolveDir:root,sourcefile:'specialty-isolation.mjs'},bundle:true,write:false,format:'esm',platform:'browser',target:'es2022',metafile:true,plugins});
}
function inputsOf(result){return contributingInputs(result.metafile.outputs).map(input=>input.path.replaceAll('\\','/'));}
function hasPackageInput(path,name){return path.includes(`/node_modules/${name}/`)||path.startsWith(`node_modules/${name}/`);}

test('specialty modules have dedicated public entries and editor APIs stay out of root and lab',()=>{
 const expected=['./richtext','./richtext-view','./richtext-markdown','./code-editor','./emoji-picker','./comments','./schedule','./log-stream','./lab'];
 for(const entry of expected)assert.ok(Object.hasOwn(uiReact.exports,entry),`Missing public specialty entry ${entry}`);
 const rootEntry=publicAPI.find(entry=>entry.package===uiReact.name&&entry.entry==='.'),labEntry=publicAPI.find(entry=>entry.package===uiReact.name&&entry.entry==='./lab');
 assert.ok(rootEntry,'The ui-react root must be present in generated declarations');
 assert.ok(labEntry,'The lab module must be present in generated declarations');
 const rootEditorExports=['RichTextEditor','RichTextView','RichTextSerializationOptions','createRichTextState','markdownToRichTextState','richTextStateToMarkdown','richTextPlainText','CodeEditor'];
 for(const name of rootEditorExports)assert.ok(!rootEntry.symbols.includes(name),`${name} must be imported from a specialty entry`);
 assert.ok(!labEntry.symbols.includes('CodeEditor'),'The lab aggregate must not export CodeEditor');
 const specialty=new Map(publicAPI.filter(entry=>entry.package===uiReact.name).map(entry=>[entry.entry,entry]));
 for(const [entry,names] of [
  ['./richtext',['RichTextEditor','RichTextEditorToolbar','RichTextView']],
  ['./richtext-view',['RichTextView']],
  ['./richtext-markdown',['createRichTextState','markdownToRichTextState','richTextStateToMarkdown','richTextPlainText']],
  ['./code-editor',['CodeEditor']],
 ]){
  assert.ok(specialty.has(entry),`Missing declaration entry ${entry}`);
  for(const name of names)assert.ok(specialty.get(entry).symbols.includes(name),`${entry} must publicly expose ${name}`);
 }

 const optionalEditorPeers=Object.entries(uiReact.peerDependenciesMeta??{}).filter(([name,meta])=>meta.optional===true&&enginePackage.test(name)).map(([name])=>name);
 assert.ok(optionalEditorPeers.includes('lexical'),'Lexical peers must be optional');
 assert.ok(optionalEditorPeers.some(name=>name.startsWith('@lexical/')),'Lexical plugin peers must be optional');
 assert.ok(optionalEditorPeers.some(name=>name.startsWith('@codemirror/')),'CodeMirror peers must be optional');
 for(const name of optionalEditorPeers){
  assert.equal(uiReact.peerDependencies[name],workspace.devDependencies[name],`${name} must use the workspace-pinned optional peer`);
 }
});

test('root, Button, and lab compile without resolving any optional editor engine',async()=>{
 for(const [specifier,label] of [['@coffeehc/xui-react','root'],['@coffeehc/xui-react/button','Button'],['@coffeehc/xui-react/lab','lab']]){
  const result=await bundleEntry(specifier,[engineGuard]);
  const inputs=inputsOf(result);
  assert.ok(inputs.length>0,`${label} must produce an ESM bundle`);
  assert.ok(!inputs.some(path=>engineInput.test(path)),`${label} bundle included an editor engine`);
 }
});

test('rich-text and code-editor entries bundle the real installed engines',async()=>{
 for(const [specifier,expected] of [
  ['@coffeehc/xui-react/richtext',['lexical','@lexical/react']],
  ['@coffeehc/xui-react/richtext-view',['lexical','@lexical/headless']],
  ['@coffeehc/xui-react/richtext-markdown',['lexical','@lexical/headless']],
  ['@coffeehc/xui-react/code-editor',['@codemirror/state','@codemirror/view','@codemirror/commands','@codemirror/language','@lezer/highlight']],
 ]){
  const result=await bundleEntry(specifier);
  const inputs=inputsOf(result);
  assert.ok(inputs.length>0,`${specifier} must produce an ESM bundle`);
  for(const packageName of expected)assert.ok(inputs.some(path=>hasPackageInput(path,packageName)),`${specifier} must bundle the real ${packageName} package`);
 }
});
