# Record Room implementation plan

Source brief: `/tmp/recordplan.md`. Mode: focused existing-site remediation using build-astro-magazine. Primary owns architecture, integration, evidence, and final acceptance.

## Acceptance criteria

- Preserve all twelve tabs, the recognizable split-pane shell, preview tools, brand, and unrelated working-tree changes.
- Real static, directly loadable URLs for every page; `/record/` opens Facts. Order: Facts, Leadership, Federal, Verify, Files, Marketing, Journeys, Nav, Metrics, Ops, Screens, Style. Native links support reload, modified click, keyboard and history. Preserve legacy view/page fragment links.
- Each page answers a different reader question, offers substantive useful content and a purposeful accessible infographic/table/diagram, sources, limitations, and a relevant next action. Static reading remains useful without JavaScript.
- Public evidence distinguishes company declarations, independently verifiable records, site inventory, live data, dated snapshots, unavailable data, and plans. No invented metrics, sentiment, awards, partners, certifications, or freshness dates.
- Research usable public datasets and social discovery. Implement a useful supported public-data path with explicit provenance and empty/error/stale states. Social hashtags must distinguish broad topic activity from Ravonics mentions; API/access limitations cannot become fake sentiment charts.
- Verify integrated production output: direct URLs and metadata, all twelve pages desktop/mobile, no overflow or runtime errors, existing preview/search/journey tools, no-JS reading, accessibility, and independent editorial/code review.

## Architecture and ownership

Installed Astro: 7.2.4. Static site, no adapter. Existing viewer source: `dist/record/index.html`; build copies its assets into `build/site/record`. Preserve this shell through an Astro document bridge, with per-page static editorial components and real page navigation. Avoid framework/runtime/deployment changes.

Primary freezes shared contracts before implementation: one page component per tab under `src/components/record/pages/`, names Facts, Leadership, Federal, Verify, Files, Marketing, Journeys, Nav, Metrics, Ops, Screens, Style. Each agent owns only its component and a matching evidence note under `.astro-magazine/record-upgrade/pages/`. Shared routing, shell, style, source-ingestion, and tests each have separate owners. Page bodies use semantic HTML, scoped CSS, and existing source data; no outer document/global nav.

1. **Discovery and baseline** — explorer inventories all tabs and runtime dependencies; separate browser explorer captures desktop/mobile baselines; pipeline explorer resolves Launch Sequence pin/composition and consumer checks. Preserve initial dirty files. Record imported evidence as unknown until rechecked.
2. **Routing and shell** — architecture worker owns Astro Record bridge/routes, shared page registry, legacy viewer changes, record build-copy integration, and route ledger integration. Page links and static content are the primary contract; legacy tools remain within retained shell. Wait for baseline capture before visible edits.
3. **Page desks** — one implementation agent per tab, in waves (six concurrent children maximum). Facts: identity and reader orientation. Leadership: people versus organizations and evidence boundaries. Federal: external records/data. Verify: reproducible verification workflow. Files: document library and selection guidance. Marketing: content reach and public signals. Journeys: audience task paths. Nav: site structure and reachability. Metrics: measured page inventory and interpretation. Ops: readiness evidence and next steps. Screens: visual archive/capture scope. Style: usable brand reference.
4. **Data integration** — public-data worker owns ingestion/normalization and data evidence; coordinates a stable import contract with Federal and Marketing. Source research precedes factual assertions. Prefer supported, keyless public data; never expose credentials or bypass access controls. If social APIs require unavailable authorization, provide honest platform discovery links and document exact enablement requirements.
5. **Regression coverage** — test worker owns Record-specific browser/data tests and necessary updates to existing Record tests for new default/navigation. Cover every route, legacy links, back/forward, no-JS, keyboard, data failure behavior and tools.
6. **Integrate and review** — primary integrates, inspects final diff, resolves overlap/dependencies; independent reviewer checks code/security/regressions and editorial differentiation/visual evidence. Fix all in-scope findings.
7. **Final verification** — verifier runs canonical applicable check/lint/format/route/journey/media/proxy/site/browser/release checks against the production artifact; inspect all Record routes at desktop/mobile and retain screenshots, network/console findings and accessibility evidence. Run Launch Sequence consumer linter and document pin/commit/artifact flow. Separate baseline failures from regressions.
8. **Handoff** — update this plan with status, evidence paths, changed files, source methodology, authoring instructions, unresolved risks and exact next action. Request is execution, not explicit ship: no push, merge, deployment or external notification is inferred.

## Validation and scope gates

Canonical commands: `npm run check`, `npm run lint`, `npm run format:check`, `npm run routes:check`, `npm run journeys:check`, `npm run media:check`, `npm test`, `npm run build`, `npm run site:check`, `npm run test:browser`, `npm run release:check`. Run builds sequentially; Playwright's existing config itself builds. Add focused tests where needed. Do not use a local test as pipeline/deployment proof.

Launch Sequence consumer currently pins `v0.2.5`, `/pipelines/static-site.yml`; resolved commit `7b817a720e9d89217ab74c08e8223909f51d8e26`; pinned consumer linter passed (150 templates). See pipeline-assessment.md for the existing publication artifact-flow gap. Existing CLAUDE copy-only/no-build instructions describe an obsolete stage and conflict with the user's explicit routing/visual enhancement and SDLC request; current authorization governs this bounded work.

Baseline adoption: `.astro-magazine/adoption/adoption-20260909T115108532Z-1482003-0a4594da414d.json`. Prior full-publication checkpoint is historical and does not certify this upgrade. Preserve broader studio state; keep focused acceptance here.

## Current checkpoint

- All twelve page components and the shared route/document bridge are implemented.
- One agent owned each page, with separate discovery, baseline, pipeline, public-data, regression, review and verification workstreams; implementation used sequential waves within the six-child concurrency limit.
- Public-data ingestion and freshness regression tests are included in normal `npm test`.
- Independent source review is complete; link, freshness, taxonomy, retry, initialization, accessibility, mobile layout and journey-state findings are addressed.
- Final acceptance passed: 39 focused browser tests, 12 routes with zero axe violations, 72 responsive/visual checks, canonical build and all applicable source/artifact gates. The broader suite's nine unrelated baseline accessibility failures are documented in `validation.md`.
- No commit/push/deployment was requested. Publishing boundary and the existing consumer artifact-flow gap are in `pipeline-assessment.md`.

Completed evidence and maintenance notes: `validation.md`, `handoff.md`, `source-manifest.json`, `media-ledger.json`, and `checkpoint.json`.
