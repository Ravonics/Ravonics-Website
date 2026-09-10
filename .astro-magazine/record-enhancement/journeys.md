# Journeys page enhancement note

Updated 2026-09-09 for readers who need to move a public record into a reviewable working hand-off.

## Page intent

Journeys remains the graph-backed explanation of the five existing personas and nine existing journeys. The
enhancement adds a compact, curated role layer for four professional tasks: contracting officer, program/capture
lead, security reviewer, and marketing/communications. These routes are task guides with explicit outputs; they do
not change `dist/record/journeys.json`, `dist/record/graph.json`, the existing counts, persona IDs, journey IDs, or
legacy hash controls.

## New page units

- **Working paths** (`#professional-paths`): a native role selector and four static cards. With JavaScript disabled,
  all four cards and their route links remain visible. With JavaScript enabled, the selector filters cards and reports
  the visible count through `aria-live`.
- **Curated professional paths** (`#professional-path-contracting-officer`,
  `#professional-path-program-capture`, `#professional-path-security-reviewer`,
  `#professional-path-marketing-comms`): each path has an icon, audience question, concrete hand-off, four-step
  process map, output labels, and a first internal route. The maps are editorial workflow aids, not measured funnels.
- **Illustrated route signage scene**: `RecordScene` is loaded eagerly with `page="journeys"`, descriptive alt text,
  and a caption explaining the route metaphor. The shared component supplies the expected responsive image paths and
  the AI-generated scene label.
- **Shared icon vocabulary**: `RecordIcon` marks the working paths, role selector, hand-offs, process maps, existing
  persona cards, stage key, and continuation links without adding a third-party asset request.

## Language decisions

The four roles are named because they represent concrete reader jobs in this workspace. “Hand-off,” “output,” and
“first move” describe the artifact a reader can prepare from the public pages; they do not imply an award, assurance,
eligibility, certification, clearance, audience size, conversion, or procurement result. The contracting path asks for
a bounded source note, the program/capture path asks for an attributed packet, the security path asks for a
reproducible receipt, and the communications path asks for a claim-backed brief. All four point to retained internal
routes so the reader can continue into the existing evidence tools.

No new changing external factual claim was added. The page uses task-oriented guidance and existing internal route
destinations only; source-specific questions remain on the Federal, Verify, Files, and Marketing pages.

## Selectors and interaction IDs

- `data-journeys-role-filter`
- `#journeys-role-select`
- `data-journeys-path-card` and `data-role`
- `data-role-status`
- `data-media-role="professional-process-map"`
- `data-media-id="record-scene-journeys"` (emitted by `RecordScene`)

The role filter is progressive enhancement. Cards are present in normal document order and are only hidden after a
selection event. It stores nothing, performs no network request, and has no server-side state.

## Accessibility and responsive behavior

The selector is a native labelled `<select>` with visible focus styling. Each process map has an ordered-list text
equivalent; every output is written in the card copy. The cards collapse to one column on narrow screens, while the
scene uses the shared responsive treatment. Existing persona links, route directory anchors, and legacy hash journey
links remain in place.

## Review risks

- The generated Journeys scene must be present at `/images/record/journeys.webp` and
  `/images/record/journeys-small.webp` before strict media validation.
- The curated paths are static editorial guidance. They should not be reported as observed behavior, measured funnels,
  assurance evidence, or procurement outcomes.
- Internal destination anchors belong to their source pages. If those pages rename section IDs, update the path links
  and this note together while preserving the legacy Journeys hash IDs.
