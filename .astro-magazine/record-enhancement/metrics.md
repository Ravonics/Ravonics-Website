# Metrics page enhancement note

## Reader job and boundary

The `/record/metrics/` route is the Record Room's measured content inventory for contracting officers, program and
mission stakeholders, marketers, researchers, and maintainers. It answers what the captured edition contains and
which row a reviewer can inspect next. It does not claim traffic, search demand, conversion, audience behavior,
visual quality, or accessibility conformance.

The page keeps its existing measured frame, section comparison chart, exact section table, quick findings, language
index, inspection queue, source download, and method boundary. It adds a compact opening action panel, the generated
metrics scene, a searchable/filterable/sortable page inventory, and a transparent review-lane summary.

## Source and data method

- The component imports `dist/record/page-metrics.json` at build time and validates rows before rendering them.
- The page inventory renders every parsed `pages[]` row, including the two `src/` PDF-source rows that have no
  measured main zone. Missing main-zone values are displayed as an em dash rather than converted to zero.
- Inventory fields are read from existing source fields: `section`, `layout.hasMainContent`, `layout.template`,
  `media.imgTotal`, `media.imgHero`, `media.imgFooter`, `media.imgContent`, `media.bgimageCount`,
  `seo.wordCountMain`, `seo.titleLen`, `seo.descLen`, `seo.h1Count`, `seo.h2Count`, `seo.descMissing`,
  `seo.canonicalOk`, `rollup`, and `rollupReasons`.
- The source generated timestamp and existing chart/content IDs remain unchanged. The generated metrics scene uses
  the `metrics` entry in `output/record-enhancement/media/record-media-ledger.json` and is illustrative editorial
  artwork, not evidence of a measurement event.

## Review-lane criteria

The new view deliberately uses a lane label rather than a numeric score. It mirrors the source generator's own
informational rollup and keeps the reason visible in each row:

- `Review first`: source `rollup === "red"`.
- `Review next`: source `rollup === "amber"`.
- `Context only`: source `rollup === "excluded"` or `layout.hasMainContent === false`.
- `No source cue`: source `rollup === "ok"` with no recorded reason.

These lanes tell a human where to read first. They do not rank pages by quality, importance, traffic, or demand. The
current source edition has 58 captured rows, 56 main-content rows, 45 amber rows, 11 `ok` rows, and two excluded
source rows; no red rows are invented or inferred.

## Interaction and accessibility handoff

- `#record-metrics-inventory` is the stable inventory section.
- `[data-metrics-search]`, `[data-metrics-section]`, `[data-metrics-lane]`, and `[data-metrics-sort]` expose the
  local controls; `[data-metrics-reset]` clears all controls and returns to source order.
- `[data-metrics-body]` contains the server-rendered full list. `[data-metrics-status]` announces the visible count;
  `[data-metrics-empty]` communicates an empty filter result. The static row list remains usable without JavaScript.
- Each page row links to `/record/screens/#page-<number>` and keeps the page number, section, content/media values,
  metadata comparison, source rollup, and rollup reason together.
- No storage, network call, submission, third-party dependency, or hydration state is added. Search, filtering,
  sorting, and reset only mutate the local table DOM.

## Validation intent

Run Prettier on `src/components/record/pages/Metrics.astro` and this note, then run the repository's canonical Astro
check/build and the integrating Record browser pass. Review the route at desktop and mobile widths, keyboard-focus
the search/select/reset controls, verify an empty result and reset path, and capture a no-JavaScript screenshot to
confirm the complete table remains present.
