export const USA_SPENDING_AWARD_ENDPOINT = 'https://api.usaspending.gov/api/v2/search/spending_by_award/';
export const RAVONICS_UEI = 'YCBDVKN1A9G7';
export const PRIME_AWARD_TYPE_CODES = ['A', 'B', 'C', 'D'] as const;
export const AWARD_FIELDS = [
  'Award ID',
  'Recipient Name',
  'Recipient UEI',
  'Award Amount',
  'Awarding Agency',
  'Start Date',
  'Description'
] as const;
export const DEFAULT_AWARD_LIMIT = 10;
export const DEFAULT_AWARD_TIMEOUT_MS = 12_000;

export interface AwardRecord {
  awardId: string;
  recipientName: string;
  recipientUei: string;
  awardAmount: number | null;
  awardingAgency: string | null;
  startDate: string | null;
  description: string | null;
}

export interface AwardQuery {
  recipientUei: string;
  awardTypeCodes: readonly string[];
  fields: readonly string[];
  timePeriod: { startDate: string; endDate: string };
  spendingLevel: 'awards';
  subawards: false;
  page: 1;
  limit: number;
  sort: 'Award Amount';
  order: 'desc';
}

export interface SavedAwardSnapshot {
  schemaVersion: 1;
  generatedAt: string;
  source: 'USAspending.gov';
  endpoint: string;
  query: AwardQuery;
  result: {
    spendingLevel: 'awards';
    page: 1;
    limit: number;
    hasNext: boolean;
    records: AwardRecord[];
    messages: string[];
  };
  finding: string;
}

export type AwardLookupStatus =
  'success' | 'empty' | 'partial' | 'incomplete' | 'mismatch' | 'malformed' | 'error' | 'timeout';

export interface AwardLookupResult {
  status: AwardLookupStatus;
  records: AwardRecord[];
  page: number | null;
  limit: number;
  hasNext: boolean;
  droppedRows: number;
  mismatchedRows: number;
  httpStatus: number | null;
  error: string | null;
}

interface UnknownRecord {
  [key: string]: unknown;
}

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function boundedString(value: unknown, nullable = false): string | null {
  if (value === null && nullable) return null;
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed.length <= 5000 ? trimmed : null;
}

function exactIdentifier(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 && value.length <= 5000 ? value : null;
}

function validDate(value: unknown, nullable = false): string | null {
  if (value === null && nullable) return null;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const parsed = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(parsed) && new Date(parsed).toISOString().startsWith(value) ? value : null;
}

function validAmount(value: unknown, nullable = false): number | null {
  if (value === null && nullable) return null;
  // Negative award amounts are valid in federal data when deobligations are
  // recorded. The API still must provide a finite JSON number.
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

type RowValidation = { kind: 'valid'; record: AwardRecord } | { kind: 'mismatch' } | { kind: 'invalid' };

function validateRow(value: unknown, expectedUei: string): RowValidation {
  if (!isRecord(value)) return { kind: 'invalid' };

  if (AWARD_FIELDS.some((field) => !Object.hasOwn(value, field))) return { kind: 'invalid' };

  const awardId = boundedString(value['Award ID']);
  const recipientName = boundedString(value['Recipient Name']);
  const recipientUei = exactIdentifier(value['Recipient UEI']);
  if (!awardId || !recipientName || !recipientUei) return { kind: 'invalid' };
  if (recipientUei !== expectedUei) return { kind: 'mismatch' };

  const awardAmount = validAmount(value['Award Amount'], true);
  const awardingAgency = boundedString(value['Awarding Agency'], true);
  const startDate = validDate(value['Start Date'], true);
  const description = boundedString(value.Description, true);
  if (awardAmount === null && value['Award Amount'] !== null && value['Award Amount'] !== undefined)
    return { kind: 'invalid' };
  if (awardingAgency === null && value['Awarding Agency'] !== null && value['Awarding Agency'] !== undefined)
    return { kind: 'invalid' };
  if (startDate === null && value['Start Date'] !== null && value['Start Date'] !== undefined)
    return { kind: 'invalid' };
  if (description === null && value.Description !== null && value.Description !== undefined)
    return { kind: 'invalid' };

  return {
    kind: 'valid',
    record: { awardId, recipientName, recipientUei, awardAmount, awardingAgency, startDate, description }
  };
}

function validateNormalizedRow(value: unknown, expectedUei: string): AwardRecord | null {
  if (!isRecord(value)) return null;
  const fields = [
    'awardId',
    'recipientName',
    'recipientUei',
    'awardAmount',
    'awardingAgency',
    'startDate',
    'description'
  ];
  if (fields.some((field) => !Object.hasOwn(value, field))) return null;
  const awardId = boundedString(value.awardId);
  const recipientName = boundedString(value.recipientName);
  const recipientUei = exactIdentifier(value.recipientUei);
  if (!awardId || !recipientName || !recipientUei || recipientUei !== expectedUei) return null;
  const awardAmount = validAmount(value.awardAmount, true);
  const awardingAgency = boundedString(value.awardingAgency, true);
  const startDate = validDate(value.startDate, true);
  const description = boundedString(value.description, true);
  if (awardAmount === null && value.awardAmount !== null) return null;
  if (awardingAgency === null && value.awardingAgency !== null) return null;
  if (startDate === null && value.startDate !== null) return null;
  if (description === null && value.description !== null) return null;
  return { awardId, recipientName, recipientUei, awardAmount, awardingAgency, startDate, description };
}

function validatedDateField(value: unknown, name: string): string {
  const date = validDate(value);
  if (!date) throw new Error(`${name} must be a valid YYYY-MM-DD date`);
  return date;
}

function positiveInteger(value: unknown, name: string, max = 1000): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > max)
    throw new Error(`${name} must be a positive integer`);
  return value;
}

/** Validate and normalize the committed, build-time snapshot. */
export function validateSavedAwardSnapshot(value: unknown): SavedAwardSnapshot {
  if (!isRecord(value)) throw new Error('Award snapshot must be an object');
  if (value.schemaVersion !== 1) throw new Error('Award snapshot schemaVersion must be 1');
  const generatedAt =
    typeof value.generatedAt === 'string' && Number.isFinite(Date.parse(value.generatedAt))
      ? value.generatedAt
      : null;
  if (!generatedAt) throw new Error('Award snapshot generatedAt must be an ISO timestamp');
  if (value.source !== 'USAspending.gov' || value.endpoint !== USA_SPENDING_AWARD_ENDPOINT)
    throw new Error('Award snapshot source metadata is invalid');
  if (!isRecord(value.query) || !isRecord(value.result))
    throw new Error('Award snapshot query/result is missing');

  const query = value.query;
  const result = value.result;
  if (query.recipientUei !== RAVONICS_UEI) throw new Error('Award snapshot recipient UEI is invalid');
  if (
    !Array.isArray(query.awardTypeCodes) ||
    query.awardTypeCodes.length !== PRIME_AWARD_TYPE_CODES.length ||
    query.awardTypeCodes.some((code, index) => code !== PRIME_AWARD_TYPE_CODES[index])
  )
    throw new Error('Award snapshot award type scope is invalid');
  if (
    !Array.isArray(query.fields) ||
    query.fields.length !== AWARD_FIELDS.length ||
    query.fields.some((field, index) => field !== AWARD_FIELDS[index])
  )
    throw new Error('Award snapshot field scope is invalid');
  if (!isRecord(query.timePeriod)) throw new Error('Award snapshot time period is missing');
  const startDate = validatedDateField(query.timePeriod.startDate, 'timePeriod.startDate');
  const endDate = validatedDateField(query.timePeriod.endDate, 'timePeriod.endDate');
  if (startDate > endDate) throw new Error('Award snapshot time period is reversed');
  if (query.spendingLevel !== 'awards' || query.subawards !== false || query.page !== 1)
    throw new Error('Award snapshot must be a prime-award first page');
  const limit = positiveInteger(query.limit, 'query.limit', DEFAULT_AWARD_LIMIT);
  if (limit !== DEFAULT_AWARD_LIMIT) throw new Error('Award snapshot must use the 10-row query limit');
  if (query.sort !== 'Award Amount' || query.order !== 'desc')
    throw new Error('Award snapshot sort is invalid');

  if (result.spendingLevel !== 'awards' || result.page !== 1)
    throw new Error('Award snapshot result level is invalid');
  const resultLimit = positiveInteger(result.limit, 'result.limit', 100);
  if (resultLimit !== limit || typeof result.hasNext !== 'boolean' || !Array.isArray(result.records))
    throw new Error('Award snapshot result metadata is invalid');
  if (result.records.length > resultLimit) throw new Error('Award snapshot exceeds its row limit');
  const records: AwardRecord[] = [];
  for (const row of result.records) {
    const normalized = validateNormalizedRow(row, RAVONICS_UEI);
    if (!normalized) throw new Error('Award snapshot contains a non-matching or malformed row');
    records.push(normalized);
  }
  if (!Array.isArray(result.messages) || result.messages.some((message) => typeof message !== 'string'))
    throw new Error('Award snapshot messages are invalid');
  if (typeof value.finding !== 'string' || value.finding.trim().length < 30)
    throw new Error('Award snapshot finding is missing');

  return {
    schemaVersion: 1,
    generatedAt,
    source: 'USAspending.gov',
    endpoint: value.endpoint,
    query: {
      recipientUei: RAVONICS_UEI,
      awardTypeCodes: [...PRIME_AWARD_TYPE_CODES],
      fields: [...AWARD_FIELDS],
      timePeriod: { startDate, endDate },
      spendingLevel: 'awards',
      subawards: false,
      page: 1,
      limit,
      sort: 'Award Amount',
      order: 'desc'
    },
    result: {
      spendingLevel: 'awards',
      page: 1,
      limit: resultLimit,
      hasNext: result.hasNext,
      records,
      messages: [...result.messages]
    },
    finding: value.finding.trim()
  };
}

/** Validate one API response without ever returning rows for another UEI. */
export function normalizeAwardResponse(
  value: unknown,
  expectedUei = RAVONICS_UEI,
  expectedLimit?: number
): AwardLookupResult {
  if (!isRecord(value)) throw new Error('USAspending response must be an object');
  if (value.spending_level !== 'awards') throw new Error('USAspending response is not at award level');
  const limit = positiveInteger(value.limit, 'response.limit', 100);
  if (expectedLimit !== undefined && limit !== expectedLimit)
    throw new Error('USAspending response limit does not match the requested row limit');
  if (!Array.isArray(value.results)) throw new Error('USAspending response results must be an array');
  if (!isRecord(value.page_metadata)) throw new Error('USAspending response page metadata is missing');
  const metadata = value.page_metadata;
  const page = positiveInteger(metadata.page, 'response.page_metadata.page', 1000000);
  if (typeof metadata.hasNext !== 'boolean') throw new Error('USAspending response hasNext is missing');
  if (page !== 1) throw new Error('USAspending connector only accepts response page 1');
  if (value.results.length > limit) throw new Error('USAspending response exceeds the requested row limit');

  const records: AwardRecord[] = [];
  let droppedRows = 0;
  let mismatchedRows = 0;
  for (const row of value.results) {
    const validation = validateRow(row, expectedUei);
    if (validation.kind === 'valid') records.push(validation.record);
    else if (validation.kind === 'mismatch') mismatchedRows += 1;
    else droppedRows += 1;
  }
  const hasNext = metadata.hasNext;
  const status: AwardLookupStatus =
    records.length === 0 && droppedRows > 0
      ? 'malformed'
      : mismatchedRows > 0 && records.length === 0
        ? 'mismatch'
        : droppedRows > 0 || mismatchedRows > 0
          ? 'partial'
          : records.length === 0
            ? hasNext
              ? 'incomplete'
              : 'empty'
            : hasNext
              ? 'incomplete'
              : 'success';
  return {
    status,
    records,
    page,
    limit,
    hasNext,
    droppedRows,
    mismatchedRows,
    httpStatus: null,
    error: null
  };
}

export function buildAwardQuery(endDate = new Date().toISOString().slice(0, 10)): AwardQuery {
  const validEndDate = validatedDateField(endDate, 'timePeriod.endDate');
  return {
    recipientUei: RAVONICS_UEI,
    awardTypeCodes: [...PRIME_AWARD_TYPE_CODES],
    fields: [...AWARD_FIELDS],
    timePeriod: { startDate: '2007-10-01', endDate: validEndDate },
    spendingLevel: 'awards',
    subawards: false,
    page: 1,
    limit: DEFAULT_AWARD_LIMIT,
    sort: 'Award Amount',
    order: 'desc'
  };
}

function requestPayload(query: AwardQuery) {
  return {
    subawards: false,
    spending_level: 'awards',
    limit: query.limit,
    page: query.page,
    order: query.order,
    sort: query.sort,
    fields: [...query.fields],
    filters: {
      award_type_codes: [...query.awardTypeCodes],
      recipient_search_text: [query.recipientUei],
      time_period: [{ start_date: query.timePeriod.startDate, end_date: query.timePeriod.endDate }]
    }
  };
}

export interface FetchAwardOptions {
  fetchImpl?: typeof fetch;
  endpoint?: string;
  timeoutMs?: number;
  endDate?: string;
}

/** Fetch one bounded, opt-in page; failures remain separate from the saved snapshot. */
export async function fetchAwardRecords(options: FetchAwardOptions = {}): Promise<AwardLookupResult> {
  const query = buildAwardQuery(options.endDate);
  const fetchImpl = options.fetchImpl ?? fetch;
  const endpoint = options.endpoint ?? USA_SPENDING_AWARD_ENDPOINT;
  const timeoutMs = options.timeoutMs ?? DEFAULT_AWARD_TIMEOUT_MS;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(requestPayload(query)),
      credentials: 'omit',
      mode: 'cors',
      signal: controller.signal
    });
    if (!response.ok) {
      return {
        status: 'error',
        records: [],
        page: null,
        limit: query.limit,
        hasNext: false,
        droppedRows: 0,
        mismatchedRows: 0,
        httpStatus: response.status,
        error: `USAspending returned HTTP ${response.status}.`
      };
    }
    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      return {
        status: 'malformed',
        records: [],
        page: null,
        limit: query.limit,
        hasNext: false,
        droppedRows: 0,
        mismatchedRows: 0,
        httpStatus: response.status,
        error: 'USAspending returned invalid JSON.'
      };
    }
    try {
      const result = normalizeAwardResponse(payload, RAVONICS_UEI, query.limit);
      return { ...result, httpStatus: response.status };
    } catch (error) {
      return {
        status: 'malformed',
        records: [],
        page: null,
        limit: query.limit,
        hasNext: false,
        droppedRows: 0,
        mismatchedRows: 0,
        httpStatus: response.status,
        error: error instanceof Error ? error.message : 'USAspending response failed validation.'
      };
    }
  } catch {
    const timedOut = controller.signal.aborted;
    return {
      status: timedOut ? 'timeout' : 'error',
      records: [],
      page: null,
      limit: query.limit,
      hasNext: false,
      droppedRows: 0,
      mismatchedRows: 0,
      httpStatus: null,
      error: timedOut ? `USAspending lookup timed out after ${timeoutMs}ms.` : 'USAspending lookup failed.'
    };
  } finally {
    clearTimeout(timeoutId);
  }
}
