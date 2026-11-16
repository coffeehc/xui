import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  assertNoConflictingExports,
  checkFoundationCoverage,
  collectThemeFamilies,
  parseCoverageTable,
  validateCoverage,
} from '../scripts/check-foundation-coverage.mjs';

const documentation = await readFile('docs/FOUNDATION_COVERAGE.md', 'utf8');
const implementation = await readFile('packages/ui-react/src/foundation.tsx', 'utf8');
const coverageRows = parseCoverageTable(documentation);
const families = collectThemeFamilies(implementation);

test('public runtime exports and theme families have one accurate coverage row', async () => {
  const result = await checkFoundationCoverage();
  assert.equal(result.exports, coverageRows.length);
  assert.equal(result.families, families.size);
  assert.equal(Object.values(result.categories).reduce((sum, count) => sum + count, 0), result.exports);
  assert.ok(result.exports >= 200);
  assert.ok(result.families >= 100);
});

test('coverage rejects missing and invented public runtime exports', async () => {
  const rows = parseCoverageTable(documentation);
  const exports = rows.map(({ name, source }, index) => ({ name, source, identity: `symbol-${index}` }));
  const first = rows[0];
  const firstLine = `| \`${first.name}\` |`;
  const missing = documentation.split('\n').filter(line => !line.startsWith(firstLine)).join('\n');
  assert.throws(() => validateCoverage(missing, exports, families), /Missing public runtime export coverage/);

  const inventedRow = '| `InventedComponent` | `packages/ui-react/src/invented.tsx` | 结构/实用 | — | 新增出口。 |';
  const invented = documentation.replace('| --- | --- | --- | --- | --- |', `| --- | --- | --- | --- | --- |\n${inventedRow}`);
  assert.throws(() => validateCoverage(invented, exports, families), /Unknown documented runtime export/);
});

test('coverage rejects duplicate rows and missing theme families', () => {
  const rows = parseCoverageTable(documentation);
  const first = rows[0];
  const firstLine = documentation.split('\n').find(line => line.startsWith(`| \`${first.name}\` |`));
  assert.ok(firstLine);
  assert.throws(() => validateCoverage(documentation.replace(firstLine, `${firstLine}\n${firstLine}`), rows.map(row => ({ ...row, identity: row.name })), families), /Duplicate coverage row/);

  const direct = rows.find(row => row.category === '主题直连');
  const directLine = documentation.split('\n').find(line => line.startsWith(`| \`${direct.name}\` |`));
  assert.throws(() => validateCoverage(documentation.replace(directLine, directLine.replace(`\`${direct.families[0]}\``, '`missingThemeFamily`')), rows.map(row => ({ ...row, identity: row.name })), families), /Unknown theme family/);
});

test('runtime barrel accepts same-symbol re-exports and rejects conflicting duplicates', () => {
  assert.doesNotThrow(() => assertNoConflictingExports([
    { name: 'Shared', source: 'forms.tsx', identity: 'forms:Shared' },
    { name: 'Shared', source: 'layout.tsx', identity: 'forms:Shared' },
  ]));
  assert.throws(() => assertNoConflictingExports([
    { name: 'Shared', source: 'forms.tsx', identity: 'forms:Shared' },
    { name: 'Shared', source: 'layout.tsx', identity: 'layout:Shared' },
  ]), /Conflicting runtime export/);
});
