# Launch Sequence consumer assessment

Reviewer: pipeline_assurance explorer. Scope: read-only consumer and artifact-flow assessment; no pipeline/deployment changes authorized or made by this task.

- Include: `DroidOpsInc/launch-sequence`, `v0.2.5`, `/pipelines/static-site.yml`.
- Annotated tag object: `93ddb4fc6f469d0346173216ca0d3df5a365680e`.
- Peeled commit (local and remote agree): `7b817a720e9d89217ab74c08e8223909f51d8e26`.
- Consumer variables: `GITHUB_REPO`, `SITE_DIR: "."`.
- Pinned consumer linter passed: 150 hidden job templates loaded, no consumer issues. Temporary PyYAML dependency was needed; two unrelated `!reference` parse warnings came from `jobs/orbital-publish.yml`.

The pinned composition is `preflight -> deploy -> mirror`. `lint` evaluates `PREFLIGHT_COMMANDS`, which this consumer does not set. `pages` optionally runs `BUILD_COMMANDS`, then copies `SITE_DIR` to `public/`, and defaults to branch `demo`. `mirror` defaults to `gh-pages` and skips without `GITHUB_TOKEN`.

Earliest unresolved delivery plane: artifact construction/selection. The repository's canonical Node/Astro build emits `build/site/record/`; simply copying the repository root would place committed viewer sources at `/dist/record/`. The Pages consumer does not currently invoke the canonical build or select `build/site`. The inspected local `demo` branch lacks the new build/viewer sources. External GitLab variables and branch synchronization were not established by this assessment.

Before a future publish, reconcile branch ownership and configure a consumer-owned Node build with the exact built `build/site` artifact flowing into Pages. Validate the consumer linter and relevant pipeline, then request protected production/publication authorization. Do not treat local browser results as pipeline or deployment proof. The current request authorizes the scoped implementation and local validation; it is not an explicit ship/deploy request.

Build hygiene: `scripts/build-site.mjs` regenerates sitemap/RSS and PDF evidence/brief metadata. Existing user changes are backed up in `/tmp/record-upgrade-preexisting.patch` and must remain preserved after validation.
