import { access, readFile, readdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import ts from 'typescript';
import { checkPublicEntryIndex } from './public-api.mjs';
import { checkFoundationCoverage } from './check-foundation-coverage.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));

/** The adoption report is atomic: unique rows and three checks for each public operation. */
export function checkAdoptionChecklist(source) {
  const ids=new Set();
  for(const line of source.split('\n')) {
    const columns=line.split('|').slice(1,-1).map(value=>value.trim());
    if(!/^[A-Z]+(?:-[A-Z]+)*-(?:\d+|REQ|OK|ERR)$/.test(columns[0]??''))continue;
    if(ids.has(columns[0]))throw Error(`Duplicate adoption check: ${columns[0]}`);
    if(columns.length!==5||columns.some(value=>!value)||!(/\[[^\]]+\]\([^)]+\)/.test(columns[4])))throw Error(`Incomplete adoption check: ${columns[0]}`);
    ids.add(columns[0]);
  }
  const operations=['AUTH-LOGIN','AUTH-REFRESH','AUTH-SESSION','AUTH-LOGOUT','KEY-CAPS','KEY-LIST','KEY-CREATE','KEY-UPDATE','KEY-REVOKE','KEY-DELETE','KEY-SECRET','BLOG-LIST','BLOG-DETAIL','LOG-GROUPS','LOG-RECORDS','LOG-GROUP-RECORDS','LOG-RECORD'];
  for(const operation of operations)for(const outcome of ['REQ','OK','ERR'])if(!ids.has(`${operation}-${outcome}`))throw Error(`Missing adoption check: ${operation}-${outcome}`);
  return ids.size;
}
/** 从实现读取部件声明，防止文档总表只追加新章节却遗漏原入口。 */
export function checkThemeParts(implementation,documentation){
 const ast=ts.createSourceFile('foundation.tsx',implementation,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX),bindings=new Map();
 for(const statement of ast.statements)if(ts.isVariableStatement(statement))for(const item of statement.declarationList.declarations)if(ts.isIdentifier(item.name)&&item.initializer)bindings.set(item.name.text,item.initializer);
 const unwrap=node=>ts.isAsExpression(node)||ts.isParenthesizedExpression(node)?unwrap(node.expression):ts.isIdentifier(node)&&bindings.has(node.text)?unwrap(bindings.get(node.text)):node;
 const declaration=unwrap(bindings.get('componentParts'));
 if(!ts.isObjectLiteralExpression(declaration))throw Error('Component theme parts must be a literal registry');
 const expected=new Map(declaration.properties.map(property=>{
  const array=unwrap(property.initializer);
  if(!ts.isArrayLiteralExpression(array)||array.elements.some(item=>!ts.isStringLiteral(item)))throw Error('Component parts must be literal names');
  return [property.name.text,array.elements.map(item=>item.text).sort()];
 }));
 const table=documentation.split('| 组件 | 公开 part |')[1]?.split('\n\n')[0],actual=new Map();
 if(!table)throw Error('Missing public component parts table');
 for(const line of table.split('\n')){
  const cells=line.split('|').slice(1,-1).map(text=>text.trim());if(cells.length!==2||cells[0].startsWith('---'))continue;
  const parts=cells[1].split('、').map(text=>text.trim()).sort();
  for(const name of cells[0].split('、')){if(actual.has(name))throw Error('Duplicate documented component '+name);actual.set(name,parts);}
 }
 if(expected.size!==actual.size)throw Error('Component theme table must cover the exact registry');
 for(const [name,parts]of expected)if(JSON.stringify(parts)!==JSON.stringify(actual.get(name)))throw Error('Stale component theme parts: '+name);
 return expected.size;
}
export async function checkDocs() {
  const files = ['packages/ui-react/model-profile/README.md', (await readdir(root)).filter(name=>name.endsWith('.md')),
    (await readdir(resolve(root,'docs'),{recursive:true})).filter(name=>name.endsWith('.md')).map(name=>`docs/${name}`),
    (await readdir(resolve(root,'.agents/skills'),{recursive:true})).filter(name=>name.endsWith('.md')).map(name=>`.agents/skills/${name}`)].flat();
  let links = 0;
  for (const file of files) {
    const source = await readFile(resolve(root, file), 'utf8');
    for (const match of source.matchAll(/\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
      const target = match[1].replace(/^<|>$/g, '');
      if (/^(?:[a-z][a-z\d+.-]*:|#)/i.test(target)) continue;
      const path = decodeURIComponent(target.split('#')[0]);
      if (!path) continue;
      try { await access(resolve(root, dirname(file), path)); }
      catch { throw new Error(`${file}: missing relative link ${target}`); }
      links++;
    }
  }
  const skillFile=resolve(root,'.agents/skills/adopt-xui/SKILL.md'),skill=await readFile(skillFile,'utf8'),match=/^---\n([\s\S]*?)\n---\n/.exec(skill);
  if(!match)throw Error('adopt-xui requires YAML frontmatter');
  const metadata=parse(match[1]);
  if(metadata?.name!=='adopt-xui'||typeof metadata.description!=='string'||!metadata.description.trim()||Object.keys(metadata).some(key=>!['name','description'].includes(key))||/TODO|\[placeholder\]/i.test(skill))throw Error('Invalid adopt-xui metadata or unfinished instructions');
  const interfaceConfig=parse(await readFile(resolve(root,'.agents/skills/adopt-xui/agents/openai.yaml'),'utf8'));
  if(!interfaceConfig.interface?.default_prompt?.includes('$adopt-xui'))throw Error('Skill UI prompt must invoke $adopt-xui');
  const publicEntries=await checkPublicEntryIndex(await readFile(resolve(root,'docs/PUBLIC_API.md'),'utf8'));
  const foundationCoverage=await checkFoundationCoverage(root);
  const adoptionChecks=checkAdoptionChecklist(await readFile(resolve(root,'docs/ADOPTION_CHECKLIST.md'),'utf8'));
  const themeComponents=checkThemeParts(await readFile(resolve(root,'packages/ui-react/src/foundation.tsx'),'utf8'),await readFile(resolve(root,'docs/FOUNDATIONS_V5.md'),'utf8'));
  return { files: files.length, links, publicEntries, foundationCoverage:foundationCoverage.exports,skills:1,adoptionChecks,themeComponents };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(await checkDocs());
}
