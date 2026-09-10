# Nav — site structure and reachability

- **Route/component:** `/record/nav/` · `src/components/record/pages/Nav.astro`
- **Reader job:** Let a researcher, evaluator, or prospective collaborator understand how the public site’s own links connect route families and choose a useful next page.
- **Distinct job:** This page is the link topology desk. It explains directed body-copy and repeated shell connections, then offers route choices. Marketing owns public discovery signals; Metrics owns page inventory measurements; Journeys owns task sequences; Screens owns visual capture inspection.
- **Checked:** 2026-09-09
- **Page signature:** snapshot thesis → zone legend → section connection map → complete adjacency matrix → public route choices → source and coverage disclosure.
- **No-JavaScript behavior:** The map, text equivalent, matrix, native links, and disclosure are server-rendered. The retained topology explorer remains below the editorial fragment in the legacy shell.

## Evidence and calculations

The page uses the frozen `dist/record/graph.json` generated at `2026-09-08T22:20:30.126Z`.

| Measure            | Value | Meaning                                                                                                             |
| ------------------ | ----: | ------------------------------------------------------------------------------------------------------------------- |
| Node records       |    73 | Manifest pages plus linked route leaves in the graph                                                                |
| Public route nodes |    71 | 56 non-`src/` manifest pages plus 15 linked Astro route leaves                                                      |
| Source build nodes |     2 | `src/capability-statement.html` and `src/relevant-experience.html`; retained as build inputs and labeled separately |
| Content edges      |   558 | Unique directed pairs extracted inside `<main id="content">`                                                        |
| Chrome edges       | 2,036 | Unique directed pairs extracted from header and footer links                                                        |
| Manifest captures  |    58 | `dist/record/manifest.json`; all 58 entries have `ok: true` in this snapshot                                        |

The section matrix groups each `zones.content` pair by the source and target node’s first path segment, using the same section grouping as `scripts/build-link-graph.mjs`. It sums to 558. The map labels selected nonzero cross-section totals; the table retains all eight section rows and columns, including self-links and zeroes.

The map’s graphic method is a directed SVG with stable `data-media-id="record-nav-section-connection-map"`, labeled arrow counts, and an adjacent prose equivalent. Arrowheads communicate source → target. They do not represent visitor order, traffic, popularity, recommendation strength, authorization, or a capability ranking. The matrix is the authoritative accessible comparison for every section pair.

## Route choices checked against the public build

The component links to existing public route files: `/capabilities/ai.html`, `/company/doing-business.html`, `/industries/federal.html`, `/insights/blog.html`, `/solutions/jadc2.html`, `/topics/systems.html`, and `/briefs/access.html`. Record-room links are `/record/journeys/`, `/record/screens/`, and `/record/metrics/`.

`topics/*` and `briefs/access.html` are linked Astro route leaves in the graph and are not among the 58 screenshot manifest captures. They are shown as reachable public choices, not as captured visual evidence.

## Coverage limits

- The graph is a dated source-HTML inventory. It excludes external, protocol, asset, directory, and self links according to `scripts/build-link-graph.mjs`.
- Header and footer repetition can make chrome indegree much larger than body-copy indegree. Both are useful structural measures with different jobs.
- The graph does not observe sessions, referrers, click-through, search visibility, conversion, or any other visitor behavior.
- Two `src/` build nodes carry public URL aliases in the graph; they are not counted as additional public routes in the page explanation.
- Briefs and Topics have node records but no outbound body-copy edges in this snapshot. That is a graph observation, not a claim that those public routes are complete, empty, or unreachable through chrome.
- The frozen graph and manifest timestamps differ because they are separate artifacts. A later graph regeneration should update the snapshot value, matrix, and evidence note together.

## Validation

- Read-only calculation check: Node.js inspection of `dist/record/graph.json` and `dist/record/manifest.json` confirmed 73 nodes, 2 `src` nodes, 71 non-`src` nodes, 558 content edges, 2,036 chrome edges, 58 manifest entries, and 58 successful captures.
- Route existence check: public targets were checked in `build/site` for `index.html`, `capabilities/ai.html`, `company/about.html`, `industries/defense.html`, `insights/blog.html`, `solutions/jadc2.html`, `briefs/access.html`, and `topics/systems.html`. Record routes are supplied by the Astro route owner and should be checked after the integrated build.
- Focused static check: run `npm run check` after route integration; run `npm run build:astro` or the canonical `npm run build` before browser review. The page itself has no client script or network request.
- Responsive and accessibility review remains an integration gate: inspect the matrix at 390px with its visible horizontal-scroll affordance, the SVG text equivalent, one `h1`, keyboard focus, native `<details>`, and the retained topology explorer at desktop and mobile widths.
