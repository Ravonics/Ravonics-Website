import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { lineCardSections, parsePastPerformance } from '../src/lib/past-performance.ts';

const recordUrl = new URL('../src/data/past-performance.json', import.meta.url);
const loadRecord = async () => JSON.parse(await readFile(recordUrl, 'utf8'));

test('the committed past-performance record is valid', async () => {
  const record = parsePastPerformance(await loadRecord());
  assert.ok(record.entries.length > 0, 'the record has at least one entry');
});

test('capability routes in the record exist as pages', async () => {
  const record = parsePastPerformance(await loadRecord());
  for (const entry of record.entries) {
    for (const route of entry.capabilities) {
      await assert.doesNotReject(readFile(new URL(`..${route}`, import.meta.url)), `${entry.id}: ${route} has no page`);
    }
  }
});

test('founder career history cannot be filed as a company award', async () => {
  const record = await loadRecord();
  record.entries[0] = { ...record.entries[0], entity: 'corporate', holder: 'Ravonics LLC', awardType: 'prime' };
  assert.throws(() => parsePastPerformance(record), /evidence: a corporate award needs at least one evidence link/);
});

test('partner evidence cannot name Ravonics LLC as holder', async () => {
  const record = await loadRecord();
  const index = record.entries.findIndex((entry) => entry.entity === 'partner');
  record.entries[index] = { ...record.entries[index], holder: 'Ravonics LLC' };
  assert.throws(() => parsePastPerformance(record), /only corporate evidence may name Ravonics LLC/);
});

test('internal product names and unregistered NAICS are rejected', async () => {
  const record = await loadRecord();
  record.entries[0] = { ...record.entries[0], summary: `${record.entries[0].summary} Built Mission Control.`, naics: ['999999'] };
  assert.throws(() => parsePastPerformance(record), (error) => {
    assert.match(error.message, /internal name "Mission Control"/);
    assert.match(error.message, /naics/);
    return true;
  });
});

test('private entries stay off the line card', async () => {
  const record = await loadRecord();
  record.entries = record.entries.map((entry) => ({ ...entry, public: false }));
  const sections = lineCardSections(parsePastPerformance(record));
  assert.deepEqual([sections.corporate, sections.founderCareer, sections.partner], [[], [], []]);
});
