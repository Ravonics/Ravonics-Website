# Record Room acceptance matrix

Run on canonical `build/site`, not on `dist` alone. The baseline initial dist-only screenshots were replaced with real build/site captures; retain the corrected source identity in report.json.

## Navigation and rendering

- All twelve routes return 200 directly and after reload; each has one distinct title, description, canonical and visible h1. Canonical routes match the static output paths and sitemap.
- Root opens Facts. All twelve native links remain present in the specified order. Current page is announced with aria-current. Test keyboard activation, modified click/new tab, forward/back and navigation with JavaScript disabled.
- Preserve old root links #page-02, #view-gov, #view-facts, #view-downloads, #view-style, #view-verify, #view-leadership, #/journeys/... and #ops/... where originally supported. Legacy navigation must land on the right new page without loops.
- Content is statically readable without JavaScript; page links and next actions work. Old inactive panes do not enter the reading/accessibility tree or flash before initialization.
- Nested routes load shared /record JSON and screenshot assets correctly. No relative requests under e.g. /record/metrics/graph.json.

## Existing tools

- Screens search, slider, sort, selection, keyboard/fullscreen lightbox, sidebar/preview collapse remain functional.
- Nav topology renders from the frozen graph and retains inspection/path selection.
- Marketing graph analysis renders; no automatic third-party tracking/widget request occurs on unrelated pages.
- Metrics table/charts render and per-page inspection works.
- Journeys persona selection, next/previous, story/map and deep-link state remain functional.
- Ops historical register filters/export work if retained; dates/readiness claims remain labeled as snapshots.
- Federal lookup handles successful awards, genuine full-scope empty results, partial response, malformed data, timeout and unavailable API. No failure or truncated page becomes zero awards or a complete total.

## Content, sources and visuals

- Every page has a distinct reader job, substantial useful content and purposeful accessible figure/table with a stable media ID where applicable.
- Every internal link/download resolves; exposed file sizes derive from real files and documents are described accurately.
- Figures show data origin, query/period/unit and missingness/overlap limitations. Broad topic documents and hashtags cannot imply company popularity, sentiment or awards.
- Social API-unavailable states have useful link-outs, not invented scores. Third-party content is escaped; no credentials or internal-only data appear.
- Current company status uses canonical public wording without expiration dates. HUBZone geography is distinct from company certification. Founder history is distinct from corporate performance.
- Inspect desktop1440, mobile390, tablet768, wide1920, reduced motion, 200% zoom/reflow, keyboard and no-JS. Main document width must not exceed viewport (baseline mobile overflow478 vs390). Capture first viewport, next viewport and complete inner reading pane for all twelve routes.
- Run axe, inspect focus/landmarks/heading order/diagram equivalents, broken images, console and requests. Confirm retained homepage/global shell files and unrelated working-tree changes retain baseline hashes.

## Evidence

Record exact commands, exit status, output/build identity, screenshots, findings and fixes. Existing baseline check/lint/routes/journeys/media passed; format overlapped new files and is not a clean baseline. Required final validation is separate from independent review. Local passing results do not certify the pre-existing Pages artifact-flow gap documented in pipeline-assessment.md.
