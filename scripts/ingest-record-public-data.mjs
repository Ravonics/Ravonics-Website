#!/usr/bin/env node

/**
 * Build-time public-data snapshot for the Record Room.
 *
 * This module deliberately keeps network access out of the published page. The
 * CLI fetches a small, bounded set of Federal Register search responses and
 * writes a deterministic JSON snapshot consumed by Record pages. The exported
 * transforms are dependency-free so malformed, partial, failed, and stale
 * states can be tested without a network.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const OUTPUT_PATH = path.join(ROOT, 'src', 'data', 'record-public-data.json');

export const FEDERAL_REGISTER_API = 'https://www.federalregister.gov/api/v1/documents.json';
export const FEDERAL_REGISTER_DOCS = 'https://www.federalregister.gov/developers/documentation/api/v1';
export const DEFAULT_START_DATE = '2023-01-01';
export const DEFAULT_END_DATE = '2026-09-09';
export const DEFAULT_TIMEOUT_MS = 8_000;
export const DEFAULT_MAX_RECORDS = 5;
export const DEFAULT_MAX_REQUESTS = 3;
export const DEFAULT_MAX_AGE_DAYS = 30;

export const DEFAULT_TERMS = [
  {
    id: 'federal-register-artificial-intelligence',
    label: 'Artificial intelligence',
    term: 'artificial intelligence'
  },
  {
    id: 'federal-register-quantum-computing',
    label: 'Quantum computing',
    term: 'quantum computing'
  },
  {
    id: 'federal-register-autonomous-systems',
    label: 'Autonomous systems',
    term: 'autonomous systems'
  }
];

const SOCIAL_TOPICS = ['ravonics', 'quantum', 'artificialintelligence', 'autonomoussystems'];

function textOrEmpty(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function officialUrl(value, hosts) {
  const candidate = textOrEmpty(value);
  if (!candidate) return null;
  try {
    const url = new URL(candidate);
    return url.protocol === 'https:' && hosts.includes(url.hostname) ? url.toString() : null;
  } catch {
    return null;
  }
}

function isoDate(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) throw new TypeError('now must be a valid date');
  return date.toISOString();
}

function addDays(value, days) {
  const date = new Date(value);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString();
}

export function buildFederalRegisterUrl({
  term,
  startDate = DEFAULT_START_DATE,
  endDate = DEFAULT_END_DATE,
  perPage = DEFAULT_MAX_RECORDS
}) {
  const cleanTerm = textOrEmpty(term);
  if (!cleanTerm) throw new TypeError('Federal Register term is required');
  if (!validDate(startDate) || !validDate(endDate) || startDate > endDate) {
    throw new RangeError('Federal Register date range must use valid YYYY-MM-DD dates');
  }
  if (!Number.isInteger(perPage) || perPage < 1 || perPage > DEFAULT_MAX_RECORDS) {
    throw new RangeError(`perPage must be an integer from 1 to ${DEFAULT_MAX_RECORDS}`);
  }
  const params = new URLSearchParams();
  params.set('format', 'json');
  params.set('order', 'newest');
  params.set('per_page', String(perPage));
  params.set('conditions[publication_date][gte]', startDate);
  params.set('conditions[publication_date][lte]', endDate);
  params.set('conditions[term]', cleanTerm);
  return `${FEDERAL_REGISTER_API}?${params.toString()}`;
}

function normalizeAgency(agency) {
  if (!agency || typeof agency !== 'object') return '';
  return textOrEmpty(agency.name) || textOrEmpty(agency.raw_name);
}

/** Keep only stable, source-provided fields needed by the Record UI. */
export function normalizeDocument(document) {
  if (!document || typeof document !== 'object') return null;
  const number = textOrEmpty(document.document_number);
  const title = textOrEmpty(document.title);
  const publicationDate = textOrEmpty(document.publication_date);
  const url = officialUrl(document.html_url, ['www.federalregister.gov', 'federalregister.gov']);
  if (!number || !title || !validDate(publicationDate) || !url) return null;
  const agencies = Array.isArray(document.agencies)
    ? [...new Set(document.agencies.map(normalizeAgency).filter(Boolean))]
    : [];
  const abstract = textOrEmpty(document.abstract).replace(/\s+/g, ' ');
  return {
    documentNumber: number,
    title,
    type: textOrEmpty(document.type) || 'Document type not listed',
    publicationDate,
    url,
    pdfUrl: officialUrl(document.pdf_url, ['www.govinfo.gov', 'govinfo.gov']),
    agencies,
    abstract: abstract ? abstract.slice(0, 360) : null
  };
}

/**
 * Parse one Federal Register response. A valid count with dropped records or
 * an API-provided errors array is retained as partial evidence.
 */
export function normalizeFederalRegisterResponse(payload, { maxRecords = DEFAULT_MAX_RECORDS } = {}) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new TypeError('Federal Register response was not a JSON object');
  }
  if (!Number.isInteger(payload.count) || payload.count < 0) {
    throw new TypeError('Federal Register response did not include a non-negative count');
  }
  if (!Array.isArray(payload.results)) {
    throw new TypeError('Federal Register response did not include a results array');
  }
  const sourceResults = payload.results.slice(0, maxRecords);
  const documents = sourceResults.map(normalizeDocument).filter(Boolean);
  const droppedRecords = sourceResults.length - documents.length;
  const apiErrors = Array.isArray(payload.errors) ? payload.errors.length : 0;
  const emptyNonZeroPage = payload.count > 0 && sourceResults.length === 0;
  const countMismatch = payload.count === 0 && sourceResults.length > 0;
  return {
    count: payload.count,
    documents,
    partial: droppedRecords > 0 || apiErrors > 0 || emptyNonZeroPage || countMismatch,
    droppedRecords,
    apiErrors,
    emptyNonZeroPage,
    countMismatch
  };
}

function errorMessage(error) {
  if (error instanceof Error && error.message) return error.message.slice(0, 240);
  return 'Unknown request error';
}

async function requestJson(url, { fetchImpl = globalThis.fetch, timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  if (typeof fetchImpl !== 'function') throw new TypeError('A fetch implementation is required');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(url, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'RavonicsRecordSnapshot/1.0 (public build-time data)'
      },
      signal: controller.signal
    });
    if (!response || typeof response.ok !== 'boolean') throw new TypeError('Invalid HTTP response');
    if (!response.ok) {
      const error = new Error(`Federal Register HTTP ${response.status}`);
      error.status = response.status;
      throw error;
    }
    try {
      return await response.json();
    } catch (error) {
      const parseError = new Error(`Federal Register returned malformed JSON: ${errorMessage(error)}`);
      parseError.code = 'MALFORMED_JSON';
      throw parseError;
    }
  } catch (error) {
    if (controller.signal.aborted) {
      const timeoutError = new Error(`Federal Register request timed out after ${timeoutMs}ms`);
      timeoutError.code = 'TIMEOUT';
      throw timeoutError;
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

function sourceDefinition(term, startDate, endDate, maxRecords, timeoutMs) {
  const url = buildFederalRegisterUrl({ term: term.term, startDate, endDate, perPage: maxRecords });
  return {
    id: term.id,
    name: 'Federal Register document search',
    publisher: 'Office of the Federal Register / GPO',
    kind: 'public-records',
    access: 'keyless-public-api',
    documentationUrl: FEDERAL_REGISTER_DOCS,
    datasetUrl: 'https://www.federalregister.gov/',
    apiUrl: url,
    query: {
      fullTextTerm: term.term,
      order: 'newest',
      perPage: maxRecords
    },
    timePeriod: { start: startDate, end: endDate },
    units: 'documents',
    hardLimit: {
      maxRequests: DEFAULT_MAX_REQUESTS,
      maxRecords: maxRecords,
      timeoutMs
    },
    limitations: [
      'A full-text match describes the Federal Register document, not Ravonics activity or a company relationship.',
      'Only the count and the newest bounded sample are captured in this snapshot; the API result set is larger when the count exceeds the sample.',
      'FederalRegister.gov identifies its XML rendition as an informational resource; verify legal or procurement conclusions against the linked official record.'
    ]
  };
}

async function fetchSource(term, options) {
  const { startDate, endDate, maxRecords, timeoutMs, fetchImpl, retrievedAt } = options;
  const definition = sourceDefinition(term, startDate, endDate, maxRecords, timeoutMs);
  try {
    const payload = await requestJson(definition.apiUrl, { fetchImpl, timeoutMs });
    const parsed = normalizeFederalRegisterResponse(payload, { maxRecords });
    return {
      ...definition,
      retrievedAt,
      status: parsed.partial ? 'partial' : 'ok',
      httpStatus: 200,
      count: parsed.count,
      records: parsed.documents,
      parse: {
        droppedRecords: parsed.droppedRecords,
        apiErrors: parsed.apiErrors,
        emptyNonZeroPage: parsed.emptyNonZeroPage,
        countMismatch: parsed.countMismatch
      },
      error: null
    };
  } catch (error) {
    return {
      ...definition,
      retrievedAt,
      status: 'unavailable',
      httpStatus: Number.isInteger(error?.status) ? error.status : null,
      count: null,
      records: [],
      parse: null,
      error: {
        code: textOrEmpty(error?.code) || 'REQUEST_FAILED',
        message: errorMessage(error)
      }
    };
  }
}

function socialDiscovery() {
  return {
    status: 'unavailable',
    scope: 'discovery-only',
    reason:
      'No authorized social API credentials are available in this build. Public hashtag pages are links for human review; no volume, sentiment, or company activity is inferred from them.',
    sources: [
      {
        platform: 'X',
        apiStatus: 'requires-bearer-token-and-access-plan',
        documentationUrl: 'https://docs.x.com/x-api/posts/search-recent-posts',
        discoveryLinks: SOCIAL_TOPICS.map((topic) => ({
          query: `#${topic}`,
          url: `https://x.com/search?q=%23${encodeURIComponent(topic)}&src=typed_query`
        }))
      },
      {
        platform: 'Instagram',
        apiStatus: 'requires-authorized-graph-api-access',
        documentationUrl:
          'https://developers.facebook.com/documentation/instagram-platform/instagram-graph-api/reference/ig-hashtag-search',
        discoveryLinks: SOCIAL_TOPICS.map((topic) => ({
          query: `#${topic}`,
          url: `https://www.instagram.com/explore/tags/${encodeURIComponent(topic)}/`
        }))
      }
    ],
    limitations: [
      'Hashtag pages can contain broad topic activity and do not establish that a post concerns Ravonics LLC.',
      'No scraping, access-control bypass, fabricated posts, or sentiment labels are used.'
    ]
  };
}

function snapshotStatus(sources) {
  if (sources.every((source) => source.status === 'unavailable')) return 'unavailable';
  if (sources.some((source) => source.status === 'unavailable' || source.status === 'partial'))
    return 'partial';
  return 'verified';
}

export function applyFreshness(snapshot, { now = new Date() } = {}) {
  const checkedAt = isoDate(now);
  const maxAgeDays = snapshot?.freshness?.maxAgeDays ?? DEFAULT_MAX_AGE_DAYS;
  const generatedAt = snapshot?.generatedAt;
  const age = generatedAt ? Date.parse(generatedAt) : Number.NaN;
  const stale = Number.isNaN(age) || Date.parse(checkedAt) - age > maxAgeDays * 86_400_000;
  return {
    ...snapshot,
    snapshotStatus: stale && snapshot.snapshotStatus !== 'unavailable' ? 'stale' : snapshot.snapshotStatus,
    freshness: {
      maxAgeDays,
      generatedAt,
      checkedAt,
      staleAfter: generatedAt ? addDays(generatedAt, maxAgeDays) : null,
      status: stale ? 'stale' : 'fresh'
    }
  };
}

export function buildSnapshot({
  sources,
  generatedAt,
  startDate = DEFAULT_START_DATE,
  endDate = DEFAULT_END_DATE,
  maxRecords = DEFAULT_MAX_RECORDS,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  maxAgeDays = DEFAULT_MAX_AGE_DAYS
}) {
  const timestamp = isoDate(generatedAt);
  const snapshot = {
    schemaVersion: 1,
    generatedAt: timestamp,
    snapshotStatus: snapshotStatus(sources),
    freshness: {
      maxAgeDays,
      generatedAt: timestamp,
      checkedAt: timestamp,
      staleAfter: addDays(timestamp, maxAgeDays),
      status: 'fresh'
    },
    scope: {
      title: 'Federal policy and research signals for AI, quantum, and autonomy',
      timePeriod: { start: startDate, end: endDate },
      units: 'documents',
      interpretation:
        'Counts show Federal Register documents matching the listed full-text terms. They are public context for the sectors Ravonics discusses, not evidence of Ravonics work, awards, customers, or endorsements.'
    },
    ingestion: {
      mode: 'build-time-committed-snapshot',
      runtimeNetwork: false,
      maxRequests: DEFAULT_MAX_REQUESTS,
      maxRecordsPerSource: maxRecords,
      timeoutMs,
      failurePolicy:
        'A failed source stays visible as unavailable with its error. Partial responses retain counts and valid records while declaring the dropped or errored portion.'
    },
    visualization: {
      type: 'horizontal-bars',
      metric: 'count',
      unit: 'documents',
      series: sources.map((source) => ({
        id: source.id,
        label: source.query.fullTextTerm,
        value: source.count,
        status: source.status
      }))
    },
    sources,
    socialDiscovery: socialDiscovery()
  };
  return snapshot;
}

export async function fetchPublicData({
  fetchImpl = globalThis.fetch,
  now = new Date(),
  startDate = DEFAULT_START_DATE,
  endDate = DEFAULT_END_DATE,
  terms = DEFAULT_TERMS,
  maxRecords = DEFAULT_MAX_RECORDS,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  maxAgeDays = DEFAULT_MAX_AGE_DAYS
} = {}) {
  if (!validDate(startDate) || !validDate(endDate) || startDate > endDate) {
    throw new RangeError('startDate and endDate must be valid YYYY-MM-DD dates');
  }
  if (!Array.isArray(terms) || terms.length < 1 || terms.length > DEFAULT_MAX_REQUESTS) {
    throw new RangeError(`terms must contain between 1 and ${DEFAULT_MAX_REQUESTS} entries`);
  }
  if (!Number.isInteger(maxRecords) || maxRecords < 1 || maxRecords > DEFAULT_MAX_RECORDS) {
    throw new RangeError(`maxRecords must be an integer from 1 to ${DEFAULT_MAX_RECORDS}`);
  }
  const retrievedAt = isoDate(now);
  const sources = await Promise.all(
    terms.map((term) =>
      fetchSource(
        {
          id: textOrEmpty(term.id) || `federal-register-${textOrEmpty(term.term).replace(/\W+/g, '-')}`,
          label: textOrEmpty(term.label) || textOrEmpty(term.term),
          term: textOrEmpty(term.term)
        },
        { startDate, endDate, maxRecords, timeoutMs, fetchImpl, retrievedAt }
      )
    )
  );
  return buildSnapshot({
    sources,
    generatedAt: retrievedAt,
    startDate,
    endDate,
    maxRecords,
    timeoutMs,
    maxAgeDays
  });
}

async function writeSnapshot(snapshot, outputPath = OUTPUT_PATH) {
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8');
}

function cliOptions(argv) {
  const options = {};
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === '--start-date') options.startDate = argv[++index];
    else if (argument === '--end-date') options.endDate = argv[++index];
    else if (argument === '--output') options.outputPath = argv[++index];
    else if (argument === '--max-records') options.maxRecords = Number(argv[++index]);
    else if (argument === '--timeout-ms') options.timeoutMs = Number(argv[++index]);
    else if (argument === '--help') options.help = true;
  }
  return options;
}

async function main() {
  const options = cliOptions(process.argv.slice(2));
  if (options.help) {
    console.log(
      'Usage: node scripts/ingest-record-public-data.mjs [--start-date YYYY-MM-DD] [--end-date YYYY-MM-DD] [--max-records 1-5] [--timeout-ms N] [--output path]'
    );
    return;
  }
  const snapshot = await fetchPublicData(options);
  await writeSnapshot(snapshot, options.outputPath || OUTPUT_PATH);
  console.log(
    `Record public-data snapshot written (${snapshot.snapshotStatus}; ${snapshot.sources.length} Federal Register sources) to ${options.outputPath || OUTPUT_PATH}`
  );
}

const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (invokedPath === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(`Record public-data ingestion failed: ${errorMessage(error)}`);
    process.exitCode = 1;
  });
}
