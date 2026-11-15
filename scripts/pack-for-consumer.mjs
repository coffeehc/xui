import {execFileSync} from 'node:child_process';
import {cp, mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {dirname, resolve} from 'node:path';

/** npm requires a version even for an isolated file: install. Keep that placeholder out of the workspace manifests. */
export async function packForConsumer(directory, destination) {
  const root = resolve('packages', directory);
  const manifest = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'));
  const pack = cwd => JSON.parse(execFileSync('npm', ['pack', '--json', '--pack-destination', destination], {
    cwd, encoding: 'utf8', env: {...process.env, npm_config_cache: '/tmp/xui-npm-cache'},
  }))[0];
  if (manifest.version) return pack(root);

  const stage = await mkdtemp(resolve(destination, 'test-package-'));
  try {
    manifest.version = '0.0.0';
    if (manifest.peerDependencies?.['@coffeehc/xui-runtime'] === 'workspace:*')
      manifest.peerDependencies['@coffeehc/xui-runtime'] = manifest.version;
    for (const file of manifest.files) {
      const target = resolve(stage, file);
      await mkdir(dirname(target), {recursive: true});
      await cp(resolve(root, file), target, {recursive: true});
    }
    await writeFile(resolve(stage, 'package.json'), JSON.stringify(manifest, null, 2) + '\n');
    return pack(stage);
  } finally {
    await rm(stage, {recursive: true, force: true});
  }
}
