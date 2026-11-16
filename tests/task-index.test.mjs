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
  assert.match(result.stdout, /Item, MetadataList/);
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

test('task descriptions distinguish the submit gesture, live filtering and opening the chosen row', () => {
  const manual = '手动查询列表';
  const detail = '打开表格行详情并返回原行';
  const live = '输入时即时筛选列表';
  const collection = '配置表格列、分页选择、列表与菜单';
  const cases = [
    ['手动查询列表和行详情', [manual, detail]],
    ['点查询后显示列表，点开一条记录看明细，关掉以后继续操作刚才那一行', [manual, detail]],
    ['先填几个条件，按回车才加载结果；点开其中一条看明细，关闭后焦点回到刚才的按钮', [manual, detail]],
    ['输入关键字时马上过滤当前列表', [live]],
    ['不要即时筛选，按回车才加载结果', [manual]],
    ['边输入边过滤', [live]],
    ['输入时修改草稿，等按下回车键再读取列表', [manual]],
    ['输入时按回车才过滤列表', [manual]],
    ['按回车打开详情', [detail]],
    ['按回车打开行详情，随后加载附件', [detail]],
    ['列表用 DataTable，但无需打开行详情', [manual, collection]],
    ['列显隐和当前页全选，配合勾选菜单', [collection]],
    ['不要手动查询，改用 SearchToolbar', [live]],
    ['不要即时筛选', []],
    ['增强合约列表的查询条件的维度', [manual, live]],
    ['增加筛选条件，按回车才加载结果', [manual]],
    ['增加筛选条件，但不要即时筛选', [manual]],
    ['调整过滤条件，并打开行详情', [manual, live, detail]],
    ['不要添加筛选条件', []],
    ['在成员目录里按部门筛选', [manual, live]],
    ['我需要能搜索客户名称', [manual, live]],
    ['筛选草稿只有提交才生效，同条件再次提交触发局部刷新', [manual]],
    ['按 Enter 才加载结果', [manual]],
  ];
  for (const [query, expected] of cases) {
    const result = find([query]);
    assert.equal(result.status, expected.length ? 0 : 1, query);
    const titles = [...result.stdout.matchAll(/^## (.+)$/gm)].map(match => match[1]);
    assert.deepEqual(titles.sort(), [...expected].sort(), query);
  }
  assert.match(find(['增加筛选项']).stdout, /^先看现有列表何时更新结果/);
  assert.doesNotMatch(find(['增加筛选条件，但不要即时筛选']).stdout, /SearchToolbar/);
  for (const [query, title] of [['希望在报表里读到订单明细', detail], ['在首页展示用户收藏的卡片', '用卡片展示和刷新记录集合']]) {
    const result = find([query]);
    assert.match(result.stdout, /^以下任务与描述的主题相关/);
    assert.deepEqual([...result.stdout.matchAll(/^## (.+)$/gm)].map(match => match[1]), [title]);
  }
  assert.equal(find(['不用订单明细']).status, 1);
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
