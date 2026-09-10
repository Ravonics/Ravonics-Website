# Metrics page evidence note

- **Route/component:** `/record/metrics/` · `src/components/record/pages/Metrics.astro`
- **Reader job:** Explain what the captured page inventory can show about content, media, and metadata, then point a reviewer to a useful next inspection.
- **Distinct job:** This is the measured page inventory. It does not describe route topology (Nav), public discovery signals (Marketing), visitor behavior, or accessibility conformance.
- **Page signature:** measured frame → section distribution and word/media comparison chart → exact table equivalent → derived triage findings → vocabulary index → capture inspection queue → method/source boundary.
- **Rendering:** Static Astro fragment with scoped CSS and no props, client JavaScript, network request, or hydration. The retained metric explorer remains below the editorial fragment in the Record shell.

## Evidence source and timestamp

- The component imports `dist/record/page-metrics.json` at build time and treats the imported value as `unknown` before parsing it with guards for records, strings, numbers, and booleans. Invalid rows are omitted rather than replaced with invented measurements.
- Source `generatedAt`: `2026-09-09T02:28:49.946Z` (the value is rendered verbatim in the page). Source base: `https://ravonics.com`.
- The source contains 58 captured rows: 56 with `layout.hasMainContent === true` and two `src/` PDF-source rows outside the main-content zone. The page keeps those rows in the section table and does not turn the absent main zone into a zero-word or zero-content-image claim.
- This is the generated capture inventory, not a claim about every page currently reachable on the live site. The downloadable public source is `/record/page-metrics.json`.

## Calculations and selection criteria

- Section rows are grouped by the source `section` value in first-seen order. Main-word totals use `seo.wordCountMain`; content-image totals use `media.imgContent`; HTML section totals use `layout.sectionCount`.
- Main-section averages divide each section total by rows where `layout.hasMainContent` is true and display at most one decimal place. The chart scales each average against the largest average in this source; it is a comparison graphic, not a score.
- The four headline values are the captured row count, main-content row count, total main-zone content images, and total main-zone words. Current values are 58, 56, 362, and 31,765 respectively.
- Current section rollups are 45 `amber`, 11 `ok`, and zero `red` among main-content rows. The source comment defines rollups as informational magnitudes, so the page explicitly directs readers to the row-level reason and human review.
- The language table renders the first eight entries from the source `siteTerms` array. Counts are token occurrences and the number of captured pages containing a token; they are not search demand or visitor metrics.
- The Screens inspection queue is selected deterministically from parsed main rows: highest `seo.wordCountMain`; highest `media.imgContent / max(seo.wordCountMain, 1)` ratio; and the first row in source order with `media.imgContent === 0`. Each link uses the source `number` as `/record/screens/#page-<number>`.

## Interpretation boundaries

- The section comparison is useful for questions such as whether a media frame explains the copy beside it or whether a short, image-heavy row deserves manual inspection. It does not establish editorial quality, readability, conversion, search ranking, sentiment, or audience behavior.
- Static a11y fields in the source are report signals only. Contrast ratios, focus order, keyboard traps, and screen-reader quality are not statically computable from this JSON; the page names that boundary instead of presenting a conformance result.
- The source capture contains page structure, metadata, and image counts. It does not establish current live-site reachability, a complete current sitemap, or the performance of any page in a visitor session.

## Validation

- Focused formatting validation: `npm exec --offline -- prettier --check src/components/record/pages/Metrics.astro .astro-magazine/record-upgrade/pages/metrics.md` — passed.
- `npm exec --offline -- astro check` was attempted, but the shared workspace was mid-integration: the route bridge currently has unresolved sibling component/data imports and therefore reports errors outside this owned scope. Rerun after the architecture and remaining Record page components settle.
- The component should also be covered by the primary agent’s production build and Record browser route pass at `/record/metrics/` and `/record/screens/#page-1`, `#page-19`, and `#page-33`; browser acceptance remains an integration concern because the retained shell and route bridge are outside this owned scope.
