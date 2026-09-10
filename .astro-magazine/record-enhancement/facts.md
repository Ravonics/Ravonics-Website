# Facts page enhancement note

## Audience and job

The Facts route is the Record Room's orientation page for contracting officers, program and mission stakeholders,
market researchers, partners, marketers, and researchers. Its first read should answer: which entity is this, what
can I verify, and what should I do next?

## Additive changes in `Facts.astro`

- Added a compact decision brief with the canonical legal name, UEI, CAGE, headquarters shorthand, public focus,
  and direct routes to verification and Federal context.
- Added a quick identity reference to the existing reader note so UEI `YCBDVKN1A9G7`, CAGE `20DS8`, and the
  reader-path action are visible alongside the page title.
- Added the `RecordScene` editorial image slot for `facts.webp`; the component supplies its AI-generated scene
  caption and responsive source set. The image is illustrative and establishes no corporate fact.
- Added a role selector for contracting, program, market-research, and research readers. The static identity table,
  source links, and reading order remain usable without JavaScript.
- Added offline copy, text export, and print actions. Clipboard permission failures fall back to a local textarea
  copy path and expose a visible status message. No input is stored or sent to a service.
- Added the procurement evidence process infographic: frame → identify → verify → match → file. Each stage states
  its practical output and includes a plain-text equivalent; it carries no score or award inference.
- Added inline SVG icons for the new decision brief, worksheet, action controls, heading cue, and process stages.
  Existing section IDs, routes, source links, canonical copy, and evidence boundaries remain intact.

## Source basis

Canonical identity and status language follows `.build-spec.md` Section A and the existing page source links:

- Legal name: Ravonics LLC
- UEI: YCBDVKN1A9G7
- CAGE: 20DS8
- Headquarters: 313 Walnut St, Ravenswood, WV 26164
- Primary NAICS set surfaced by the existing page: 541512, 541330, 541715
- Existing public framing: founded in 2026; AI, autonomy, secure systems, and research focus; no corporate past
  performance established on this page

The page continues to direct live-status questions to SAM.gov, SBA resources, and the Record Room Verify and Federal
routes. The added wording does not state awards, outcomes, readiness scores, or certifications beyond the existing
source-backed claims.

## New section and interaction IDs

- `brief-title`
- `facts-buyer-worksheet`
- `worksheet-title`
- `procurement-title`
- `facts-procurement-evidence-process`
- `data-facts-copy`, `data-facts-copy-role`, `data-facts-export`, and `data-facts-print`

## Validation intent

Run the repository's canonical Astro check and formatter at integration time. Review the Facts route at desktop and
mobile widths, keyboard-focus the selector and action buttons, exercise clipboard-denied fallback, and verify the
no-JavaScript identity table and process equivalent.
