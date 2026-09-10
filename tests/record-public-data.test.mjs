import assert from 'node:assert/strict';
import test from 'node:test';

import {
  DEFAULT_TERMS,
  applyFreshness,
  buildFederalRegisterUrl,
  fetchPublicData,
  normalizeDocument,
  normalizeFederalRegisterResponse
} from '../scripts/ingest-record-public-data.mjs';
import snapshot from '../src/data/record-public-data.json' with { type: 'json' };

function document(number = '2026-00001', overrides = {}) {
  return {
    document_number: number,
    title: 'A public record title',
    type: 'Notice',
    publication_date: '2026-08-01',
    html_url: `https://www.federalregister.gov/d/${number}`,
    pdf_url: `https://www.govinfo.gov/${number}.pdf`,
    abstract: 'An abstract with\n whitespace.',
    agencies: [{ name: 'Energy Department' }, { raw_name: 'ENERGY DEPARTMENT' }],
    ...overrides
  };
}

test('buildFederalRegisterUrl records bounded query parameters', () => {
  const url = new URL(
    buildFederalRegisterUrl({
      term: 'quantum computing',
      startDate: '2024-01-01',
      endDate: '2026-09-09',
      perPage: 5
    })
  );
  assert.equal(url.hostname, 'www.federalregister.gov');
  assert.equal(url.pathname, '/api/v1/documents.json');
  assert.equal(url.searchParams.get('conditions[term]'), 'quantum computing');
  assert.equal(url.searchParams.get('conditions[publication_date][gte]'), '2024-01-01');
  assert.equal(url.searchParams.get('conditions[publication_date][lte]'), '2026-09-09');
  assert.equal(url.searchParams.get('per_page'), '5');
  assert.equal(url.searchParams.get('order'), 'newest');
  assert.throws(
    () => buildFederalRegisterUrl({ term: 'quantum', startDate: '2026-02-30', endDate: '2026-09-09' }),
    /valid YYYY-MM-DD/
  );
});

test('normalizeDocument keeps source fields and rejects incomplete records', () => {
  assert.deepEqual(normalizeDocument(document()), {
    documentNumber: '2026-00001',
    title: 'A public record title',
    type: 'Notice',
    publicationDate: '2026-08-01',
    url: 'https://www.federalregister.gov/d/2026-00001',
    pdfUrl: 'https://www.govinfo.gov/2026-00001.pdf',
    agencies: ['Energy Department', 'ENERGY DEPARTMENT'],
    abstract: 'An abstract with whitespace.'
  });
  assert.equal(normalizeDocument(document('missing-date', { publication_date: 'not-a-date' })), null);
  assert.equal(normalizeDocument(document('impossible-date', { publication_date: '2026-02-30' })), null);
  assert.equal(normalizeDocument(document('bad-url', { html_url: 'http://example.test/item' })), null);
  assert.equal(normalizeDocument(document('untrusted-url', { html_url: 'https://example.test/item' })), null);
  assert.equal(
    normalizeDocument(document('untrusted-pdf', { pdf_url: 'https://example.test/item' })).pdfUrl,
    null
  );
  assert.equal(normalizeDocument(null), null);
});

test('normalizeFederalRegisterResponse declares dropped records and API errors as partial', () => {
  const parsed = normalizeFederalRegisterResponse({
    count: 12,
    results: [document(), document('bad', { title: '' })],
    errors: [{ title: 'one result was unavailable' }]
  });
  assert.equal(parsed.count, 12);
  assert.equal(parsed.documents.length, 1);
  assert.equal(parsed.droppedRecords, 1);
  assert.equal(parsed.apiErrors, 1);
  assert.equal(parsed.partial, true);
  assert.equal(parsed.emptyNonZeroPage, false);
  assert.equal(parsed.countMismatch, false);
  assert.equal(normalizeFederalRegisterResponse({ count: 2, results: [] }).emptyNonZeroPage, true);
  assert.throws(() => normalizeFederalRegisterResponse({ count: 1 }), /results array/);
  assert.throws(() => normalizeFederalRegisterResponse({ count: -1, results: [] }), /non-negative count/);
});

test('fetchPublicData preserves successful, partial, and unavailable sources', async () => {
  const payloads = [
    { count: 10, results: [document('ai-1')] },
    { count: 20, results: [document('quantum-1'), document('quantum-bad', { title: '' })], errors: [{}] }
  ];
  const calls = [];
  const fetchImpl = async (url) => {
    calls.push(url);
    const callNumber = calls.length;
    if (callNumber === 3) throw new Error('network offline');
    return { ok: true, status: 200, json: async () => payloads[callNumber - 1] };
  };
  const snapshot = await fetchPublicData({
    fetchImpl,
    now: '2026-09-09T12:00:00Z',
    startDate: '2024-01-01',
    endDate: '2026-09-09'
  });
  assert.equal(calls.length, 3);
  assert.deepEqual(
    snapshot.sources.map((source) => source.status),
    ['ok', 'partial', 'unavailable']
  );
  assert.equal(snapshot.sources[0].count, 10);
  assert.equal(snapshot.sources[1].parse.droppedRecords, 1);
  assert.equal(snapshot.sources[2].error.code, 'REQUEST_FAILED');
  assert.equal(snapshot.snapshotStatus, 'partial');
  assert.equal(snapshot.ingestion.runtimeNetwork, false);
  assert.equal(snapshot.socialDiscovery.status, 'unavailable');
});

test('fetchPublicData turns HTTP failures and timeout into unavailable sources', async () => {
  const httpFailure = await fetchPublicData({
    terms: [DEFAULT_TERMS[0]],
    now: '2026-09-09T12:00:00Z',
    fetchImpl: async () => ({ ok: false, status: 503, json: async () => ({}) })
  });
  assert.equal(httpFailure.snapshotStatus, 'unavailable');
  assert.equal(httpFailure.sources[0].httpStatus, 503);
  assert.equal(httpFailure.sources[0].error.code, 'REQUEST_FAILED');

  const timeout = await fetchPublicData({
    terms: [DEFAULT_TERMS[0]],
    now: '2026-09-09T12:00:00Z',
    timeoutMs: 5,
    fetchImpl: (_url, { signal }) =>
      new Promise((_resolve, reject) => {
        signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true });
      })
  });
  assert.equal(timeout.sources[0].error.code, 'TIMEOUT');
  assert.match(timeout.sources[0].error.message, /timed out after 5ms/);
});

test('applyFreshness marks old snapshots stale without changing unavailable semantics', () => {
  const stale = applyFreshness(
    {
      generatedAt: '2026-01-01T00:00:00.000Z',
      snapshotStatus: 'partial',
      freshness: { maxAgeDays: 30 }
    },
    { now: '2026-09-09T12:00:00Z' }
  );
  assert.equal(stale.snapshotStatus, 'stale');
  assert.equal(stale.freshness.status, 'stale');
  assert.equal(stale.freshness.staleAfter, '2026-01-31T00:00:00.000Z');

  const unavailable = applyFreshness(
    {
      generatedAt: '2026-01-01T00:00:00.000Z',
      snapshotStatus: 'unavailable',
      freshness: { maxAgeDays: 30 }
    },
    { now: '2026-09-09T12:00:00Z' }
  );
  assert.equal(unavailable.snapshotStatus, 'unavailable');
  assert.equal(unavailable.freshness.status, 'stale');
});

test('committed snapshot contains verified public records and no runtime network dependency', () => {
  assert.equal(snapshot.schemaVersion, 1);
  assert.equal(snapshot.snapshotStatus, 'verified');
  assert.equal(snapshot.ingestion.runtimeNetwork, false);
  assert.equal(snapshot.sources.length, 3);
  for (const source of snapshot.sources) {
    assert.equal(source.status, 'ok');
    assert.equal(source.httpStatus, 200);
    assert.ok(source.count > 0);
    assert.ok(source.records.length > 0);
    assert.ok(source.records.every((record) => /^https:\/\/(www\.)?federalregister\.gov\//.test(record.url)));
  }
  assert.equal(snapshot.socialDiscovery.status, 'unavailable');
});
