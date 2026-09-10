import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import ts from 'typescript';

const helperSource = await readFile(new URL('../src/lib/record-freshness.ts', import.meta.url), 'utf8');
const { outputText: helperModule } = ts.transpileModule(helperSource, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 }
});
const { getRecordFreshness } = await import(`data:text/javascript,${encodeURIComponent(helperModule)}`);

const generatedAt = '2026-01-01T00:00:00.000Z';

test('marks a snapshot fresh before its freshness boundary', () => {
  const freshness = getRecordFreshness(generatedAt, 30, '2026-01-30T23:59:59.999Z');

  assert.equal(freshness.status, 'fresh');
  assert.equal(freshness.staleAfter, '2026-01-31T00:00:00.000Z');
  assert.equal(freshness.ageMs, 30 * 24 * 60 * 60 * 1000 - 1);
});

test('marks a snapshot stale at the freshness boundary', () => {
  const freshness = getRecordFreshness(generatedAt, 30, '2026-01-31T00:00:00.000Z');

  assert.equal(freshness.status, 'stale');
  assert.equal(freshness.staleAfter, '2026-01-31T00:00:00.000Z');
});

test('returns unknown when the snapshot timestamp is missing', () => {
  const freshness = getRecordFreshness(undefined, 30, '2026-01-31T00:00:00.000Z');
  const missingWindow = getRecordFreshness(generatedAt, undefined, '2026-01-31T00:00:00.000Z');
  const futureSnapshot = getRecordFreshness('2026-01-02T00:00:00.000Z', 30, generatedAt);

  assert.equal(freshness.status, 'unknown');
  assert.equal(freshness.ageMs, null);
  assert.equal(freshness.staleAfter, null);
  assert.equal(missingWindow.status, 'unknown');
  assert.equal(missingWindow.staleAfter, null);
  assert.equal(futureSnapshot.status, 'unknown');
  assert.ok(futureSnapshot.ageMs < 0);
});
