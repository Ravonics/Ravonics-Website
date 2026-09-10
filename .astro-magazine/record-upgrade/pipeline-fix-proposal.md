# Pipeline artifact-selection fix — PROPOSAL ONLY

Status: proposal. Nothing here has been applied. No push, publish, pipeline
trigger, or CI config change was made. The single new file for this task is
this document.

Sources inspected (read-only): `.astro-magazine/record-upgrade/pipeline-assessment.md`,
`handoff.md:29`, `checkpoint.json` (`next_action`), `.gitlab-ci.yml`,
`astro.config.mjs`, `scripts/build-site.mjs`, `scripts/qa-screenshots.mjs`,
`scripts/PUBLISH-GUARD.md`, `scripts/verify-ghpages-clean.sh`,
`git branch -vv` / `rev-list --count` / `log`, `glab ci status/get` (pipeline 55182).

## 1. Known state (recap)

- Launch Sequence consumer pins `DroidOpsInc/launch-sequence` `v0.2.5`
  (commit `7b817a720e9d89217ab74c08e8223909f51d8e26`). Consumer linter passed.
- Current `.gitlab-ci.yml` sets `GITHUB_REPO: "Ravonics/Ravonics-Website"` and
  `SITE_DIR: "."`, with no `BUILD_COMMANDS` / `PREFLIGHT_COMMANDS`. Per the
  assessment, the Pages consumer therefore copies the repo root (committed
  viewer sources at `/dist/record/`) instead of invoking the canonical
  Node/Astro build that emits `build/site/record/`
  (`astro.config.mjs` `outDir: './build/site'`, `scripts/build-site.mjs`).
- Latest `main` pipeline (55182, SHA `c684b3d`, success) ran the `lint` job
  only — confirming no build/pages/deploy signal on the owning branch.
- Local browser success (checkpoint `pass`, 39 focused + 261 broad browser
  tests) is not deploy proof. The `demo` branch lacks the new build/viewer
  sources.
- `gh-pages` publish is scrubbed-overlay to the public GitHub mirror with an
  exclude list (`scripts/PUBLISH-GUARD.md` + `verify-ghpages-clean.sh`) and
  needs explicit approval. The `no-push-keep-local` rule stands.

## 2. Owning-branch reconciliation (local `main` ahead 42 / behind 4)

Observed (`git rev-list --left-right --count HEAD...origin/main` = `42  4`):

- Ahead (local-only, unpushed): 42 commits ending at `d3d2805`, dominated by
  the `/sitemap/`-to-`/record/` viewer batches plus the `/record/` twelve-page
  upgrade working tree (also uncommitted `.astro-magazine/` review artifacts).
- Behind (on `origin/main`, absent locally): 4 commits —
  `7cbe140` (Sean Hackney headshot), `9a07707` (merge of the headshot fix),
  `1c24c1b` (founder messaging), `c684b3d` (INSTAR partner group photo).

Proposed landing sequence (NOT executed — each push step needs CEO approval):

1. `git fetch origin` (read-only, safe without approval).
2. Inspect the 4 behind commits as diffs, especially binary image changes
   (headshot, INSTAR group photo) and founder-messaging copy, for conflicts
   with local `main` versions of the same assets/pages.
3. Rebase local `main` onto `origin/main` (preferred: keeps the 42-commit
   record/sitemap series linear on top of the newer photos/messaging), or
   merge `origin/main` into local `main` if the CEO prefers a merge commit.
   Resolve image/copy conflicts in favor of the newest approved likeness and
   messaging; re-verify `team.html` single-person rule (Sean Hackney only).
4. Re-run the full local gate on the reconciled tree (`npm run test:all`,
   `npm run qa:visual`) because the rebase/merge invalidates prior evidence.
5. Push the reconciled `main` ONLY after explicit CEO push approval, then
   confirm the owning-branch pipeline runs green on the new SHA.

Why rebase-first: pushing 42 commits on a stale base risks overwriting the
newer headshot/messaging/photos on `origin/main`; pulling them under the
local work first makes the pipeline validate exactly what would ship.

## 3. Consumer-owned Node build emitting `build/site` into Pages (PROPOSED patches, not applied)

Goal: the owning-branch pipeline builds the canonical artifact
(`npm run build` → `build/site/`) and Pages publishes exactly that tree —
never the repo root.

### Proposed patch A — `.gitlab-ci.yml` (NOT applied)

```diff
 include:
   - project: 'DroidOpsInc/launch-sequence'
     ref: v0.2.5
     file: '/pipelines/static-site.yml'
 variables:
   GITHUB_REPO: "Ravonics/Ravonics-Website"
-  SITE_DIR: "."
+  SITE_DIR: "build/site"
+  BUILD_COMMANDS: "npm ci && npm run build"
```

Notes and caveats (from the assessment, to confirm against
`DroidOpsInc/launch-sequence` v0.2.5 `/pipelines/static-site.yml` before use):

- `pages` optionally runs `BUILD_COMMANDS`, then copies `SITE_DIR` to
  `public/`. Setting both variables routes the exact built `build/site`
  artifact into Pages. Variable names are consumer-convention guesses from
  the assessment text; verify the exact expected names (`BUILD_COMMANDS`,
  `SITE_DIR`) in the pinned template before applying.
- `BUILD_COMMANDS` must use the repo-pinned toolchain (`npm ci`, Node per
  `engines: >=24 <27`, `npm exec --offline astro build` via
  `scripts/build-site.mjs`) so CI builds the same artifact local QA validated.
- `proxy/` has its own `npm ci --prefix proxy` + `test:proxy` step in
  `test:all`; if the pipeline should also gate on it, that belongs in
  `PREFLIGHT_COMMANDS` (currently unset) — confirm template support first.
- `pages` defaults to branch `demo`; if the owning branch stays `main`,
  either set the template's branch variable explicitly or reconcile `demo`
  afterward. `mirror` defaults to `gh-pages` and skips without
  `GITHUB_TOKEN` — desired (gh-pages stays manual, see section 5).
- Alternative (if the template's `BUILD_COMMANDS` cannot express the
  multi-step build): keep `SITE_DIR: "build/site"` and add a consumer-owned
  `build_site` job that runs `npm ci && npm run build` and exposes
  `build/site/` as the artifact Pages consumes. Prefer the variable form if
  the template supports it; fewer moving parts.

### Proposed patch B — QA gate wiring in CI (NOT applied)

```yaml
# Illustrative only — map onto the launch-sequence template's actual
# preflight/build hook names before use.
variables:
  PREFLIGHT_COMMANDS: >-
    npm ci &&
    npm run check &&
    npm run lint &&
    npm run routes:check &&
    npm run journeys:check &&
    npm run media:check
```

Full `npm run test:all` + `npm run qa:visual` (Playwright browsers) may exceed
what shared runners should do on every push; at minimum the pipeline must run
the canonical build (patch A) so artifact-selection is proven in CI. The
visual QA gate stays mandatory pre-publish locally (section 4).

## 4. QA gate wiring (pre-publish, local)

`scripts/qa-screenshots.mjs` (invoked as `npm run qa:visual`, i.e.
`npm run build && node scripts/qa-screenshots.mjs`):

- Serves the production artifact (`build/site` when present, else repo root)
  on `localhost:8099`; screenshots every live route at desktop 1440x900 and
  mobile 390x844 into `build/visual-audit/`.
- Fails (non-zero) on: image skew > 2% or viewport overflow, any horizontal
  scroll beyond 8 px, 404 images, Firefox console errors on `index.html` /
  `capabilities/ai.html`.
- Mandatory human step: visually review the PNGs in `build/visual-audit/`
  (memory `qa-gate-before-publish` rule) — the script passing is necessary
  but not sufficient.

Pre-publish order per `scripts/PUBLISH-GUARD.md` (all local, no CI change):

1. `npm ci && npm ci --prefix proxy && npm run test:all`
2. `npm run qa:visual` + human review of `build/visual-audit/`
3. `./scripts/verify-ghpages-clean.sh build/site` (must PASS)
4. `npm run release:check` (provenance: source commit + artifact digest)
5. Build the isolated gh-pages worktree ONLY from validated `build/site/`
   (scrubbed overlay + exclude list), re-run the guard on the worktree,
   commit, and push ONLY with explicit approval.

## 5. Protected-publication authorization checklist (CEO approvals)

Each line needs a separate explicit yes. No implied consent; the standing
`no-push-keep-local` rule means silence = stop.

- [ ] A1 — Push reconciled `main` to `origin` (after section 2 rebase/merge +
      green local `test:all` + `qa:visual`). State the exact SHAs approved.
- [ ] A2 — Apply the `.gitlab-ci.yml` patch (section 3, patch A, exact
      variable names confirmed against pinned v0.2.5) and run the
      owning-branch pipeline; require consumer linter + build/pages jobs
      green on the reconciled SHA.
- [ ] A3 — Authorize the `gh-pages` scrubbed-overlay publish to the PUBLIC
      GitHub mirror (`Ravonics/Ravonics-Website`), with guard PASS +
      `release:check` PASS evidence attached, listing the exclude list
      applied. Note: the mirror is public; anything pushed is world-visible.
- [ ] A4 (if applicable) — Any `demo`-branch sync or `mirror`-job enablement
      (`GITHUB_TOKEN`), if the CEO wants template-driven rather than manual
      publication afterward.

## 6. Rollback notes

- `gh-pages` rollback: the branch is a replace-the-tree overlay, so rollback
  is republish — re-run the section 4 sequence from the last known-good
  `build/site` (identify via `.well-known/ravonics-release.json`:
  `sourceCommit` + `artifactSha256`) or `git revert`/`git reset` the
  `gh-pages` branch to its prior commit and push. Record both SHAs
  (bad publish, restored target) before acting.
- Consumer-config rollback: revert `.gitlab-ci.yml` to the current pinned
  form (`SITE_DIR: "."`, no build commands) — a one-commit revert that
  restores lint-only behavior. Keep the reverted SHA on hand.
- Branch-reconciliation rollback: before any rebase/merge, tag or record the
  pre-reconciliation local SHA (`d3d2805`) and `origin/main` SHA (`c684b3d`);
  on failure, `git rebase --abort` or reset to the recorded SHA. Uncommitted
  `.astro-magazine/` working-tree changes are review artifacts, not publish
  input — back them up (`/tmp/record-upgrade-preexisting.patch` pattern)
  before rebasing.
- Build rollback: `scripts/build-site.mjs` promotes staging to `build/site`
  only after checks pass and restores the previous tree on failure; a bad
  local build never needs a remote rollback — just rebuild.

## 7. Open decisions needing the CEO

1. Rebase vs merge for landing the 42 local commits onto the 4 behind
   (recommendation: rebase; confirm).
2. Owning branch for Pages long-term: `main` (set template branch variable)
   vs returning to `demo` flow.
3. Exact `BUILD_COMMANDS`/`SITE_DIR` (and any `PREFLIGHT_COMMANDS`) variable
   names confirmed against pinned launch-sequence v0.2.5 before patch A is
   applied — who does the template read (orchestrator) and when.
4. Whether Playwright visual QA also runs in CI later, or stays local-only
   pre-publish (recommendation: stays local; CI proves build + artifact
   selection).
5. The three separate approvals (A1 push, A2 pipeline/config, A3 gh-pages
   publish) — approve individually, with SHAs and dates.
