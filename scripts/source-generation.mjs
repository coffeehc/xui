import {createHash} from 'node:crypto';
import {readdir,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';

/** The existing build identity: sorted UTF-8 relative path, then exact file bytes. */
/** 构建与归档共用同一身份算法；归档可提供只读内存 IO，不落地第二份源码。 */
export async function sourceGeneration(root=process.cwd(),io={readdir,readFile}){
  const files=['docs/DESIGN.md','package.json','tsconfig.json','packages/ui-react/model-profile/README.md',
    ...(await io.readdir(resolve(root,'scripts'))).filter(name=>name.endsWith('.mjs')).map(name=>`scripts/${name}`),
    ...(await io.readdir(resolve(root,'packages/theme/src'))).map(name=>`packages/theme/src/${name}`),'packages/theme/package.json'];
  for(const name of ['runtime','ui-react'])files.push(...(await io.readdir(resolve(root,`packages/${name}/src`))).filter(file=>/\.(?:tsx?|json)$/.test(file)).map(file=>`packages/${name}/src/${file}`),`packages/${name}/package.json`);
  const hash=createHash('sha256');
  for(const file of files.sort())hash.update(file).update(await io.readFile(resolve(root,file)));
  return {sourceSha256:hash.digest('hex'),sourceFiles:files};
}
