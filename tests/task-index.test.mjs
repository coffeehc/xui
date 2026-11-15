import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { collectPublicAPI } from '../scripts/public-api.mjs';

const script = fileURLToPath(new URL('../.agents/skills/adopt-xui/scripts/find-task.mjs', import.meta.url));
const index = new URL('../docs/TASKS.md', import.meta.url);
const find = (args, options = {}) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8', ...options });

test('a combined task finds both recipes and keeps live filtering separate', () => {
  const result = find(['修改条件后点查询，再打开行详情，关闭后回到原行'], { cwd: fileURLToPath(new URL('../docs/', import.meta.url)) });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(new Set(result.stdout.match(/^## .+$/gm)), new Set(['## 手动查询列表', '## 打开表格行详情并返回原行']));
  assert.match(result.stdout, /QueryForm, QueryField/);
  assert.match(result.stdout, /Sheet\.Content\.finalFocus/);
  assert.match(result.stdout, /examples\/query-page-react\/app\.tsx/);
  for (const term of ['即时筛选', 'searchtoolbar']) {
    const live = find([term]);
    assert.equal(live.status, 0, live.stderr);
    assert.match(live.stdout, /^## 输入时即时筛选列表/m);
    assert.doesNotMatch(live.stdout, /QueryForm/);
  }
  assert.equal(find(['机票预订']).status, 1);
});

test('lookup reads the supplied source archive and reports when its index is absent', () => {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const archive = path => execFileSync('tar', ['-cf', '-', path], { cwd: root });
  const result = find(['--archive', '-', '手动查询'], { input: archive('docs/TASKS.md') });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /QueryForm/);
  const missing = find(['--archive', '-', '手动查询'], { input: archive('README.md') });
  assert.equal(missing.status, 2);
  assert.match(missing.stderr, /旧版本/);
  assert.equal(missing.stdout, '');
});

test('every indexed import is a public value and its acceptance IDs exist', async () => {
  const entries = new Map((await collectPublicAPI()).map(entry => [entry.specifier, entry]));
  const source = await readFile(index, 'utf8');
  const checks = await readFile(new URL('ADOPTION_CHECKLIST.md', index), 'utf8');
  const sections = source.split(/^## /m).slice(1);
  assert.ok(sections.length > 0);
  for (const section of sections) {
    const [title] = section.split('\n', 1);
    const imports = [...section.matchAll(/^import\s*\{([^}]+)\}\s*from '([^']+)';/gm)];
    assert.ok(imports.length > 0, title);
    for (const [, names, specifier] of imports) {
      for (const name of names.split(',').map(name => name.trim())) {
        assert.ok(entries.get(specifier)?.values?.includes(name), `${specifier} must export ${name}`);
      }
    }
    const ids = section.match(/\b[A-Z]+(?:-[A-Z]+)*-\d{3}\b/g) ?? [];
    assert.ok(ids.length > 0, title);
    for (const id of ids) assert.ok(checks.includes(`| ${id} |`), id);
  }
});
