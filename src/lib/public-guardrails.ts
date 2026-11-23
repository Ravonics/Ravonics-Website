/**
 * Public-content guardrails shared by everything that publishes or generates text
 * about Ravonics: the past-performance record and line card, the concierge corpus
 * built from each release, and the concierge output filter (ADR 0001).
 * Source of truth: .copy-rewrite-protocol.md and .build-spec.md. Adding a name here
 * protects every consumer at once.
 */

/** Internal product and code names the public site must never print. */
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

/**
 * Names that are also ordinary English words ("rotor blade", "orbital mechanics").
 * They match only in the exact capitalisation of the internal name; every other
 * name matches in any case.
 */
const EXACT_CASE_NAMES: ReadonlySet<string> = new Set(['Blade', 'ORBITAL']);

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** A name matches as a whole term: no letter or digit directly before or after it. */
const FORBIDDEN_NAME_PATTERNS = FORBIDDEN_PUBLIC_NAMES.map((name) => ({
  name,
  pattern: new RegExp(
    `(?<![\\p{L}\\p{N}])${escapeRegExp(name)}(?![\\p{L}\\p{N}])`,
    EXACT_CASE_NAMES.has(name) ? 'u' : 'iu'
  )
}));

/** Every forbidden internal name that occurs in the text, in list order. */
export function findForbiddenNames(text: string): string[] {
  return FORBIDDEN_NAME_PATTERNS.filter(({ pattern }) => pattern.test(text)).map(({ name }) => name);
}

/**
 * Phrasings that state a certification, registration or clearance Ravonics does not
 * hold. SBA HUBZone is the only certification held; CMMC, FedRAMP, ITAR, AS9100 and
 * a GSA Schedule are roadmap only, and the founder's Public Trust is the only
 * clearance. Honest roadmap wording ("CMMC assessment planned", "FedRAMP-aligned
 * architecture") does not match.
 */
const UNHELD_CLAIM_PATTERNS: readonly { claim: string; pattern: RegExp }[] = [
  {
    claim: 'CMMC certification',
    pattern:
      /\bCMMC(?:\s+(?:Level|L)\s*[1-3])?\s+(?:certified|certification\s+(?:held|achieved)|compliant|accredited)\b/i
  },
  {
    claim: 'FedRAMP authorization',
    pattern: /\bFedRAMP\s+(?:authori[sz]ed|certified|approved|in\s+process|ready)\b/i
  },
  { claim: 'ITAR registration', pattern: /\bITAR[\s-]+(?:registered|certified)\b/i },
  { claim: 'AS9100 certification', pattern: /\bAS\s?9100[A-D]?\s+(?:certified|registered)\b/i },
  {
    claim: 'GSA Schedule',
    pattern:
      /\b(?:GSA\s+(?:Schedule|MAS)\s+(?:holder|contract\s+holder|awarded|approved)|on\s+the\s+GSA\s+Schedule)\b/i
  },
  {
    claim: 'TS/SCI clearance',
    pattern: /\bTS\/SCI[\s-]+(?:cleared|clearances?)\s+(?:team|workforce|personnel|staff|engineers)\b/i
  },
  { claim: 'SCIF facility', pattern: /\bSCIF[\s-]+(?:capable|access|facilit(?:y|ies))\b/i }
];

/** Every unheld certification, registration or clearance the text states as held. */
export function findUnheldCertificationClaims(text: string): string[] {
  return UNHELD_CLAIM_PATTERNS.filter(({ pattern }) => pattern.test(text)).map(({ claim }) => claim);
}
