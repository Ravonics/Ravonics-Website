# Files page enhancement note

## Audience and job

The Files route is the Record Room's document selection and review handoff for contracting officers, program and
mission stakeholders, partners, marketers, capture teams, researchers, and maintainers. Its opening should help a
reader choose a bounded package, download an available public file, and keep the source-to-review trail intact.

## Additive changes in `Files.astro`

- Added an early role package selector for contracting, program, partner, research, and marketing readers. Each role
  receives a reading order, document checklist, and next check; the recommendation is clearly a routing aid and does
  not imply eligibility, award, readiness, or performance.
- Added local copy, plain-text export, and print/save actions. No package input is submitted, persisted, or sent to a
  service. The role list, package copy, and the original shelf remain meaningful with JavaScript disabled.
- Added compact direct-download rows for the existing company PDFs, preserving the build-time byte availability
  check and withholding links when the file is unavailable.
- Added the `RecordScene` illustration for the Files route with a transparent caption and descriptive alt text. The
  scene is editorial atmosphere; it is not documentary evidence and does not assert actual shelf metadata.
- Added a source → edition → review note lineage infographic with a complete ordered text equivalent. It distinguishes
  public origins, HTML/PDF editions, and the reader's own dated review note without asserting PDF accessibility or
  tagged-document conformance.
- Added the shared generated `RecordIcon` vocabulary to new controls, section labels, document cards, report links,
  boundary notes, and continuation links. Existing IDs, document descriptions, report editions, routes, and source
  boundaries remain intact.
- Replaced the user-facing implementation phrase “Astro editorial build” with plain language describing Ravonics'
  published report editions.

## Source basis and boundaries

- `Ravonics-Capability-Statement.pdf` and `Ravonics-Relevant-Experience.pdf` remain the two primary public company
  files. `fs.stat` continues to determine whether a direct download is rendered and which byte size is displayed.
- Report titles, decisions, theses, canonical HTML paths, and declared PDF paths remain sourced from
  `src/data/editorial-corpus.json` through `editorialBriefs`.
- Existing attribution language remains: Ravonics LLC was established in 2026; founder history and partner context
  are kept separate from Ravonics corporate past performance.
- HTML remains the primary screen-reading path. The page does not claim that any generated PDF is accessible,
  tagged, certified, or a substitute for the source record.

## New section and interaction IDs

- `files-quick-start-title`
- `files-role`, `data-files-package`, `data-files-package-result`, `data-files-package-list`
- `data-files-copy`, `data-files-export`, `data-files-print`, `data-files-package-status`
- `document-lineage`, `document-lineage-title`, `record-files-document-lineage`
- `files-direct-downloads-title`

## Validation intent

- Run `npm run check` and `npm run format:check` at integration time.
- Review `/record/files/` at desktop and 390px widths; check that the scene appears within the first two viewports,
  role selection updates the checklist, unavailable PDFs remain non-links, and all icon controls have text labels.
- Keyboard-focus the select and package actions; exercise clipboard-denied fallback, export, print, and no-JavaScript
  reading. Confirm no network request or storage write is introduced by the package controls.
