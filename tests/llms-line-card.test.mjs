import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { test } from 'node:test';

const llmsUrl = new URL('../llms.txt', import.meta.url);
const pageUrl = new URL('../src/pages/line-card.astro', import.meta.url);

test('llms.txt lists the capability line card as a key page under Capabilities', async () => {
  const text = await readFile(llmsUrl, 'utf8');
  const capabilities = text.split(/^## /m).find((section) => section.startsWith('Capabilities'));
  assert.ok(capabilities, 'llms.txt has a Capabilities section');
  const entries = capabilities.split('\n').filter((line) => line.startsWith('- ['));
  const lineCard = entries.filter((line) => line.includes('https://ravonics.com/line-card.html'));
  assert.equal(lineCard.length, 1, 'exactly one Capabilities entry links to /line-card.html');
  assert.match(lineCard[0], /capability line card/i, 'the entry is described as the capability line card');
  assert.match(lineCard[0], /past-performance record/, 'the entry names the past-performance record as its source');
});

test('the page llms.txt links to exists as a source route', async () => {
  await assert.doesNotReject(access(pageUrl), 'src/pages/line-card.astro exists');
});
