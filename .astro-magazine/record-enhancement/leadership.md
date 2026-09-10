# Leadership page enhancement note

## Audience and job

The Leadership route is a public collaboration brief for contracting officers, program and mission
stakeholders, marketers, researchers, maintainers, and prospective partners. It helps a reader move from the
published leadership and ecosystem record to a reviewable first exchange: name the interface, identify the
question, and carry proposed hand-offs into the next conversation.

The page preserves the existing founder copy, named organizations, IDs, ecosystem SVG, source links, and
evidence boundaries. New language is framed as a proposed review question. It does not assert a contract,
legal role, assignment, IP ownership, data authority, security responsibility, delivery obligation, or
acceptance authority.

## Additive changes in `Leadership.astro`

- Imported `RecordScene` and placed the `leadership` scene in the opening two-viewport sequence. The shared
  component now takes the reviewed alt text from `src/data/record-media.json`; the generated scene remains an
  illustrative collaborative workspace, not evidence about a person, company, or partner.
- Imported the shared `RecordIcon` vocabulary and added icons to the page labels, opening action, metadata,
  boundary markers, selector, interface summaries, responsibility cards, table rows, source links, and limits.
- Added an opening task cue that puts the practical action beside the scene: make the next partner conversation
  easy to review, then jump to the selector.
- Added `#record-leadership-selector`, a native `<select>` that focuses one named interface at a time. A small
  local script only hides non-selected static panels and updates an `aria-live` status; it uses no storage,
  network, tracking, or submission.
- Added a static fallback: all four `<details>` panels render open in server HTML and remain available when
  scripts are disabled. Each panel contains five proposed hand-off questions for IP, data, security, delivery,
  and acceptance.
- Kept the existing matrix, map, founder record, conversation brief, next action, and evidence note in place.

## Responsibility hand-off model

The five prompts are intentionally question-shaped:

1. **Intellectual property:** Which party would propose the boundary between background assets, new work, and
   reusable outputs for this opportunity?
2. **Data:** Who should identify data origin, access conditions, handling, retention, and reuse limits before the
   first exchange?
3. **Security:** Who would bring the proposed security boundary, control assumptions, and escalation path for
   review?
4. **Delivery:** Who would bring delivery evidence, dependencies, and a change path that a reviewer can inspect
   at each gate?
5. **Acceptance:** Who should define the acceptance evidence and record the decision when the next review is
   complete?

The partner-specific questions are prompts for a scoped review:

- Dream Limited: make proposal, buyer, and operating assumptions explicit.
- Droid Ops Inc: identify delivery artifacts, dependencies, and control assumptions for inspection.
- Viper Dynamics: bound data sources, operational constraints, and operator measures for a demonstration.
- INSTAR Lab Inc: test the research objective, maturity boundary, and transition decision.

## New selectors and IDs

- `#record-leadership-selector`
- `#record-leadership-selector-title`
- `#record-leadership-partner`
- `[data-leadership-selector]`
- `[data-leadership-partner]`
- `[data-leadership-selector-status]`
- `[data-leadership-interface-list]`
- `[data-leadership-interface]` with values `dream`, `droid`, `viper`, and `instar`

The existing IDs `record-leadership`, `record-leadership-founder`, `record-leadership-boundary`,
`record-leadership-ecosystem`, `record-leadership-matrix`, `record-leadership-questions`,
`record-leadership-next`, and `record-leadership-sources` remain unchanged.

## Media and accessibility

The opening scene resolves to `/images/record/leadership.webp` and `/images/record/leadership-small.webp` through
the shared component. Its reviewed alt text describes the visible empty meeting room, while the adjacent opening
note carries the page's meaning. The caption labels the image as an illustrative editorial scene.

The selector uses a native label and `<select>`. Each fallback panel uses native `<details>` and `<summary>`
controls, has a visible focus treatment, and retains the full question set without JavaScript. The hand-off
questions are visible prose rather than information hidden in the control. Narrow layouts collapse the interface
grid and hand-off cards without removing content.

## Source basis and limits

No new changing external claims were added. Existing named people, partner organizations, role language, company
age, and federal bridge description continue to point to the page-local public sources:

- `/company/team.html` for founder naming and published role context;
- `/company/partnerships.html` for the four named ecosystem organizations and bridge framing;
- `/company/about.html` for company age and founder attribution context.

The selector is a planning aid, not a live relationship register. Recheck current public pages and opportunity-
specific terms before using the prompts in a contracting, security, data, IP, or acceptance decision.

## Validation intent

Run the repository's canonical Astro check and formatter at integration time. Review `/record/leadership/` at
desktop and mobile widths, confirm the scene loads with its responsive source set, keyboard-focus the select and
all details summaries, switch between “All named interfaces” and each partner, and verify that the all-panel
static path remains useful with JavaScript disabled. Confirm that the existing ecosystem SVG, table, source links,
and section anchors still render.

## Review risks

- The generated scene must be present at `/images/record/leadership.webp` and `/images/record/leadership-small.webp`
  before media validation.
- Partner-specific prompts are editorial questions only; they must not be copied into a proposal as settled
  responsibility or ownership language.
- The selector changes visibility only in the local browser and does not persist a reader's choice or send data.
