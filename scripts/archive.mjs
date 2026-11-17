import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {copyFile,lstat,mkdir,mkdtemp,open,readFile,readdir,realpath,rename,rm,writeFile} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {createGunzip} from 'node:zlib';
import {pipeline} from 'node:stream/promises';
import tar from 'tar-stream';
import {basename,dirname,isAbsolute,relative,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {collectPublicAPI} from './public-api.mjs';
import {sourceGeneration} from './source-generation.mjs';

const directories=['theme','runtime','ui-react'];
const json=file=>readFile(file,'utf8').then(JSON.parse);
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const digest=async file=>hash(await readFile(file));
const writeJSON=(file,value)=>writeFile(file,JSON.stringify(value,null,2)+'\n');
const git=(root,...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:32*1024*1024}).trim();

function safePath(path){
  assert(typeof path==='string'&&path.length>0&&!isAbsolute(path)&&!/[\\\r\n\t]/.test(path)&&!path.split('/').some(part=>part==='..'||part==='.'||part===''),'Unsafe archive path');
  return path;
}

async function files(root,prefix=''){
  const result=[];
  for(const name of await readdir(resolve(root,prefix))){
    const path=safePath(prefix?`${prefix}/${name}`:name),stat=await lstat(resolve(root,path));
    if(stat.isDirectory())result.push(...await files(root,path));
    else {assert(stat.isFile(),`Archive rejects links and special files: ${path}`);result.push(path);}
  }
  return result.sort();
}

/** 仅在内存读取 tar 条目；不解包源码、声明或包文件到另一工作目录。 */
async function readTar(archive){
  const contents=new Map(),names=new Set(),parser=tar.extract();let total=0;
  parser.on('entry',(header,entry,next)=>{
    (async()=>{
      const path=safePath(header.name.replace(/\/$/,''));
      assert(!names.has(path),'Duplicate tar entry');names.add(path);
      assert(['file','directory'].includes(header.type),'Tar contains a link or unsupported entry');
      const chunks=[];
      for await(const chunk of entry){
        total+=chunk.length;
        assert(total<=256*1024*1024,'Archive exceeds the in-memory verification limit');
        chunks.push(chunk);
      }
      if(header.type==='file')contents.set(path,Buffer.concat(chunks));
    })().then(next,error=>parser.destroy(error));
  });
  const input=createReadStream(archive);
  if(/\.(?:tgz|gz)$/.test(archive))await pipeline(input,createGunzip(),parser);
  else await pipeline(input,parser);
  return contents;
}

/** 把归档条目投影成只读 IO，身份算法继续由 source-generation 唯一维护。 */
function sourceReader(root,contents){
  const files=new Map([...contents].map(([path,bytes])=>[resolve(root,path),bytes]));
  return {
    async readFile(path){assert(files.has(path),`Missing archived source file: ${path}`);return files.get(path);},
    async readdir(directory){
      const prefix=directory+'/',names=new Set();
      for(const path of files.keys())if(path.startsWith(prefix))names.add(path.slice(prefix.length).split('/')[0]);
      assert(names.size>0,`Missing archived source directory: ${directory}`);return [...names];
    },
  };
}

/** 三个已测包的字节构成唯一声明输入；虚拟路径只用于 TypeScript 解析。 */
async function packagedFiles(archive,packages){
  const root=resolve(archive,'.packed-declarations'),files=new Map();
  for(const [index,name]of directories.entries()){
    const contents=await readTar(resolve(archive,safePath(packages[index].path)));
    assert([...contents.keys()].every(path=>path.startsWith('package/')),`Unexpected package archive root: ${[...contents.keys()].slice(0,8).join(',')}`);
    for(const [path,bytes]of contents)files.set(resolve(root,'packages',name,path.slice('package/'.length)),bytes);
  }
  return {root,files,read(path){const value=files.get(resolve(root,path));assert(value!==undefined,`Missing packaged file: ${path}`);return value;}};
}

async function metadata(root,path){return {path,sha256:await digest(resolve(root,path))};}

/** Verify a copied archive without relying on the current checkout, dist, or receipt. */
export async function verifyArchive(directory){
  const archive=resolve(directory),actual=await files(archive),lines=(await readFile(resolve(archive,'SHA256SUMS'),'utf8')).trim().split('\n'),listed=[];
  for(const line of lines){
    const match=/^([a-f0-9]{64})  (.+)$/.exec(line);assert(match,'Invalid SHA256SUMS line');
    const path=safePath(match[2]);assert.notEqual(path,'SHA256SUMS','Checksum list cannot hash itself');
    assert.equal(await digest(resolve(archive,path)),match[1],`Checksum mismatch: ${path}`);listed.push(path);
  }
  assert.deepEqual(listed,actual.filter(path=>path!=='SHA256SUMS'),'SHA256SUMS must cover every file exactly once in sorted order');
  await readFile(resolve(archive,'README.md'));
  const manifest=await json(resolve(archive,'manifest.json'));
  assert.equal(manifest.schemaVersion,1,'Unsupported archive schema');
  assert.match(manifest.commit,/^[a-f0-9]{40}$/);assert.match(manifest.sourceGeneration,/^[a-f0-9]{64}$/);
  for(const [key,path]of Object.entries({source:'source/xui-source.tar',generation:'metadata/source-generation.json',publicApi:'metadata/public-api.json',consumer:'metadata/consumer-validation.json',performance:'metadata/performance-baseline.json'}))assert.equal(manifest[key].path,path);
  assert.equal(manifest.packages.length,directories.length,'Exactly three packages are required');
  for(const item of [manifest.source,manifest.generation,manifest.publicApi,manifest.consumer,manifest.performance,...manifest.packages])assert.equal(await digest(resolve(archive,safePath(item.path))),item.sha256,`Manifest digest mismatch: ${item.path}`);

  const sourceTar=resolve(archive,manifest.source.path),input=await open(sourceTar,'r');let commit;
  try{commit=execFileSync('git',['get-tar-commit-id'],{stdio:[input.fd,'pipe','pipe'],encoding:'utf8'}).trim();}finally{await input.close();}
  assert.equal(commit,manifest.commit,'Source tar commit mismatch');
  const source=await readTar(sourceTar),sourceRoot=resolve(archive,'.source-identity');
  const generation=await sourceGeneration(sourceRoot,sourceReader(sourceRoot,source));
  assert.equal(generation.sourceSha256,manifest.sourceGeneration,'Archived source generation mismatch');
  assert.deepEqual(await json(resolve(archive,manifest.generation.path)),{sourceGeneration:generation.sourceSha256,sourceFiles:generation.sourceFiles});
  const sourceBytes=path=>{const value=source.get(path);assert(value!==undefined,`Missing archived source file: ${path}`);return value;};
  const receipt=await json(resolve(archive,manifest.consumer.path));
  assert.equal(receipt.schemaVersion,1);assert.equal(receipt.sourceGeneration,manifest.sourceGeneration);
  assert.equal(receipt.publicApiSha256,manifest.publicApi.sha256);assert.equal(receipt.performanceSha256,manifest.performance.sha256);
  const packed=await packagedFiles(archive,manifest.packages);
  for(const [index,name]of directories.entries()){
    const item=manifest.packages[index],expectedName=`@coffeehc/xui-${name==='ui-react'?'react':name}`;
    assert.equal(item.name,expectedName);assert.equal(item.version,manifest.version);
    assert.equal(item.path,`tarballs/coffeehc-xui-${name==='ui-react'?'react':name}-${manifest.version}.tgz`);
    const prefix=`packages/${name}`,manifestBytes=packed.read(prefix+'/package.json'),pkg=JSON.parse(manifestBytes);
    assert.deepEqual(manifestBytes,sourceBytes(prefix+'/package.json'),'Source/packed manifest drift');
    assert.equal(pkg.name,item.name);assert.equal(pkg.version,manifest.version);
    assert.equal(JSON.parse(packed.read(prefix+'/dist/build.json')).sourceSha256,manifest.sourceGeneration,'Mixed package generations');
    assert(![...packed.files.keys()].some(path=>path.startsWith(resolve(packed.root,prefix,'src')+'/')),'Packed package contains sources');
    for(const value of Object.values(pkg.exports))for(const target of typeof value==='string'?[value]:[value.import,value.types]){
      assert(target?.startsWith('./dist/'),'Unsupported public target');safePath(target.slice(2));packed.read(prefix+'/'+target.slice(2));
    }
    const checked=receipt.packages.filter(entry=>entry.name===item.name);assert.equal(checked.length,1);
    assert.deepEqual(checked[0],{name:item.name,version:item.version,path:basename(item.path),sha256:item.sha256},'Consumer used different packages');
  }
  assert.equal(receipt.packages.length,3);
  const react=JSON.parse(packed.read('packages/ui-react/package.json'));
  assert.equal(react.peerDependencies['@coffeehc/xui-runtime'],manifest.version,'Runtime peer must match package version');
  assert(sourceBytes('docs/DESIGN.md').toString('utf8').includes(`规范版本：${manifest.version}。`),'DESIGN/package version mismatch');
  const api={entries:await collectPublicAPI({root:packed.root,files:packed.files})};
  assert.deepEqual(await json(resolve(archive,manifest.publicApi.path)),api,'API metadata differs from actual packaged declarations');
  assert.equal(manifest.publicApi.entries,api.entries.length);
  const lock=await json(resolve(archive,'metadata/consumer/package-lock.json')),config=JSON.parse(sourceBytes('package.json'));
  assert.equal(await digest(resolve(archive,'metadata/consumer/package.json')),receipt.packageJsonSha256);
  assert.equal(await digest(resolve(archive,'metadata/consumer/package-lock.json')),receipt.packageLockSha256);
  const optional=Object.fromEntries(Object.entries(react.peerDependenciesMeta??{}).filter(([,meta])=>meta.optional).map(([name])=>[name,react.peerDependencies[name]]));
  assert.deepEqual(receipt.optionalPeers??{},optional,'Optional peer receipt differs from the packaged manifest');
  for(const [name,version]of Object.entries({...receipt.peers,...optional})){
    assert.equal(version,config.devDependencies[name]);
    const matches=Object.entries(lock.packages).filter(([path])=>path.endsWith(`node_modules/${name}`));
    assert.equal(matches.length,1,`${name} must remain a single consumer instance`);assert.equal(matches[0][1].version,version);
  }
  for(const name of ['react','react-dom','@base-ui/react'])assert.equal(receipt.peers[name],config.devDependencies[name]);
  for(const item of manifest.packages)assert.equal(lock.packages[`node_modules/${item.name}`].version,manifest.version);
  assert.deepEqual(manifest.evidence,actual.filter(path=>path.startsWith('validation/')),'Evidence inventory mismatch');
  return {directory:archive,commit:manifest.commit,version:manifest.version,sourceGeneration:manifest.sourceGeneration,publicEntries:api.entries.length,checksumEntries:listed.length,sha256sums:await digest(resolve(archive,'SHA256SUMS'))};
}

/** Publish one immutable, completely verified snapshot. Never repair an existing directory. */
export async function createArchive({root=process.cwd(),evidence=[]}={}){
  root=await realpath(root);assert.equal(git(root,'rev-parse','--show-toplevel'),root,'Run archive at the repository root');
  const clean=()=>assert.equal(git(root,'status','--porcelain','--untracked-files=no'),'','Commit tracked changes before archiving');
  clean();
  assert((await json(resolve(root,'packages/theme/package.json'))).version,'Development snapshot has no release version; use test:consumer until the release is versioned');
  const commit=git(root,'rev-parse','HEAD'),destination=resolve(root,`.artifacts/public-${commit}`);
  await assert.rejects(lstat(destination),{code:'ENOENT'},'Archive already exists; use archive:verify, never overwrite');
  const generation=await sourceGeneration(root),receipt=await json(resolve(root,'.artifacts/consumer-validation.json'));
  assert.equal(receipt.sourceGeneration,generation.sourceSha256,'Run build and test:consumer for this source generation');
  await mkdir(resolve(root,'.artifacts'),{recursive:true});const stage=await mkdtemp(resolve(root,'.artifacts/archive-'));
  try{
    for(const dir of ['metadata/consumer','tarballs','source','validation'])await mkdir(resolve(stage,dir),{recursive:true});
    git(root,'archive','--format=tar',`--output=${resolve(stage,'source/xui-source.tar')}`,commit);
    const packages=[];
    for(const name of directories){
      const pkg=await json(resolve(root,'packages',name,'package.json')),filename=`coffeehc-xui-${name==='ui-react'?'react':name}-${pkg.version}.tgz`;
      await copyFile(resolve(root,'.artifacts',filename),resolve(stage,'tarballs',filename));
      packages.push({name:pkg.name,version:pkg.version,...await metadata(stage,`tarballs/${filename}`)});
    }
    await writeJSON(resolve(stage,'metadata/source-generation.json'),{sourceGeneration:generation.sourceSha256,sourceFiles:generation.sourceFiles});
    const packed=await packagedFiles(stage,packages);
    for(const name of directories){
      const prefix=`packages/${name}/`,local=resolve(root,'packages',name);
      const distFiles=[...packed.files.keys()].filter(path=>path.startsWith(resolve(packed.root,prefix,'dist')+'/')).map(path=>path.slice(resolve(packed.root,prefix,'dist').length+1)).sort();
      assert.deepEqual(distFiles,await files(resolve(local,'dist')),'Packed dist inventory differs');
      for(const file of ['package.json',...distFiles.map(file=>`dist/${file}`)])assert.deepEqual(packed.read(prefix+file),await readFile(resolve(local,file)),`Stale packed file: ${name}/${file}`);
    }
    await writeJSON(resolve(stage,'metadata/public-api.json'),{entries:await collectPublicAPI({root:packed.root,files:packed.files})});
    await copyFile(resolve(root,'.artifacts/consumer-validation.json'),resolve(stage,'metadata/consumer-validation.json'));
    await copyFile(resolve(root,'.artifacts/performance-baseline.json'),resolve(stage,'metadata/performance-baseline.json'));
    safePath(receipt.consumer);assert(receipt.consumer.startsWith('.consumers/'),'Consumer receipt must point to a standalone install');
    for(const file of ['package.json','package-lock.json'])await copyFile(resolve(root,receipt.consumer,file),resolve(stage,'metadata/consumer',file));
    for(const input of evidence){
      const source=resolve(root,input),name=safePath(basename(source));assert(!relative(root,source).startsWith('..')&&source!==root,'Evidence must be inside xui');
      assert(!stage.startsWith(source+'/'),'Evidence cannot contain the archive staging directory');
      const target=resolve(stage,'validation',name);await assert.rejects(lstat(target),{code:'ENOENT'},'Duplicate evidence name');
      const stat=await lstat(source);assert(stat.isFile()||stat.isDirectory(),'Evidence must be regular files/directories');
      if(stat.isDirectory())for(const file of await files(source)){assert(!file.split('/').some(part=>['node_modules','.git'].includes(part)),'Do not archive dependency or Git stores');await mkdir(dirname(resolve(target,file)),{recursive:true});await copyFile(resolve(source,file),resolve(target,file));}
      else await copyFile(source,target);
    }
    const api=await json(resolve(stage,'metadata/public-api.json'));
    const manifest={schemaVersion:1,commit,version:packages[0].version,sourceGeneration:generation.sourceSha256,packages,
      source:await metadata(stage,'source/xui-source.tar'),generation:await metadata(stage,'metadata/source-generation.json'),
      publicApi:{...await metadata(stage,'metadata/public-api.json'),entries:api.entries.length},
      consumer:await metadata(stage,'metadata/consumer-validation.json'),performance:await metadata(stage,'metadata/performance-baseline.json'),
      evidence:(await files(stage)).filter(path=>path.startsWith('validation/'))};
    await writeJSON(resolve(stage,'manifest.json'),manifest);
    await writeFile(resolve(stage,'README.md'),`# XUI ${manifest.version} formal archive\n\nCommit: ${commit}\nSource generation: ${manifest.sourceGeneration}\n\nGenerated by pnpm archive. manifest.json (schemaVersion 1) binds three exact tested tarballs, source/xui-source.tar, metadata/source-generation.json and metadata/public-api.json (${api.entries.length} entries). The API file retains the {entries} format and is derived from packed declarations.\n\nAll SHA-256 digests hash complete file bytes. Source generation hashes each sorted UTF-8 sourceFiles path followed by its exact bytes, without separators, using the build algorithm. SHA256SUMS covers every regular file except itself; its own digest is printed by archive:verify.\n\nRun pnpm archive:verify <directory> from an installed xui checkout to verify a copied archive without depending on that checkout's source or dist. Existing archives are never overwritten. No npm publish, product upgrade or browser/backend acceptance is implied. metadata/consumer-validation.json records successful formal consumer validation; optional validation/ files preserve only the explicitly supplied evidence, without inventing test counts.\n`);
    const sums=[];for(const file of await files(stage))sums.push(`${await digest(resolve(stage,file))}  ${file}\n`);
    await writeFile(resolve(stage,'SHA256SUMS'),sums.join(''));
    const result=await verifyArchive(stage);
    assert.equal((await sourceGeneration(root)).sourceSha256,generation.sourceSha256,'Source changed during archive creation');clean();assert.equal(git(root,'rev-parse','HEAD'),commit,'HEAD changed during archive creation');
    await rename(stage,destination);return {...result,directory:destination};
  }finally{await rm(stage,{recursive:true,force:true});}
}

if(import.meta.url===pathToFileURL(process.argv[1]??'').href){
  try{
    const args=process.argv.slice(2);
    if(args[0]==='--verify'){
      assert.equal(args.length,2,'Usage: pnpm archive:verify <directory>');console.log(JSON.stringify(await verifyArchive(args[1]),null,2));
    }else{
      const evidence=[];for(let i=0;i<args.length;i+=2){assert.equal(args[i],'--evidence','Usage: pnpm archive [--evidence <file-or-directory>]');assert(args[i+1],'Missing evidence path');evidence.push(args[i+1]);}
      console.log(JSON.stringify(await createArchive({evidence}),null,2));
    }
  }catch(error){console.error(`Archive failed: ${error.message}`);process.exitCode=1;}
}
