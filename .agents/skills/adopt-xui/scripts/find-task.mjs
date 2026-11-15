import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

const usage = '用法：node find-task.mjs [--archive <归档目录>/source/xui-source.tar] [任务描述或组件名]';
const indexPath = 'docs/TASKS.md';

function readIndex(archive) {
  if (!archive) return readFileSync(new URL('../../../../docs/TASKS.md', import.meta.url), 'utf8');
  try {
    return execFileSync('tar', ['-xOf', archive, indexPath], {
      encoding: 'utf8', stdio: ['inherit', 'pipe', 'pipe'],
    });
  } catch (cause) {
    throw new Error(`无法从 ${archive} 读取 ${indexPath}。请检查归档路径；旧版本可查同一归档的 docs/ADOPTION.md 和 docs/COMPONENTS.md。`, { cause });
  }
}

function searchScore(section, query) {
  const [title] = section.split('\n', 1);
  const aliases = section.match(/^关键词：(.+)$/m)?.[1].split('、') ?? [];
  const names = Array.from(section.matchAll(/^import\s*\{([^}]+)\}\s*from /gm))
    .flatMap(match => match[1].trim().split(/\s*,\s*/));
  const terms = new Set([title, ...aliases, ...names].map(term => term.toLowerCase()));
  const english = ' ' + query.replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
  let score = 0;
  for (const term of terms) {
    const hit = /^[a-z0-9 ]+$/.test(term) ? english.includes(` ${term} `) : query.includes(term);
    if (hit) score += term.length;
  }
  // A short topic such as “列表” can also find a more specific task title.
  if (query.length >= 2 && title.toLowerCase().includes(query)) score += query.length;
  return score;
}

function main() {
  const { values, positionals } = parseArgs({
    options: { archive: { type: 'string' }, help: { type: 'boolean', short: 'h' } },
    allowPositionals: true,
  });
  if (values.help) {
    console.log(usage);
    return;
  }
  const sections = readIndex(values.archive).split(/^## /m).slice(1).map(section => section.trimEnd());
  const query = positionals.join(' ').normalize('NFKC').trim().toLowerCase();
  if (!query) {
    console.log(sections.map(section => section.split('\n', 1)[0]).join('\n'));
    return;
  }
  const matches = sections.map(section => ({ section, score: searchScore(section, query) }))
    .filter(match => match.score > 0).sort((a, b) => b.score - a.score);
  if (!matches.length) {
    console.error('未找到匹配任务。省略查询词可列出当前索引，其他用法可查同版本 docs/COMPONENTS.md。');
    process.exitCode = 1;
    return;
  }
  console.log(matches.map(({ section }) => '## ' + section).join('\n\n'));
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
