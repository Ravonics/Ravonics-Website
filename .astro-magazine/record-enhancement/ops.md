# Operations page enhancement note

## Reader job

`/record/ops/` is a dated operations follow-up workspace for contracting officers, program stakeholders, marketers, partners, and maintainers. It helps a reader move from a public readiness signal to a repeatable evidence handoff. It does not calculate a readiness score, assign an owner, set a due date, or claim a current certification, authorization, compliance result, or production-health result.

## Implementation

- Route component: `src/components/record/pages/Ops.astro`.
- Preserved route IDs and legacy Ops tool: `ops-title`, `snapshot-title`, `ladder-title`, `status-title`, `actions-title`, `docs-title`, and the retained `#ops-pane` bridge rendered by `RecordDocument.astro`.
- First-use command deck: `#ops-triage` places the native evidence search, status filter, domain filter, reset action, and the `RecordScene` photo before the long historical caveat.
- Triage results: `#ops-triage-results-title`, `[data-ops-triage-item]`, `[data-ops-search]`, `[data-ops-status]`, `[data-ops-domain]`, and `[data-ops-status-message]`.
- Handoff checklist: `#ops-handoff` / `#ops-handoff-title`; native checkboxes are local cues and intentionally have no storage or submission behavior.
- Bespoke infographic: `data-media-id="record-ops-signal-source-owner-check"` and `data-media-role="handoff-infographic"`. Its ordered list is the accessible text equivalent for the four stages: signal, source, owner, next check.
- Route photo: `RecordScene.astro` with `page="ops"`, eager loading in the opening command deck, and the canonical alt text resolved from `src/data/record-media.json`.
- Icons: all new controls, triage rows, checklist steps, section labels, source links, and summary blocks use the existing `RecordIcon` vocabulary.

## Snapshot and action method

The existing register remains the source for the six family totals and seven status labels. The page preserves the historical boundary of **8 September 2026** and repeats the retained totals without deriving a score. The follow-up queue is a reader-facing transcription of the existing open and review prompts:

| Queue field | Meaning                                                                                    |
| ----------- | ------------------------------------------------------------------------------------------ |
| `status`    | The retained register label (`Present`, `Partial`, `Roadmap`, `Missing`, or `Unmeasured`). |
| `domain`    | The evidence family used by the register or the closest existing source boundary.          |
| `source`    | A public source route or the existing PageSpeed Insights path already used by the page.    |
| `owner`     | A role-shaped prompt ending in “confirm”; no actual person is named.                       |
| `date`      | “Date needed: not set”; no deadline is invented.                                           |

Rows include the two partial document prompts, one missing supporting-material prompt, the unmeasured Core Web Vitals prompt, the five roadmap items already named by the register, and two present-status rechecks for SAM.gov and SBA/HUBZone wording. “Present” rows are source statements awaiting a current external check, not newly verified results.

The client script only filters already-rendered `<article>` elements. With JavaScript disabled, the complete queue and the native checklist remain visible. Search, status, and domain filters are additive views over the same static list; no network call, storage, tracking, or global state is introduced.

## Sources and limits

- `/company/doing-business.html`: public identity, UEI/CAGE, SAM.gov wording, codes, and acquisition-facing source path.
- `/company/certifications.html`: founder trust context and held-versus-roadmap wording.
- `/record/files/`: public document shelf and document handoff boundary.
- `https://pagespeed.web.dev/analysis?url=https://ravonics.com/`: existing measurement action; the page stores no returned score.
- `src/data/record-media.json`: route photo alt text and media provenance.

The queue is a planning aid derived from the retained snapshot. It does not fetch SAM.gov, SBA, PageSpeed Insights, or any other live service. External source availability, validity windows, owners, and dates remain unknown until a human repeats the check and records the result.

## Validation and handoff

- `npx prettier --write src/components/record/pages/Ops.astro` applied; run `npx prettier --check src/components/record/pages/Ops.astro` for the focused formatting gate.
- Run `npx astro check` and the repository’s production build from the primary integration thread; this page adds no dependency and uses only existing components/icons.
- Browser review should exercise `/record/ops/` with JavaScript disabled and enabled, search/status/domain combinations, reset, keyboard focus, 390px and desktop widths, the external-link announcement, and the preserved `#ops-pane` tool.

## Risks and unresolved items

- The dated register is historical and deliberately unchanged; current external status must be checked before procurement or compliance use.
- The role prompts are intentionally unassigned. A team work tracker still needs a human owner and date if this queue becomes operational.
- The new section IDs are component-local; adding them to the route registry’s “On this page” list is an integration decision owned by the navigation/data workstream.
