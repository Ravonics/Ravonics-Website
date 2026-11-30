# Ravonics LLC — Corporate Website

[![SBA HUBZone Certified](https://img.shields.io/badge/SBA-HUBZone%20Certified-green)](<>)
[![SAM.gov](https://img.shields.io/badge/SAM-Active-blue)](<>)

Ravonics is a West Virginia-based SBA HUBZone Certified defense technology company delivering AI/ML, autonomous systems, computer vision, zero-trust architecture, and quantum-ready solutions to federal and Department of War customers.

This repository contains the public-facing corporate website at [ravonics.com](https://ravonics.com).

_Last verified: 2026-11-13._ (Checked against `package.json`, `.gitlab-ci.yml`, the scripts and the page
folders on that date.)

## About

Ravonics partners with Droid Ops Inc, Dream Limited, Viper Dynamics, and the INSTAR Lab to bring production-deployed partner technology to federal missions — from secure DevSecOps and sovereign AI inference to zero-trust networking and validated edge computer vision.

## Tech Stack

- **Hosting:** GitHub Pages (behind Cloudflare for DDoS protection + CDN), published from CI (see Publishing)
- **Stack:** Astro 7 static build bridge, legacy HTML/CSS/vanilla JS shell
- **Template:** Designesia (licensed)
- **Media:** AVIF images, self-hosted cinematic MP4 hero
- **Forms:** Azure Functions lead proxy (`proxy/`: Turnstile check, per-IP rate limit) → Logic Apps → Dynamics 365
- **Tests:** Playwright route and customer-journey specs (`tests/`), axe accessibility checks, proxy unit tests
- **Structured data:** every JSON-LD block is validated against a pinned schema.org vocabulary (`src/data/schema-vocabulary.json`; refresh it with `npm run schema:vocabulary -- --version <v> --sha256 <hex>`), in `npm test` for page sources and by `npm run schema:check` on the built artifact
- **Security:** Content-Security-Policy, Cloudflare Turnstile CSP verification

## Quick Start

```bash
# Install dependencies (the proxy has its own lockfile)
npm ci
npm ci --prefix proxy

# Build and serve the tested static artifact
npm run build
python3 -m http.server 8000 --directory build/site

# Run the complete quality gate
npm run test:all

# Verify the deployed proxy without submitting a lead
npm run proxy:smoke
```

## Structure

```
├── booking.html            # RFP/RFI intake form
├── contact.html            # General contact form
├── company/                # About, team, certifications, doing business
├── capabilities/           # 10 capability pages
├── solutions/              # 7 solution pages
├── industries/             # 4 industry pages
├── insights/               # Blog/articles and reports
├── images/                 # AVIF + PNG assets
├── css/                    # Styling
├── js/                     # JavaScript
├── live-overlay/           # Record Room, sitemap and visual-sitemap routes overlaid on the build
├── proxy/                  # Azure Functions lead-capture proxy source
├── scripts/                # QA, build, publish-guard and provenance tooling
├── src/                    # Astro routes and migration foundation
├── tests/                  # Playwright specs (site.spec.ts, customer-journeys.spec.ts)
└── template/               # Untouched vendor template; reference only, never published
```

## Publishing

Publishing is done by CI; hand publishing is retired (FocusApiary/infrastructure#524).
The GitLab pipeline (`.gitlab-ci.yml`, built on the `DroidOpsInc/launch-sequence`
static-site template) runs on merge requests and on `main`:

1. `site:test` runs `npm audit --audit-level=high` and `npm run test:all`.
2. `site:build` runs `npm run build`, then
   [the publish guard](scripts/PUBLISH-GUARD.md) (`scripts/verify-ghpages-clean.sh`)
   the structured-data gate (`npm run schema:check`) and `npm run release:check` on `build/site`.
3. `site:publish` (on `main`) fast-forwards GitLab `gh-pages` with that artifact,
   never forcing. git-mirror-sync carries `gh-pages` to GitHub, where Pages serves
   ravonics.com.

The site build supports Node 24 and Node 26. Node 24 is the production baseline
because it is the current LTS and the Azure Functions target supports it. Node
26 is exercised as a compatibility lane by the GitHub Actions workflow
(`.github/workflows/site-quality.yml`) while it remains Current and until Azure
Functions adds it to the supported runtime list.

## License

Proprietary — Ravonics LLC. All rights reserved.
