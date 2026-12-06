# CLAUDE.md

Ravonics LLC marketing site (ravonics.com): static HTML on a purchased Bootstrap "designesia" template, owned by the Ravonics group.

_Last verified: 2026-12-06._

Fleet standards are in the hyperharness docs; they are not copied here. `README.md` covers the build, tests and CI publishing.

## THE IRON RULE: copy-only edits

The template is paid for. Edit only human-readable text nodes and meta/JSON-LD text values. Forbidden: any `<style>` or CSS change, any new or edited `class`/`id`, adding or removing a DOM element, changing card, slot or team counts, Bootstrap grid classes (`col-lg-*`, `row`), `<img src>`, icons or link structure, or text length by more than about 15%. Gate: the structural fingerprint (counts of `<div`, `class=`, `<style`, `col-`) stays identical per file. Full rules: `.copy-rewrite-protocol.md`.

## Canonical facts

`.build-spec.md` is the single source for verified identifiers and claims; use its exact values. Key constraints:
- HUBZone: public phrasing is "SBA HUBZone Certified" with no end date printed. Keep JSON-LD `validFrom`; omit `validThrough`.
- SAM.gov: "SAM.gov registered (Active)"; never print the expiration date.
- No fabricated testimonials, team faces or `aggregateRating`. Old UEI/CAGE/DUNS values must not reappear.

## Layout

- Root HTML and `capabilities/`, `solutions/`, `industries/`, `company/`, `insights/` are the live site.
- `template/` is the pristine vendor template: reference only, never published.
- `_preview-*.html` and `styles/*.html` are colour-scheme experiments. The live scheme is `css/colors/scheme-01.css`.
- `scripts/build-site.mjs` (`npm run build`) writes the published artifact to `build/site`.
- `booking.html` posts to the D365 lead intake through `proxy/` (Azure Function) and a Logic App. Keep that wiring when editing; the proxy source is `proxy/src/index.js`.

## Build, test, ship

- Local: `npm run build`, `npm run check`, `npm run lint`, `npm test`, `npm run test:browser`. Full set: `npm run test:all`.
- CI: `.gitlab-ci.yml` includes `DroidOpsInc/launch-sequence` `/pipelines/static-site.yml` (pinned v0.9.0) and `/jobs/deploy-azure-function.yml`. Repo jobs: `lint`, `site:test`, `site:build`, `site:publish`, `proxy:package`, `proxy:deploy`, `proxy:smoke`.
- Deploy: `site:publish` fast-forwards GitLab `gh-pages` from `main`, and ravonics.com is served from GitHub `gh-pages`, which reaches GitHub by an external route (`GITHUB_MIRROR_EXTERNAL`). In this repo's CI, `site:publish` is the only job that pushes `gh-pages`.
- Git: push feature branches only. Ship by MR into `main`. Never push to `main` or `gh-pages` directly.

## Binding decisions

- ADR 0001 `on-site-concierge`: Proposed. Going live waits on the owner approvals listed in that ADR.
- ADR 0002 `lead-capture-proxy`: Accepted.
