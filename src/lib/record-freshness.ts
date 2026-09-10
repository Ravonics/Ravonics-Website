const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

export type RecordFreshnessStatus = 'fresh' | 'stale' | 'unknown';

export interface RecordFreshnessResult {
  status: RecordFreshnessStatus;
  ageMs: number | null;
  staleAfter: string | null;
}

function timestamp(value: string | number | Date | null | undefined): number {
  if (value instanceof Date) return value.valueOf();
  if (typeof value === 'number') return value;
  return Date.parse(value ?? '');
}

/** Derive freshness from the snapshot timestamp at a caller supplied point in time. */
export function getRecordFreshness(
  generatedAt: string | null | undefined,
  maxAgeDays: number | null | undefined,
  now: string | number | Date
): RecordFreshnessResult {
  const generatedAtMs = timestamp(generatedAt);
  const nowMs = timestamp(now);
  const ageMs = Number.isFinite(generatedAtMs) && Number.isFinite(nowMs) ? nowMs - generatedAtMs : null;
  const maxAgeMs =
    typeof maxAgeDays === 'number' && Number.isFinite(maxAgeDays) && maxAgeDays >= 0
      ? maxAgeDays * MILLISECONDS_PER_DAY
      : null;
  const staleAfterMs = maxAgeMs !== null ? generatedAtMs + maxAgeMs : Number.NaN;
  const staleAfterDate = Number.isFinite(staleAfterMs) ? new Date(staleAfterMs) : null;
  const staleAfter =
    staleAfterDate && Number.isFinite(staleAfterDate.valueOf()) ? staleAfterDate.toISOString() : null;

  return {
    status:
      ageMs === null || ageMs < 0 || staleAfter === null
        ? 'unknown'
        : nowMs >= staleAfterMs
          ? 'stale'
          : 'fresh',
    ageMs,
    staleAfter
  };
}
