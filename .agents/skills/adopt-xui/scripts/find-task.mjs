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

function readTask(section) {
  const [title, ...lines] = section.split('\n');
  const termsAfter = label => lines.find(line => line.startsWith(label))?.slice(label.length).toLowerCase().split('、') ?? [];
  const names = Array.from(section.matchAll(/^import\s*\{([^}]+)\}\s*from /gm))
    .flatMap(match => match[1].trim().split(/\s*,\s*/));
  return {
    section, title,
    terms: new Set([title.toLowerCase(), ...termsAfter('关键词：'), ...names.map(name => name.toLowerCase())]),
    triggers: termsAfter('触发动作：'), outcomes: termsAfter('预期结果：'), topics: termsAfter('相关主题：'),
  };
}

function queryParts(query, tasks) {
  const triggers = [...new Set(tasks.flatMap(task => task.triggers))].sort((a, b) => b.length - a.length);
  const escaped = triggers.map(word => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const actionPattern = triggers.length ? new RegExp('(' + escaped.join('|') + ')', 'gu') : null;
  const parts = [];
  // A contrast starts a new request, even if the preceding request was excluded.
  for (const clause of query.split(/[，,。;；!！?？\n]+|而是|改为|改用|但(?:是)?|只(?:需要|需|要|想|在)|\b(?:but|instead)\b/u)) {
    const negative = /不(?:要|想|希望|需要|用|做|使用|启用|采用)|无需|请勿|避免|禁止|\b(?:without|not|no)\b/u.exec(clause);
    const spans = negative
      ? [clause.slice(0, negative.index), clause.slice(negative.index + negative[0].length)]
      : [clause];
    for (const [index, text] of spans.entries()) {
      if (!text.trim()) continue;
      // Each trigger owns only the words up to the next trigger in this clause.
      // In “输入时按回车才过滤” the filtering belongs to the Enter key.
      const words = actionPattern ? text.split(actionPattern) : [];
      const actions = [];
      for (let i = 1; i < words.length; i += 2) actions.push({ trigger: words[i], result: words[i + 1] });
      parts.push({ text, english: ' ' + text.replace(/[^a-z0-9]+/g, ' ').trim() + ' ', excluded: index === 1, actions });
    }
  }
  return parts;
}

function searchScore(task, query, parts) {
  let score = query.length >= 2 && task.title.toLowerCase().includes(query) ? query.length : 0;
  for (const part of parts) {
    let matched = 0;
    for (const term of task.terms) {
      const hit = /^[a-z0-9 ]+$/.test(term) ? part.english.includes(` ${term} `) : part.text.includes(term);
      if (hit) matched += term.length;
    }
    for (const { trigger, result } of part.actions) {
      if (task.triggers.includes(trigger) && task.outcomes.some(word => result.includes(word))) matched += trigger.length;
    }
    if (part.excluded && matched) return -1;
    score += matched;
  }
  return score;
}

function includeAlternatives(introduction, parts, ranked) {
  const guidance = [];
  for (const line of introduction.split('\n')) {
    const [, terms, links, reason] = line.split('|').map(cell => cell.trim());
    if (!links?.includes('](#')) continue;
    const relevant = terms.split('、').some(term => parts.some(part => !part.excluded && part.text.includes(term)));
    if (!relevant) continue;
    const titles = new Set(Array.from(links.matchAll(/\[([^\]]+)\]\(#/g), link => link[1]));
    const candidates = ranked.filter(match => titles.has(match.task.title) && match.score >= 0);
    if (!candidates.length || candidates.some(match => match.score > 0)) continue;
    for (const candidate of candidates) candidate.score = 1;
    if (candidates.length > 1) guidance.push(reason);
  }
  return guidance;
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
  const [introduction, ...sections] = readIndex(values.archive).split(/^## /m);
  const tasks = sections.map(section => readTask(section.trimEnd()));
  const query = positionals.join(' ').normalize('NFKC').trim().toLowerCase();
  if (!query) {
    console.log(tasks.map(task => task.title).join('\n'));
    return;
  }
  const parts = queryParts(query, tasks);
  const ranked = tasks.map(task => ({ task, score: searchScore(task, query, parts) }));
  const guidance = includeAlternatives(introduction, parts, ranked);
  let matches = ranked.filter(match => match.score > 0).sort((a, b) => b.score - a.score);
  if (!matches.length) {
    matches = ranked.filter(({ task, score }) => {
      if (score < 0) return false;
      const mentions = parts.filter(part => task.topics.some(topic => part.text.includes(topic)));
      return mentions.length > 0 && mentions.every(part => !part.excluded);
    });
    if (matches.length) guidance.push('以下任务与描述的主题相关，请核对操作方式和示例。');
  }
  if (!matches.length) {
    console.error('未找到匹配任务。省略查询词可列出当前索引，其他用法可查同版本 docs/COMPONENTS.md。');
    process.exitCode = 1;
    return;
  }
  console.log([...guidance, ...matches.map(({ task }) => '## ' + task.section)].join('\n\n'));
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
