import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { parsePastPerformance, REGISTERED_NAICS } from '../src/lib/past-performance.ts';
import { completeServiceSchemas, NAICS_TITLES, SERVICE_NAICS } from '../src/lib/service-schema.ts';

const root = new URL('../', import.meta.url);
const record = parsePastPerformance(
  JSON.parse(await readFile(new URL('src/data/past-performance.json', root), 'utf8'))
);

async function servicePages() {
  const pages = [];
  for (const section of ['capabilities', 'solutions']) {
    for (const name of await readdir(new URL(`${section}/`, root))) {
      if (name.endsWith('.html')) pages.push(`/${section}/${name}`);
    }
  }
  return pages.sort();
}

function servicesIn(markup) {
  return [...markup.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)]
    .map((match) => JSON.parse(match[1]))
    .flatMap((node) => (Array.isArray(node) ? node : Array.isArray(node['@graph']) ? node['@graph'] : [node]))
    .filter((node) => node['@type'] === 'Service');
}

test('every capability and solution page has a NAICS mapping, and no mapping is orphaned', async () => {
  assert.deepEqual(Object.keys(SERVICE_NAICS).sort(), await servicePages());
});

test('every mapped NAICS code is registered and titled', () => {
  for (const [route, codes] of Object.entries(SERVICE_NAICS)) {
    assert.ok(codes.length > 0, `${route} has NAICS codes`);
    for (const code of codes) {
      assert.ok(REGISTERED_NAICS.includes(code), `${route}: ${code} is registered`);
      assert.ok(NAICS_TITLES[code], `${route}: ${code} has a title`);
    }
  }
});

test('each page Service links the Organization and carries its NAICS codes and URL', async () => {
  for (const route of await servicePages()) {
    const source = await readFile(new URL(`.${route}`, root), 'utf8');
    const [service, ...extra] = servicesIn(completeServiceSchemas(source, route, record));
    assert.equal(extra.length, 0, `${route} has one Service`);
    assert.deepEqual(service.provider, {
      '@type': 'Organization',
      '@id': 'https://ravonics.com/#organization',
      name: 'Ravonics LLC'
    });
    assert.equal(service.url, `https://ravonics.com${route}`);
    const naics = service.additionalProperty.filter((property) => property.propertyID === 'NAICS');
    assert.deepEqual(
      naics.map((property) => property.value),
      [...SERVICE_NAICS[route]]
    );
  }
});

test('public past-performance evidence appears on the routes it supports, private evidence does not', async () => {
  const route = '/capabilities/ai.html';
  const source = await readFile(new URL(`.${route}`, root), 'utf8');
  const evidence = (rec) =>
    servicesIn(completeServiceSchemas(source, route, rec))[0]
      .additionalProperty.filter((property) => property.propertyID.startsWith('Evidence ('))
      .map((property) => property.value);
  const expected = record.entries
    .filter((entry) => entry.public && entry.capabilities.includes(route))
    .map((entry) => entry.title);
  assert.ok(expected.length > 0, 'the record has evidence for the AI capability');
  assert.deepEqual(evidence(record), expected);
  assert.deepEqual(
    evidence({ ...record, entries: record.entries.map((entry) => ({ ...entry, public: false })) }),
    []
  );
});

test('a page without a mapping or without a Service block fails the build', () => {
  const block = '<script type="application/ld+json">{"@type":"Service","name":"New"}</script>';
  assert.throws(
    () => completeServiceSchemas(block, '/capabilities/new-capability.html', record),
    /no NAICS mapping/
  );
  assert.throws(
    () => completeServiceSchemas('<html></html>', '/capabilities/ai.html', record),
    /need a Service JSON-LD block/
  );
});

test('other routes pass through unchanged', () => {
  const markup = '<script type="application/ld+json">{"@type":"Service","name":"x"}</script>';
  assert.equal(completeServiceSchemas(markup, '/company/about.html', record), markup);
});
