# Past-performance record

Refs Ravonics/Ravonics-Website#21 (slice of #13).

The record lives in `src/data/past-performance.json`. It is validated by
`src/lib/past-performance.ts`, and its tests live in `tests/past-performance.test.mjs`.
This guide is written from those three files. If they disagree with it, they win.

## What reads the record

- **Line card** (`/line-card.html`, `src/pages/line-card.astro`): lists the public entries,
  grouped as corporate, founder career and partner. `lineCardSections` in
  `src/lib/past-performance.ts` does the grouping.
- **Service JSON-LD** (`src/lib/service-schema.ts`): lists the public entries as evidence on
  the Service schema.

An entry with `"public": false` appears in neither place.

## Entity kinds and attribution

Every entry has one `entity` value. The schema ties each value to a holder and an
`awardType`, so evidence cannot be filed under the wrong party.

| `entity` | `holder` must be | `awardType` must be | Meaning |
|---|---|---|---|
| `corporate` | `Ravonics LLC` | `prime`, `subcontract`, `sbir` or `sttr` | Awards and subcontracts held by Ravonics LLC. Needs at least one evidence link. |
| `founder-career` | the founder's name, never `Ravonics LLC` | `career` | The founder's personal history. It is never presented as company past performance. |
| `partner` | the partner company's name, never `Ravonics LLC` | `reference` | A partner's capability maturity, attributed to that partner. |

Attribution rule: each entry names its holder, and no entry may be read as belonging to
a party other than that holder. Only `corporate` evidence may name Ravonics LLC. Ravonics
was founded in 2026 and has no corporate past performance yet, so the corporate group may
be empty.

## Fields

The top level has two fields: `schemaVersion` (must be `1`) and `entries` (a list).
Each entry has these fields. The schema rejects any other field.

- `id`: kebab-case, unique across the record. Example: `partner-research-bench`.
- `entity`: one of `corporate`, `founder-career`, `partner`.
- `holder`: who the evidence belongs to. At least two characters.
- `awardType`: one of `prime`, `subcontract`, `sbir`, `sttr`, `reference`, `career`. Must
  match `entity` as shown above.
- `title`: 5 to 120 characters.
- `agency`: the buying agency, or `null` when there is none. At least two characters when set.
- `periodOfPerformance`: an object with `start` and `end`. Each is `YYYY` or `YYYY-MM`, or
  `null`. `end` may also be the word `present`.
- `value`: `null`, or an object with `amountUsd` (a positive whole number) and
  `"shareable": true`. Only give a dollar value when it is public.
- `naics`: a list of at least one code. Every code must be in the registered list
  `REGISTERED_NAICS` in `src/lib/past-performance.ts`.
- `capabilities`: a list of at least one route of the form `/capabilities/<name>.html` or
  `/solutions/<name>.html`. Each route must exist as a page; a test checks this.
- `summary`: 40 to 400 characters. It must not name internal products. The guardrail
  `FORBIDDEN_PUBLIC_NAMES` in `src/lib/public-guardrails.ts` lists them, and the build
  rejects any match.
- `evidence`: a list of `{ "label", "url" }` objects. The label is at least three characters.
  The URL must use `https`. May be empty for `partner` and `founder-career` entries; a
  `corporate` entry needs at least one.
- `public`: `true` to show the entry on the line card and in the Service JSON-LD.

## How to add an entry

1. Confirm the fact from a source you can link. For a corporate award, use USAspending,
   SAM.gov or the agency's award notice.
2. Add an object to `entries` in `src/data/past-performance.json`. Set `"public": false`
   until the owner clears it for the website.
3. Add each source as an evidence link with an `https` URL. Give a dollar value only when
   it is public, with `"shareable": true`.
4. Run `npm test`. It runs the record checks in `tests/past-performance.test.mjs`, and the
   build fails on any invalid entry.
5. Open a Draft MR. The line card and Service JSON-LD update when it merges.

Do not add entries from memory or from figures in other documents. Every entry needs a
source a reviewer can open.

## Related

- `docs/publishing-cadence.md`: how capability evidence is used in posts, and the review
  checklist for each one.
