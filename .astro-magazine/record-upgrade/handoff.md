# Record Room upgrade handoff

## Scope and architecture

The brief in `/tmp/recordplan.md` is implemented as twelve native Astro pages. `/record/` opens Facts. The remaining routes are Leadership, Federal, Verify, Files, Marketing, Journeys, Nav, Metrics, Ops, Screens, and Style, in that order. Each has a separate static component, distinct content and figures, metadata, sources, and next actions.

The route registry is `src/data/record-pages.ts`; the sitemap/RSS contract is in `scripts/site-routes.mjs`. `RecordDocument.astro` and `src/lib/record-document.ts` bridge the retained viewer source in `dist/record/index.html`. Capture and graph data remain unchanged. The canonical build moves only Record's generated `.html` documents to directory `index.html` paths before copying adjacent datasets and screenshots. Other site routes retain their existing output format.

The new native links replace the visible legacy tab controls. Legacy page/view/journey/Ops fragments retain entry paths. Static reading works without JavaScript; interactive tool links appear after enhancement. The Screens search, sorting, sizing, preview and lightbox, graph, journey, metrics, historical operations register and live federal lookup remain available.

## Public data and content maintenance

`src/data/record-public-data.json` contains a bounded Federal Register snapshot with query, period, unit, request/record limits, source links, timestamp and unavailable/partial states. See `public-data.md` for the exact refresh command and source method. Marketing computes freshness at build time; the thirty-day boundary and future/missing timestamps have unit coverage. A saved count measures matching documents, not company reach, sentiment or demand. Queries can overlap.

Social discovery links go to human-readable platform hashtag searches. No social API dataset, sentiment score or mention count is claimed. Google Trends is an explicit outbound link rather than an automatic widget.

USAspending performs six bounded requests, one per award category, with an eight-second timeout, current assistance codes, strict result validation, finite amount handling, sample labels, group coverage, unavailable/partial states and retry. Results are never described as a complete award total. Source mapping: https://github.com/fedspendingtransparency/usaspending-api/blob/master/usaspending_api/awards/v2/lookups/lookups.py.

Page evidence notes are in `pages/`. The operations register remains explicitly historical (8 September 2026); it is not a current release or certification attestation. Company declarations, founder history, partner roles, geographic eligibility and firm certification remain distinct.

## Validation and artifacts

Acceptance matrix: `test-matrix.md`. Baseline and final visual evidence: `output/record-upgrade/baseline/` and `output/record-upgrade/final/`. Regression coverage: `tests/record-room.spec.ts`, `tests/record-public-data.test.mjs`, `tests/record-freshness.test.mjs`, and the updated Screens entry in `tests/site.spec.ts`.

Final verification results are recorded in `checkpoint.json` and `validation.md`. Independent review and accessibility findings were addressed before final acceptance. Temporary integration artifacts are not final acceptance evidence.

## Delivery boundary

No commit, push, merge or deployment was requested. This task implements and validates the working tree. The existing Launch Sequence consumer pins v0.2.5 (commit `7b817a720e9d89217ab74c08e8223909f51d8e26`); its consumer linter passed. `pipeline-assessment.md` records the pre-existing artifact-selection gap: before publishing, configure the owning branch/pipeline to build and publish `build/site`, verify the pipeline, then obtain protected publication authorization. Local browser success does not establish a deployed result.
