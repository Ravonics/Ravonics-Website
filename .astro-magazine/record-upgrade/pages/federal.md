# Federal page evidence note

- **Route/component:** `/record/federal/` · `src/components/record/pages/Federal.astro`
- **Reader job:** Help a federal buyer, researcher, or collaborator choose the public record that answers the question at hand, then interpret the live award lookup and dated policy snapshot without overclaiming.
- **Distinct job:** This page owns the government-record landscape, award-data limits, and selected Federal Register policy context. Facts owns identity orientation, Verify owns the reproducible check, and Marketing owns public reach/topic-count presentation.
- **Checked:** 2026-09-09
- **Visual method:** A four-lane source-to-question map is paired with an accessible coverage matrix. The policy section renders two newest records from each committed Federal Register source and preserves direct Federal Register/GovInfo links. The page has no client runtime or network request.

## Evidence basis

1. [`public-data.md`](../public-data.md) and [`src/data/record-public-data.json`](../../../src/data/record-public-data.json) define the committed snapshot, three Federal Register queries, exact retrieval time, 30-day `staleAfter`, source states, hard limits, and retained record fields.
2. [Federal Register API documentation](https://www.federalregister.gov/developers/documentation/api/v1) is the official source for the keyless API path. Each rendered policy card links to its exact query and each retained document links to FederalRegister.gov and GovInfo when a PDF URL is present.
3. [USAspending API documentation](https://api.usaspending.gov/) is the official source link for the retained live award lookup. The page explains the existing viewer's bounded per-group sample, partial responses, and unavailable/unknown boundary without changing the legacy lookup.
4. [SAM.gov entity search](https://sam.gov/search/?q=YCBDVKN1A9G7) and [SBA Small Business Search](https://search.certifications.sba.gov/) are source destinations for current entity/profile checks. The fragment does not copy a live result from either service.

## Public identifiers and attribution boundary

- The only company identifiers rendered are the canonical public Ravonics LLC UEI `YCBDVKN1A9G7` and CAGE `20DS8`.
- The page does not render an EIN, validity/expiration date, internal record ID, credential, or build-spec text.
- A SAM.gov registration or SBA/HUBZone statement is not presented as a contract win, clearance, delivery record, or past-performance finding.
- A Federal Register full-text match describes a public document. It does not establish Ravonics activity, an agency relationship, an award, an endorsement, or company performance.

## Award interpretation

The retained USAspending view queries the public UEI in the browser. Its visible rows are a live third-party response at lookup time. The legacy implementation requests page one with a limit of ten per award-type group and merges the returned sample; the rendered page therefore explains that a merged display is not a complete award history or total-dollar measure. A malformed response, timeout, API outage, or failed group remains partial or unavailable. The page states that no award absence is inferred from an outage and sends readers to the source for a repeat check.

The Federal page does not fabricate an award, dollar total, customer, contract win, or corporate achievement. It does not modify the legacy USAspending code; architecture owns that runtime behavior.

## Snapshot and freshness method

- At build, `staleAfter` is parsed from the committed JSON and compared with `Date.now()`.
- A source marked `unavailable` remains unavailable. A non-unavailable source becomes visibly `stale` after the freshness boundary while its retained records remain labeled as a dated snapshot.
- An unavailable source renders no count and no records; it never renders as zero.
- Current snapshot values are generated 2026-09-09, cover 2023-01-01 through 2026-09-09, retain at most five newest records per source, and report units as documents.
- Counts are Federal Register API `count` values for full-text term matches. The visual does not turn counts into a reach, sentiment, award, customer, or company-activity metric.

## Infographic and accessible equivalent

The `data-media-id="federal-source-question-map"` figure is a source-to-question map with four numbered lanes: SAM.gov entity, SBA profile, USAspending award lookup, and Federal Register policy context. The adjacent coverage table repeats the map in semantic rows with source action, what the source can establish, and the next evidence still required. The figure's text equivalent states that order communicates source scope only; it never implies approval, clearance, certification, award, or performance.

The policy cards are a curated newest-two sample from each of the three committed source arrays. They intentionally do not repeat Marketing's topic-count chart. Every card keeps the query, date window, source state, count interpretation, retrieval date, exact API query, and original document/PDF links visible.

## Validation and next review

- Focused checks: format the owned files with Prettier, run `astro check`/TypeScript after the shared route resolves, inspect direct `/record/federal/` output, and test link targets and 390px wrapping in the retained viewer.
- Integration should verify one page `h1`, no private identifiers, no network request in the component, stable `data-media-id`, an explicit unavailable/stale state, and the live lookup link to the retained `#gov-pane` below the editorial fragment.
- Recheck the snapshot and official source guidance before the 30-day freshness window, or rerun `scripts/ingest-record-public-data.mjs` intentionally with a reviewed diff.
