# Journeys — audience task paths

## Route job

For a buyer, partner, researcher, job seeker, or validator arriving at `/record/journeys/`, answer “where should I begin, and what evidence should I carry to the next step?” with a task chooser, a route comparison graphic, and a complete directory of the graph-defined paths. Each numbered link opens the matching persona, journey, and one-based step in the retained Journeys tool.

This page is distinct from Nav. Nav explains the all-site topology and reachability. Journeys explains how a particular audience can move through selected pages toward a stated endpoint or an honestly described trail end.

## Page signature

- **Format:** compact audience chooser → route comparison diagram → full persona/path directory → stage key and next actions.
- **First-view sequence:** task question → snapshot counts → persona cards → direct deep links.
- **Distinct evidence modes:** generated journey records, graph-defined hop zones and labels, source-page links, rationale lines, and an accessible text equivalent for the route diagram.
- **Primary next actions:** open an exact step in the retained Journeys view; `/record/verify/`; `/record/files/`; `/record/nav/`; `/booking.html`.
- **No-JavaScript behavior:** all five persona cards, nine path records, route links, rationales, hop labels, terminal notes, and source links render as HTML. The interactive Map and Story controls remain available when JavaScript runs.

## Data contract and method

The component reads `dist/record/journeys.json` and `dist/record/graph.json` at Astro build time and emits a static page. The current snapshot contains **5 personas, 9 journeys, and 32 steps**. The graph contains **73 nodes**, with a `generatedAt` timestamp shown on the page. The source data contract requires each persona to have an ID, label, goal, and non-empty journey list; each journey to have a unique ID, title, at least two steps, one rationale line per step, a boolean `terminal`, and a non-empty `terminalNote`.

The page maps each step file to a real source path (`index.html` to `/`, every other file to its root-absolute `.html` path). Deep links follow the retained viewer parser exactly:

```text
/record/journeys/#/journeys/<persona>/<journey>/<step>
```

The parser treats `<step>` as one-based and falls back to the first step for an invalid value. IDs are URI encoded in emitted links. The page does not add client fetches or duplicate the retained stepper.

Hop status is derived from `graph.json` zones: `content` becomes “Body link”; `chrome` becomes “Site navigation or footer link”; an absent pair becomes “No verified link.” Where available, the visible hop quote comes from `edgeLabels` in the same graph snapshot. Body links take precedence when a pair appears in both zones. This is a wiring classification, not a behavioral measurement.

## Editorial and visual method

The route comparison diagram uses real journey steps and a visible text equivalent. Page-role labels are a reading aid: Orient (Home), Context (company/relationship pages), Read (insight/research pages), Compare (capability/solution pages), Act (the RFP / RFI intake), and Return (a repeated Home step). They describe the role of a page in this snapshot and do not imply a measured funnel, endorsement, authorization, capability ranking, procurement status, trust, or completion.

The audience cards keep goals and path titles compact so a visitor can reach the retained map/story tool quickly. The directory below carries the substantial detail: source-page URLs, one-based deep links, rationale per step, hop status, graph anchor text where available, and terminal notes. The route uses white/light-gray panels, muted red accents, system UI type, and a scoped stylesheet. The route comparison scrolls inside its own narrow chart wrapper at small widths; the page itself remains free of horizontal overflow.

The figure exposes `data-media-id="record-journeys-route-comparison"` and `data-media-role="route-comparison-diagram"`. Its visible “Diagram text equivalent” lists all nine route sequences and terminal state, so meaning does not depend on color, arrows, or layout.

## Evidence and limits

| Evidence                         | Use                                                                                 | Limit                                                                                        |
| -------------------------------- | ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `dist/record/journeys.json`      | Persona goals, journey titles, real step files, rationale, terminal flags and notes | Defines intended paths; does not show that a person followed one                             |
| `dist/record/graph.json`         | Node count/date, content and chrome zones, and edge labels                          | Describes captured site wiring at generation time; it is not traffic or conversion analytics |
| Linked source pages              | Direct reading path for each step                                                   | Source pages and external records can change after this build                                |
| Retained Journeys Map/Story tool | Preview and inspect the selected route in the existing record viewer                | Requires browser JavaScript for map highlighting and screenshot story behavior               |

The snapshot currently has six terminal paths that reach `booking.html` and four paths that end elsewhere or describe a mismatch. “Reaches intake” reports the source `terminal` flag and note; it is not a statement that an intake was submitted or accepted. The job-seeker team-to-intake route is retained because it is part of the generated path data and is explicitly marked as a mismatch in its terminal note.

## Sources and review

| Source                       | Use                                                                                                 | Reviewed                       |
| ---------------------------- | --------------------------------------------------------------------------------------------------- | ------------------------------ |
| `dist/record/journeys.json`  | Current persona/path records                                                                        | 2026-09-09 snapshot inspection |
| `dist/record/graph.json`     | Current graph nodes, zones, labels, and generation timestamp                                        | 2026-09-09 snapshot inspection |
| `dist/record/index.html`     | Parser contract for `#/journeys/<persona>/<journey>/<step>`, retained selectors, Map/Story behavior | 2026-09-09 source inspection   |
| `scripts/check-journeys.mjs` | Build-time schema and graph-resolution rules                                                        | 2026-09-09 source inspection   |

## Known unknowns and validation

- The JSON snapshot is generated build input. If the graph or journeys data changes, rerun `npm run journeys:check` and rebuild so the static directory reflects the new records.
- The page makes no claims about visitor counts, completion rate, engagement, sentiment, demand, procurement, or company performance.
- A graph-defined path can use site chrome only, can return to an earlier page, or can end without an intake; the directory preserves those distinctions.
- Validation owner: Journeys page implementation desk; integration review should check one h1, all five persona cards, nine path records, 32 source/deep-link pairs, graph status labels, the figure media ID, text equivalent, 390px wrapping, and retained Map/Story behavior after route integration.
