# Site map enhancement note

Updated 2026-09-09 for stakeholders, marketers, program and capture leads, contracting officers, security reviewers,
and maintainers who need to move from a reader job to a public destination and then carry a bounded evidence trail
forward.

## Page intent

The Nav route now acts as a working destination index for the public record. It preserves the retained graph, section
map, adjacency matrix, and route cards while putting a searchable source-to-destination handoff list near the opening.
The explorer is generated at build time from `dist/record/graph.json` and `dist/record/manifest.json`; it does not
invent traffic, popularity, performance, or audience counts. Every row names its source section, destination section,
and direct public route. The complete list remains in the HTML for no-JavaScript readers.

## New page units

- **Destination explorer** (`#record-nav-explorer`): native search and section filtering over the body-copy graph,
  with a reset action, live result status, empty state, direct source and destination links, and a static full-list
  fallback.
- **Task-to-destination infographic** (`#record-nav-task-destinations`): maps contracting, program/capture, security,
  and marketing work to Federal, Documents, Verify, and Marketing before converging on Nav for the route handoff.
- **Inspection guidance**: three short prompts ask the reader to state the question, open the destination, and bound
  the claim before carrying it into a review note.
- **Nav field note**: `RecordScene` with `page="nav"`, eager loading, descriptive alternative text, and an explicit
  caption that identifies the generated photo as an editorial scene whose metadata can be updated later.
- **Icon vocabulary**: every opening action, destination card, explorer control, source/destination row, infographic
  caption, guidance card, and source-limit disclosure uses the shared inline `RecordIcon` set.

## Source basis and boundaries

- `dist/record/graph.json` supplies nodes, generated timestamp, body-copy edges, and chrome edges at build time.
- `dist/record/manifest.json` supplies the successful capture count shown beside the graph timestamp.
- Existing graph map paths, matrix values, route links, IDs, and the retained network tool remain in place.
- Body-copy edges describe declared source-to-target links in the frozen build. They do not describe sessions, referrers,
  search impressions, recommendation ranking, or visitor behavior.
- Missing graph artifacts produce an honest zero-row explorer while preserving the static explanatory content; the normal
  Record build already generates the artifacts before this page is rendered.

## Interaction and accessibility IDs

- `record-nav-explorer`, `record-nav-explorer-title`
- `data-destination-explorer`, `data-explorer-controls`, `data-explorer-search`, `data-explorer-section`,
  `data-explorer-reset`, `data-explorer-status`, `data-explorer-row`, `data-explorer-empty`
- `record-nav-task-destinations`, `record-nav-task-title`, `record-nav-task-visual-title`,
  `record-nav-task-visual-description`
- `record-nav-task-arrow`, `record-nav-section-connection-map`, and all existing graph/matrix/route IDs

## Validation intent

Run `npx astro check` and the repository formatter. Verify that the body-copy edge count and node/capture totals match
the current graph and manifest, then exercise the explorer at desktop and narrow widths with keyboard focus, an empty
search, a section filter, reset, and JavaScript disabled. Confirm that source and destination links retain their direct
public routes and that the retained graph and matrix remain present.

## Review risks

- The explorer expects the normal build pipeline to provide `dist/record/graph.json` and `dist/record/manifest.json`.
  A component preview without those artifacts intentionally shows no dynamic rows rather than making up counts.
- The `nav.webp` and `nav-small.webp` RecordScene assets must exist before media validation; the shared scene component
  supplies responsive dimensions and the generated-scene disclosure.
- A graph edge is a declared link in one frozen source build. Re-open the linked public page before making an acquisition,
  security, marketing, or operational decision.
