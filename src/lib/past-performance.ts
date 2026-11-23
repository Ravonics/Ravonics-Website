import { z } from 'zod';

/**
 * Past-performance and capability evidence record (Ravonics/Ravonics-Website#13).
 *
 * Ravonics was founded in 2026 and has no corporate past performance yet. The
 * record keeps three kinds of evidence apart so none can be read as another:
 *   - corporate: awards and subcontracts held by Ravonics LLC itself;
 *   - founder-career: the founder's personal career history, never the company's;
 *   - partner: capability maturity of a partner company, attributed to that partner.
 * Data lives in src/data/past-performance.json; the line card (/line-card.html)
 * and its JSON-LD are generated from it, and the build fails on an invalid entry.
 */

/** Every NAICS code registered for Ravonics in SAM.gov / DSBS (.build-spec.md). */
export const REGISTERED_NAICS = [
  '541512',
  '541330',
  '541715',
  '518210',
  '541511',
  '541513',
  '541519',
  '541690',
  '611420'
] as const;

/** Internal product and code names the public site must never print (.copy-rewrite-protocol.md). */
export const FORBIDDEN_PUBLIC_NAMES = [
  'Mission Control',
  'Dream Track',
  'Dream Advisor',
  'Dream Dash',
  'Droid-Agent',
  'Growth-Agent',
  'Launch-Agent',
  'GPU Router',
  'Blade',
  'Viper World',
  'Viper Sight',
  'Hypercraft',
  'Buck-lab',
  'ORBITAL',
  'A.N.D.R.O.I.D.',
  'HardMagic',
  'FocusApiary'
] as const;

const yearMonth = z.string().regex(/^\d{4}(-(0[1-9]|1[0-2]))?$/, 'use YYYY or YYYY-MM');

const evidenceLink = z.object({
  label: z.string().min(3),
  url: z.url({ protocol: /^https$/, error: 'evidence links must use https' })
});

const entrySchema = z
  .object({
    id: z.string().regex(/^[a-z0-9-]+$/, 'id must be kebab-case'),
    entity: z.enum(['corporate', 'founder-career', 'partner']),
    /** Who the evidence belongs to: Ravonics LLC, the founder, or the partner company. */
    holder: z.string().min(2),
    awardType: z.enum(['prime', 'subcontract', 'sbir', 'sttr', 'reference', 'career']),
    title: z.string().min(5).max(120),
    agency: z.string().min(2).nullable(),
    periodOfPerformance: z.object({
      start: yearMonth.nullable(),
      end: z.union([yearMonth, z.literal('present')]).nullable()
    }),
    value: z.object({ amountUsd: z.number().int().positive(), shareable: z.literal(true) }).nullable(),
    naics: z.array(z.enum(REGISTERED_NAICS)).min(1),
    /** Capability routes this evidence supports, for example /capabilities/ai.html. */
    capabilities: z.array(z.string().regex(/^\/(capabilities|solutions)\/[a-z0-9-]+\.html$/)).min(1),
    summary: z.string().min(40).max(400),
    evidence: z.array(evidenceLink),
    /** Only entries cleared for the public site appear on the line card. */
    public: z.boolean()
  })
  .strict()
  .superRefine((entry, context) => {
    if (entry.entity === 'corporate' && entry.holder !== 'Ravonics LLC') {
      context.addIssue({
        code: 'custom',
        path: ['holder'],
        message: 'corporate evidence is held by Ravonics LLC'
      });
    }
    if (entry.entity !== 'corporate' && entry.holder === 'Ravonics LLC') {
      context.addIssue({
        code: 'custom',
        path: ['holder'],
        message: 'only corporate evidence may name Ravonics LLC as holder'
      });
    }
    if (entry.entity === 'corporate' && (entry.awardType === 'career' || entry.awardType === 'reference')) {
      context.addIssue({
        code: 'custom',
        path: ['awardType'],
        message: 'corporate evidence is an award or subcontract'
      });
    }
    if (entry.entity === 'founder-career' && entry.awardType !== 'career') {
      context.addIssue({
        code: 'custom',
        path: ['awardType'],
        message: 'founder career history is never a company award'
      });
    }
    if (entry.entity === 'partner' && entry.awardType !== 'reference') {
      context.addIssue({
        code: 'custom',
        path: ['awardType'],
        message: 'partner evidence is a reference, not a Ravonics award'
      });
    }
    if (entry.entity === 'corporate' && entry.evidence.length === 0) {
      context.addIssue({
        code: 'custom',
        path: ['evidence'],
        message: 'a corporate award needs at least one evidence link'
      });
    }
  });

export const pastPerformanceSchema = z
  .object({
    schemaVersion: z.literal(1),
    entries: z.array(entrySchema)
  })
  .strict()
  .superRefine((record, context) => {
    const seen = new Set<string>();
    for (const [index, entry] of record.entries.entries()) {
      if (seen.has(entry.id))
        context.addIssue({
          code: 'custom',
          path: ['entries', index, 'id'],
          message: `duplicate id ${entry.id}`
        });
      seen.add(entry.id);
    }
  });

export type PastPerformanceRecord = z.infer<typeof pastPerformanceSchema>;
export type PastPerformanceEntry = PastPerformanceRecord['entries'][number];

/**
 * Internal names found anywhere in the raw record. This runs on the raw data, apart
 * from the schema, so a leaked name is reported even when other fields are invalid.
 */
function forbiddenNameProblems(data: unknown): string[] {
  const entries = (data as { entries?: unknown } | null)?.entries;
  if (!Array.isArray(entries)) return [];
  return entries.flatMap((entry, index) => {
    const text = JSON.stringify(entry).toLowerCase();
    return FORBIDDEN_PUBLIC_NAMES.filter((name) => text.includes(name.toLowerCase())).map(
      (name) => `  entries.${index}: internal name "${name}" must not appear in the public record`
    );
  });
}

/** Parse the record, throwing one readable error that lists every invalid field. */
export function parsePastPerformance(data: unknown): PastPerformanceRecord {
  const result = pastPerformanceSchema.safeParse(data);
  const problems = [
    ...(result.success
      ? []
      : result.error.issues.map((issue) => `  ${issue.path.join('.') || '(record)'}: ${issue.message}`)),
    ...forbiddenNameProblems(data)
  ];
  if (problems.length > 0 || !result.success) {
    throw new Error(`src/data/past-performance.json is invalid:\n${problems.join('\n')}`);
  }
  return result.data;
}

/** Public entries grouped for the line card, corporate first. */
export function lineCardSections(record: PastPerformanceRecord) {
  const visible = record.entries.filter((entry) => entry.public);
  return {
    corporate: visible.filter((entry) => entry.entity === 'corporate'),
    founderCareer: visible.filter((entry) => entry.entity === 'founder-career'),
    partner: visible.filter((entry) => entry.entity === 'partner')
  };
}
