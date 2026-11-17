import { readFile,access } from 'node:fs/promises';
import { relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = fileURLToPath(new URL('../', import.meta.url));
const indexPath = resolve(root, 'packages/ui-react/src/index.tsx');
const foundationPath = resolve(root, 'packages/ui-react/src/foundation.tsx');
const coveragePath = resolve(root, 'docs/FOUNDATION_COVERAGE.md');
const validCategories = new Set(['主题直连', '组合覆盖', '服务/上下文', '结构/实用', '后置专项']);

function isTypeOnlyExport(symbol) {
  return symbol.declarations?.every(declaration => ts.isExportSpecifier(declaration)
    && (declaration.isTypeOnly || declaration.parent.parent.isTypeOnly)) ?? false;
}

function resolveValueSymbol(symbol, checker) {
  let current = symbol;
  while (current.flags & ts.SymbolFlags.Alias) {
    const target = checker.getAliasedSymbol(current);
    if (target === current) break;
    current = target;
  }
  return current.flags & ts.SymbolFlags.Value ? current : undefined;
}

function symbolIdentity(symbol) {
  return (symbol.declarations ?? []).map(declaration => `${declaration.getSourceFile().fileName}:${declaration.pos}`)
    .sort().join('|');
}

function runtimeExportsFromModule(moduleSymbol, checker) {
  return checker.getExportsOfModule(moduleSymbol).flatMap(symbol => {
    if (isTypeOnlyExport(symbol)) return [];
    const target = resolveValueSymbol(symbol, checker);
    return target ? [{ name: symbol.getName(), target, identity: symbolIdentity(target) }] : [];
  });
}

export function assertNoConflictingExports(entries) {
  const byName = new Map();
  for (const entry of entries) {
    const previous = byName.get(entry.name);
    if (previous && previous.identity !== entry.identity) {
      throw new Error(`Conflicting runtime export: ${entry.name} (${previous.source} and ${entry.source})`);
    }
    if (!previous) byName.set(entry.name, entry);
  }
}

export function collectRuntimeExports(indexSource, checker, packageRoot = root) {
  const moduleSymbol = checker.getSymbolAtLocation(indexSource);
  if (!moduleSymbol) throw new Error('Unable to read ui-react runtime barrel');
  const barrelExports = runtimeExportsFromModule(moduleSymbol, checker)
    .filter(entry => /^[A-Z]/.test(entry.name))
    .map(entry => {
      const declaration = entry.target.valueDeclaration ?? entry.target.declarations?.[0];
      if (!declaration) throw new Error(`Runtime export has no source declaration: ${entry.name}`);
      return {
        name: entry.name,
        source: relative(packageRoot, declaration.getSourceFile().fileName).split('\\').join('/'),
        identity: entry.identity,
      };
    });

  const declarations = [];
  for (const statement of indexSource.statements) {
    if (!ts.isExportDeclaration(statement) || !statement.moduleSpecifier || !ts.isStringLiteral(statement.moduleSpecifier)) continue;
    const moduleSymbol = checker.getSymbolAtLocation(statement.moduleSpecifier);
    if (!moduleSymbol) continue;
    const moduleExports = runtimeExportsFromModule(moduleSymbol, checker);
    if (!statement.exportClause) {
      declarations.push(...moduleExports.map(entry => ({ ...entry, source: statement.moduleSpecifier.text })));
      continue;
    }
    if (!ts.isNamedExports(statement.exportClause) || statement.isTypeOnly) continue;
    const namesInClause = new Set();
    for (const element of statement.exportClause.elements) {
      if (element.isTypeOnly) continue;
      const name = element.name.text;
      if (namesInClause.has(name)) throw new Error(`Duplicate runtime export in barrel: ${name}`);
      namesInClause.add(name);
      const actual = moduleExports.find(entry => entry.name === (element.propertyName?.text ?? name));
      if (actual) declarations.push({ ...actual, name, source: statement.moduleSpecifier.text });
    }
  }
  assertNoConflictingExports(declarations);
  return barrelExports;
}

export function collectThemeFamilies(source) {
  const ast = ts.createSourceFile('foundation.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const bindings = new Map();
  for (const statement of ast.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    for (const declaration of statement.declarationList.declarations) {
      if (ts.isIdentifier(declaration.name) && declaration.initializer) bindings.set(declaration.name.text, declaration.initializer);
    }
  }
  const unwrap = node => ts.isAsExpression(node) || ts.isParenthesizedExpression(node)
    ? unwrap(node.expression)
    : ts.isIdentifier(node) && bindings.has(node.text) ? unwrap(bindings.get(node.text)) : node;
  const registry = unwrap(bindings.get('componentParts'));
  if (!registry || !ts.isObjectLiteralExpression(registry)) throw new Error('Missing literal componentParts registry');
  const families = new Set();
  for (const property of registry.properties) {
    if (!ts.isPropertyAssignment(property) || !ts.isIdentifier(property.name) && !ts.isStringLiteral(property.name)) {
      throw new Error('Theme family names must be literal property names');
    }
    const name = property.name.text;
    if (families.has(name)) throw new Error(`Duplicate theme family: ${name}`);
    families.add(name);
  }
  return families;
}

export function parseCoverageTable(documentation) {
  const rows = [];
  let tableStarted = false;
  for (const line of documentation.split('\n')) {
    if (!line.startsWith('|')) {
      if (tableStarted) break;
      continue;
    }
    const cells = line.split('|').slice(1, -1).map(value => value.trim());
    if (cells[0] === '运行时出口') {
      tableStarted = true;
      continue;
    }
    if (!tableStarted || cells[0].startsWith('---')) continue;
    if (cells.length !== 5) throw new Error('Coverage rows must contain five columns');
    const [name, source, category, familyText, reason] = cells;
    rows.push({
      name: name.replace(/^`|`$/g, ''),
      source: source.replace(/^`|`$/g, ''),
      category,
      families: familyText === '—' ? [] : familyText.split('、').map(value => value.replace(/^`|`$/g, '')),
      reason,
    });
  }
  if (!tableStarted) throw new Error('Missing runtime export coverage table');
  return rows;
}

export function validateCoverage(documentation, runtimeExports, themeFamilies) {
  assertNoConflictingExports(runtimeExports);
  const rows = parseCoverageTable(documentation);
  const byName = new Map();
  for (const row of rows) {
    if (!/^[A-Z][A-Za-z0-9]*$/.test(row.name)) throw new Error(`Invalid public runtime export name: ${row.name}`);
    if (byName.has(row.name)) throw new Error(`Duplicate coverage row: ${row.name}`);
    if (!validCategories.has(row.category)) throw new Error(`Invalid coverage category for ${row.name}: ${row.category}`);
    if (!row.reason || row.reason === '—') throw new Error(`Missing coverage explanation: ${row.name}`);
    for (const family of row.families) {
      if (!themeFamilies.has(family)) throw new Error(`Unknown theme family ${family} for ${row.name}`);
    }
    if (row.category === '主题直连' && row.families.length !== 1) throw new Error(`Direct theme coverage needs exactly one family: ${row.name}`);
    if (row.category === '组合覆盖' && row.families.length === 0) throw new Error(`Composite coverage needs an existing family: ${row.name}`);
    if (['服务/上下文', '结构/实用', '后置专项'].includes(row.category) && row.families.length > 0) {
      throw new Error(`Non-theme category must not claim a theme family: ${row.name}`);
    }
    byName.set(row.name, row);
  }

  const actualNames = new Set(runtimeExports.map(entry => entry.name));
  for (const entry of runtimeExports) {
    const row = byName.get(entry.name);
    if (!row) throw new Error(`Missing public runtime export coverage: ${entry.name}`);
    if (row.source !== entry.source) throw new Error(`Stale source module for ${entry.name}: expected ${entry.source}`);
  }
  for (const name of byName.keys()) if (!actualNames.has(name)) throw new Error(`Unknown documented runtime export: ${name}`);

  const coveredFamilies = new Set(rows.flatMap(row => row.families));
  for (const family of themeFamilies) if (!coveredFamilies.has(family)) throw new Error(`Unmapped theme family: ${family}`);
  return {
    exports: runtimeExports.length,
    families: themeFamilies.size,
    categories: Object.fromEntries([...validCategories].map(category => [category, rows.filter(row => row.category === category).length])),
  };
}

export async function checkFoundationCoverage(packageRoot = root) {
  const indexPath = resolve(packageRoot, 'packages/ui-react/src/index.tsx');
  const manifest=JSON.parse(await readFile(resolve(packageRoot,'packages/ui-react/package.json'),'utf8'));
  const entryPaths=await Promise.all(Object.values(manifest.exports).filter(entry=>entry.import).map(async entry=>{
    const base=resolve(packageRoot,'packages/ui-react/src',entry.import.replace('./dist/','').replace(/\.js$/,''));
    try{await access(base+'.tsx');return base+'.tsx';}catch{return base+'.ts';}
  }));
  const program = ts.createProgram(entryPaths, {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX,
    skipLibCheck: true,
    allowSyntheticDefaultImports: true,
  });
  const indexSource = program.getSourceFile(indexPath);
  if (!indexSource) throw new Error('Missing ui-react runtime barrel source');
  const checker=program.getTypeChecker(),all=entryPaths.flatMap(path=>{
    const source=program.getSourceFile(path);if(!source)throw new Error(`Missing public entry source: ${path}`);
    return collectRuntimeExports(source,checker,packageRoot);
  });
  assertNoConflictingExports(all);
  const runtimeExports=[...new Map(all.map(entry=>[entry.name,entry])).values()];
  const themeFamilies = collectThemeFamilies(await readFile(resolve(packageRoot, 'packages/ui-react/src/foundation.tsx'), 'utf8'));
  const documentation = await readFile(resolve(packageRoot, 'docs/FOUNDATION_COVERAGE.md'), 'utf8');
  return validateCoverage(documentation, runtimeExports, themeFamilies);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(await checkFoundationCoverage());
}
