# CLAUDE.md

_Last verified: 2026-12-06._

Ravonics LLC public website (ravonics.com), owned by the Ravonics unit. Static HTML pages on a paid Bootstrap template, an Astro build that assembles the published artifact, and an Azure Functions lead-capture proxy in `proxy/`.

Fleet standards and the ownership statement: `hypervoid/hyperharness`, `src/hyperharness/prompts/ownership.md`. Not copied here.

## First minute

- Read `README.md` (quick start, publishing) and `.build-spec.md` (canonical facts). Use their exact values.
- Work in a worktree off `origin/main`. Changes land by MR to `main`; never push `main` or `gh-pages` directly.
- Agents do not build locally. CI builds and tests (see Pipeline).

## Layout

- Root HTML, `capabilities/`, `solutions/`, `industries/`, `company/`, `insights/`: live pages.
- `src/`: Astro routes and data. `src/data/past-performance.json` is validated by `src/lib/past-performance.ts`.
- `proxy/`: Azure Functions lead proxy (Node 24) with its own lockfile: `npm ci --prefix proxy`.
- `template/`: the untouched vendor template, reference only. `_preview-*.html` and `styles/*.html` are experiments, not production.
- `scripts/`: build, QA and publish guard (`scripts/PUBLISH-GUARD.md`). `tests/`: `node --test` suites and Playwright.
- `build/site/`: generated artifact. Never commit it.

## Pipeline and commands

- `.gitlab-ci.yml` includes DroidOpsInc/launch-sequence v0.9.0: `pipelines/static-site.yml` and `jobs/deploy-azure-function.yml`.
- Jobs: `lint`, `site:test` (`npm audit --audit-level=high`, then `CI=true npm run test:all`), `site:build` (`npm run build`, then `npm run release:check` on `build/site`), `site:publish`, `proxy:package`, `proxy:deploy`, `proxy:smoke`.
- `.github/workflows/site-quality.yml` runs `npm run test:all` on Node 26 and the production build on Node 24.
- Publish: `site:publish` fast-forwards GitLab `gh-pages` from `main`; git-mirror-sync carries it to GitHub Pages. No Argo CD application: the site has no cluster delivery (`orbital.yaml`: `delivery.live: none`).
- Lead proxy: `proxy:deploy` targets the `production/lead-proxy` environment and stays off while `RAVONICS_PROXY_CI_DEPLOY` is `disabled`, as it is in `.gitlab-ci.yml` today.
- Secrets live in masked CI variables (for example `RAVONICS_GHPAGES_TOKEN`). Never write a value into the repo or an MR.

## Traps

- `booking.html` posts to the D365 intake through the proxy and a Logic App. Preserve that integration.
- Legacy template pages take copy-only edits. Follow `.copy-rewrite-protocol.md`: no CSS, `class`/`id` or DOM changes, and an identical structural fingerprint.
- Public facts: print "SBA HUBZone Certified" with no end date, and "SAM.gov registered (Active)" with no expiration date.
- No fabricated testimonials, team faces, `aggregateRating`, or old UEI/CAGE/DUNS values.
- Founder career is never company past performance; partner entries are attributed to the partner (`docs/publishing-cadence.md`).

## Decisions

- ADR 0001 (Proposed): on-site concierge, grounded only in published site content.
- ADR 0002 (Accepted): the lead-capture proxy stays an Azure Function, delivered by GitOps.
- `docs/publishing-cadence.md`: capability evidence sources (`corporate`, `founder-career`, `partner`).
