# Ravonics gh-pages Publish Guard

## What this guard checks

`verify-ghpages-clean.sh` is a pre-push safety gate for the Ravonics.com public site.
CI runs it against `build/site` and against the staged gh-pages tree **before**
`site:publish` pushes to GitLab `gh-pages`. In addition to the content scrub, the guard
verifies the final worktree's release manifest and deterministic artifact digest.

It exits non-zero (FAIL) if any of the following are detected in the target tree:

### Section 1 — Forbidden files and directories

These are internal/tooling files that are git-tracked on the `demo` branch
but must never appear on `gh-pages`:

| Pattern                                 | Reason                                                          |
| --------------------------------------- | --------------------------------------------------------------- |
| `CLAUDE.md`                             | AI agent instructions; internal                                 |
| `.copy-rewrite-protocol.md`             | Internal copywriting protocol                                   |
| `.copy-reframe-kit.md`                  | Internal copywriting kit                                        |
| `.build-spec.md`                        | Contains founder legal name PII + fabricated-identifier list    |
| `.image-plan.md`                        | Image generation strategy; internal                             |
| `.image-progress.md`                    | Image generation state; internal                                |
| `.gitlab-ci.yml`                        | Internal CI config; no value on public branch                   |
| `image-manifest.csv`                    | Internal image ledger                                           |
| `style.txt`                             | Internal style notes                                            |
| `website-strategy-recommendations.html` | Internal strategy doc                                           |
| `.image-runner.log`                     | Internal runtime log                                            |
| `README.md`                             | Internal repo readme                                            |
| `SEO-*.md`                              | Internal SEO working docs                                       |
| `_preview-*.html`                       | Color scheme experiments; not production                        |
| `*.md` (any Markdown)                   | Public site ships no Markdown; any .md is an internal leak      |
| `.claude/` directory                    | AI agent state and settings                                     |
| `.astro/`, `.vite/` directories         | Build caches; internal                                          |
| `build/`, `dist/` directories           | Build output and artifacts; publish only the scrubbed site root |
| `styles/` directory                     | Color scheme experiments                                        |
| `template/` directory                   | Pristine vendor template; never the live site                   |
| `scripts/` directory                    | This tooling directory; internal only                           |

### Section 2 — Forbidden content strings

The script greps across all HTML, JS, CSS, JSON, XML, CSV, and text files for:

| String / Pattern            | Reason                                                      |
| --------------------------- | ----------------------------------------------------------- |
| `Matthew`                   | Founder legal name PII (published name is "Sean Hackney")   |
| SAM expiration date pattern | Policy: do not publish the SAM.gov expiration date publicly |
| `F7K9M2P4N8Q6`              | Fabricated/old UEI — must not reappear                      |
| `8R4T5`                     | Fabricated/old CAGE code — must not reappear                |
| `07-845-9321`               | Fabricated DUNS — retired standard, must not reappear       |

### Section 3 — Belt-and-suspenders Markdown check

Any `.md` file at any depth triggers FAIL. The public site is pure HTML;
Markdown files are always internal documents.

---

## Publishing (CI only; hand publishing is retired)

Hand publishing to gh-pages is retired (FocusApiary/infrastructure#524). Do not
push to `gh-pages` from a workstation, do not use `/tmp/ghpages-publish`, and do
not push to the `github` remote. Every publish is a CI run on `main`.

Flow, defined in `.gitlab-ci.yml`:

1. `site:test` (verify): `npm ci`, dependency audit, `npm run test:all`.
2. `site:build` (verify): `npm run build`, `verify-ghpages-clean.sh build/site`,
   `npm run release:check`. Uploads `build/site/` as the artifact.
3. `site:publish` (publish, `main` push only, `resource_group: ravonics-ghpages`):
   - re-runs the guard on the artifact with `RAVONICS_EXPECTED_SOURCE=$CI_COMMIT_SHA`;
   - shallow-clones GitLab `gh-pages`, replaces the tree with the artifact, runs
     the guard on the staged tree;
   - commits as `chore(gh-pages): publish <sha> from main` and pushes as a normal
     fast-forward (no `--force`). If `gh-pages` moved, the push is rejected and
     the job fails; rerun it, never overwrite.
4. git-mirror-sync (fast-forward only, every 5 minutes) carries GitLab `gh-pages`
   to GitHub `gh-pages`, and GitHub Pages deploys it to ravonics.com.

The release manifest `.well-known/ravonics-release.json` is regenerated by the
build, so `sourceCommit` is the GitLab `main` SHA that was built.

### Credential

`site:publish` uses the masked, protected CI variable `RAVONICS_GHPAGES_TOKEN`: a
project access token (Developer, `write_repository`). Its value lives in Azure
Key Vault `omlab-secrets` as `ravonics-website-ghpages-token` (value never in
Git). It is handed to git through `GIT_ASKPASS`, never in a URL. It expires
2027-10-01; rotate it in AKV and the CI variable before then.

### Rerunning a failed publish

Retry the failed `site:publish` job (runner_system_failure and clone EOF are
retried automatically). If it reports a rejected push because `gh-pages` moved,
retry the job after checking what moved it; the job re-clones the current tip.
Never force-push.

### Live overlay and known noise

- `live-overlay/` carries verbatim Record Room, sitemap and hashed asset files
  that were live before they had Astro sources. `build-site.mjs` copies them into
  the output and fails if one would overwrite generated output.
- `tests/site.spec.ts` lists `KNOWN_CONTRAST_DEBT` (axe `color-contrast` only, on
  nine routes; tracked in Ravonics-Website#14). Nothing else is tolerated.
- `downloads/briefs/*.pdf` are rendered by Chromium during the build. Text and
  page count are stable; glyph rasterisation differs by Chromium version, so the
  bytes can change between toolchain versions without any content change.

---

## Note on scripts/ exclusion

The `scripts/` directory is tooling-only. It is never part of `build/site`, and
the guard fails if it appears in the publish tree.

---

## What a PASS looks like

```
==========================================
  Ravonics gh-pages publish safety guard
  Target: /tmp/ghpages-publish
==========================================

  PASS — tree is clean; no forbidden files, dirs, or content found.

  Safe to publish.
```

## What a FAIL looks like

```
==========================================
  Ravonics gh-pages publish safety guard
  Target: /tmp/ghpages-publish
==========================================

  FAIL — violations found. DO NOT push to gh-pages.

  Violations:
    FORBIDDEN FILE: /tmp/ghpages-publish/CLAUDE.md
    FORBIDDEN CONTENT (founder PII: 'Matthew'): /tmp/ghpages-publish/.build-spec.md
    MARKDOWN FILE (public site ships none): /tmp/ghpages-publish/SEO-BATCH-UPDATE-GUIDE.md

  Remedy: remove or exclude all listed items from the gh-pages
  worktree, then re-run this script until it returns PASS.
```
