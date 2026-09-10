# Record Room validation

## Independent review

`record_review` found and rechecked corrections for a broken Facts link, age-independent Marketing freshness, no-JavaScript tool links, concurrent retries, current USAspending categories/codes, and tool initialization coupled to unrelated capture metadata. Focused re-review found no material issue remaining in those fixes. `record_verify` independently ran checks and accessibility inspection; `record_a11y_pages` repaired component semantics and contrast. Final runtime acceptance remains required for any later integration fix.

## Checks completed

- Type/Astro check: pass, zero errors/warnings; one existing unused `count` hint in `src/pages/insights/index.astro`.
- Lint and formatting: pass after integrating page formatting.
- Journey data: pass (9 journeys, 32 steps, 5 personas, 73 graph nodes).
- Media manifest: pass (66 entries, 66 unique IDs).
- Proxy tests: 14/14 pass.
- Public-data tests: 7/7 pass.
- Freshness tests: 3/3 pass, including boundary, missing metadata and future timestamps.
- Launch Sequence v0.2.5 consumer linter: pass; resolved commit and artifact-flow limitation in `pipeline-assessment.md`.
- Protected hashes: homepage, shared CSS, editorial CSS, team image, quality script and original capture/graph/metrics datasets unchanged. Only the intended viewer source changed among checkpointed files.

## Browser integration findings

The initial production build exposed Astro file-versus-directory output behavior; the canonical build now promotes all twelve Record documents to their intended directory URLs. Subsequent browser review corrected legacy-script escaping, duplicate legacy controls, mobile overflow, screen-reader text escaping a scrolling table, excessive title sizes, tool initialization, hidden/no-JavaScript affordances, malformed ARIA/list semantics, and one contrast failure.

Desktop 1440 and mobile 390 capture audit: 24/24 HTTP 200, one h1 per page, no horizontal document overflow, no broken images or page errors in the audited candidate. Final evidence is regenerated after the last canonical build. Mocked federal calls are explicitly identified; visual checks do not claim real awards or live retrieval success.

The broad browser run finished with 261 passed and 12 failed: three Record integration regressions (initial preview state, skipped transitions, journey deep-link reset), the About baseline, and eight report baseline failures. Record fixes were independently reviewed and retested; final focused results are recorded below. The later timing-test timeout was a test setup defect (same-document navigation did not reload resources); its corrected isolated rerun passed.

## Confirmed unrelated baseline failure

The full-site browser suite flags `/company/about.html`: nine `.op-5.fs-15` fact labels have `#aeb1b8` on white, contrast 2.14:1 against a 4.5:1 requirement. The verifier confirmed About source is byte-identical to HEAD and the served global styles match the pre-task protected hashes; no Record stylesheet loads there. `.op-5 { opacity: .5 }` is not overridden because the About fact container lacks `.company-facts`. Evidence: `/tmp/record-final-unrelated-about-axe.log`.

Next action for that separate defect: add the appropriate fact-container class or a scoped opaque label style on About, then rerun its route accessibility test. This Record task preserves the user's unrelated page/style changes and does not claim the entire site's browser suite is green.

Eight report routes also have pre-existing contrast failures (40 nodes each): the global absolute dark `header` style affects `.brief-cover`, and the protected publication stylesheet uses `#ffc66d` page numbers on white. The verifier confirmed their templates/helpers/corpus are unchanged from HEAD, their publication CSS matches the pre-task hash, and no Record CSS loads there. Evidence: `/tmp/record-final-unrelated-reports-axe.json`. Next action is a separate scoped report-cover/page-number style correction followed by the eight report route tests.

## Final candidate

Accepted for the focused Record scope.

- Canonical build completed through Playwright's configured web server.
- `npx playwright test tests/record-room.spec.ts tests/site.spec.ts --grep 'Record Room|Federal award|/record/|record viewer|sitemap/'`: **39/39 passed** (`/tmp/record-accepted-browser.log`).
- Independent final check, lint, formatting, normal test, journey, media, route, site-quality and release-provenance gates: **passed**. Normal `npm test` now includes 14 proxy tests and 10 Record data/freshness tests.
- Route and site-quality gates cover **240** routes; source/type check has zero errors/warnings and one unrelated existing Insights unused-variable hint.
- Final canonical axe audit: **12/12 routes, zero violations at any severity**, with six explicitly mocked empty USAspending POSTs. See `output/record-upgrade/final/axe-integration.json`.
- Desktop/mobile screenshot audit: **24/24** successful routes, no page errors, broken images or document overflow. Additional reflow audit: **48/48** checks pass at 320, 768, 1920 and 720 CSS pixels. The 720px/device-scale-2 case emulates 200% reflow geometry; it does not claim browser UI zoom was changed.
- Primary reviewed the page screenshots and figures; independent review closed the journey state fix after checking both resource completion orders.
- Final artifact SHA-256: `74a3ed78ece969d2a74ba9ba05d9ca2dec46a6de88efea14053b5a4253e8fdb6`.
- Build provenance records existing HEAD `d3d28050be654ad075bd4dced4b2230d2691f311`. This is an uncommitted working-tree implementation; `source-manifest.json` records the actual changed source hashes alongside artifact identity.
- Final scoped diff whitespace check passed. Protected source/data hashes remain unchanged. Normal PDF rebuilds refreshed their hashes, build identities and review timestamps; every other field in all eight pre-existing brief metadata files matches its pre-task backup.

The Record upgrade is accepted. The nine independent About/report contrast failures and pre-existing pipeline artifact-selection gap remain separate, explicitly documented next actions.
