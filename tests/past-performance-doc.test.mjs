import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

// Ravonics/Ravonics-Website#21: the past-performance guide must name every field the
// schema enforces, the three entity kinds, the attribution rule and what reads the record.
const doc = await readFile(new URL('../docs/past-performance.md', import.meta.url), 'utf8');
const cadence = await readFile(new URL('../docs/publishing-cadence.md', import.meta.url), 'utf8');
const schemaSource = await readFile(new URL('../src/lib/past-performance.ts', import.meta.url), 'utf8');

const schemaFields = [
  'schemaVersion',
  'entries',
  'id',
  'entity',
  'holder',
  'awardType',
  'title',
  'agency',
  'periodOfPerformance',
  'value',
  'naics',
  'capabilities',
  'summary',
  'evidence',
  'public'
];

test('the guide names every field the schema enforces', () => {
  for (const field of schemaFields) {
    assert.ok(schemaSource.includes(field), `schema still has ${field}`);
    assert.match(doc, new RegExp(`\`${field}\``), `guide documents ${field}`);
  }
});

test('the guide names the three entity kinds and the attribution rule', () => {
  for (const kind of ['corporate', 'founder-career', 'partner']) {
    assert.match(doc, new RegExp(`\`${kind}\``), `guide documents ${kind}`);
  }
  assert.match(doc, /attribut/i);
  assert.match(doc, /Ravonics LLC/);
});

test('the guide says how to add an entry and evidence links', () => {
  assert.match(doc, /npm test/);
  assert.match(doc, /"public": false/);
  assert.match(doc, /https/);
});

test('the guide names what reads the record', () => {
  assert.match(doc, /line-card/);
  assert.match(doc, /JSON-LD/);
});

test('publishing-cadence links to the guide', () => {
  assert.match(cadence, /\(past-performance\.md\)|docs\/past-performance\.md/);
});
