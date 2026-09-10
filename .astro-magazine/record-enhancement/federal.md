# Federal record room enhancement

Updated 2026-09-09 for contracting officers, program and mission stakeholders, partners, marketers, and researchers who need to move from a public federal question to a repeatable source check.

## Page intent

The Federal route is a source-orientation and evidence handoff page. It helps a reader decide whether the next public check belongs in SAM.gov, SBA Small Business Search, USAspending.gov, or the Federal Register. It keeps a live lookup, a dated snapshot, and a company declaration visibly separate.

The page does not determine eligibility, responsibility, certification, clearance, contract award, performance, or policy effect. A source result is recorded with its own scope and retrieval conditions.

## New page units

- **Contracting officer start / source chooser** (`#federal-source-chooser`): four native `details` controls map entity, program, award, and policy questions to direct source links or the relevant in-page section. The expanded source links and the visible static route remain usable with JavaScript disabled.
- **Federal illustrated field note**: `RecordScene` is imported with `page="federal"`, an eager first-view load, descriptive alt text, and a caption that explains why a source trail needs a question, retrieval time, and boundary. The generated asset is `/images/record/federal.webp` with the responsive small variant supplied by the shared component.
- **Evidence handoff** (`#federal-handoff`): a bespoke four-stage SVG infographic (question → source → observed → boundary) and a text checklist for a review note. The checklist asks for the official URL, identifier or query, retrieval time, exact returned row/document/error, and the next unresolved check.

## Language decisions

The chooser uses task language (“Who is registered?”, “Which profile fields show?”, “What row returned?”, “What notice applies?”) so the first action is selecting a question rather than inferring a status. “Program” points to the public SBA profile because that is the page’s existing source scope; it does not claim program eligibility. “Award” describes the returned USAspending row and its query conditions; it does not claim complete award history or performance.

The handoff explicitly names contracting officers and program teams because FAR places responsibility determinations and contracting actions within the acquisition process. The page supplies public source orientation only; it does not replace the solicitation, contract file, agency procedures, or the contracting officer’s determination.

## Primary source record

URLs below were checked 2026-09-09. They are source destinations, not copied findings:

| Use                                       | Primary source                                                                                                                                       | Retrieval note                                                                                                             |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Entity registration and exclusions        | [SAM.gov](https://sam.gov/SAM/?PS=FB) and [entity search](https://sam.gov/search/?q=YCBDVKN1A9G7)                                                    | Official system description and direct UEI query route checked 2026-09-09.                                                 |
| Small-business profile and program fields | [SBA Small Business Search](https://search.certifications.sba.gov/)                                                                                  | Existing page destination checked 2026-09-09; the page tells readers to inspect current fields at source.                  |
| Award lookup behavior                     | [USAspending API tutorial](https://api.usaspending.gov/docs/intro-tutorial) and [endpoint documentation](https://api.usaspending.gov/docs/endpoints) | Official API routes checked 2026-09-09; the retained viewer remains live and bounded.                                      |
| Policy documents and exact query          | [Federal Register API documentation](https://www.federalregister.gov/developers/documentation/api/v1)                                                | Existing build-time snapshot and exact query links remain authoritative for the dated reading list.                        |
| Acquisition role context                  | [FAR 1.602-2](https://www.acquisition.gov/far/1.602-2) and [FAR 9.105-1](https://www.acquisition.gov/far/9.105-1)                                    | Current Acquisition.gov pages checked 2026-09-09; language is limited to workflow context and does not offer legal advice. |

## Accessibility and responsive behavior

The chooser uses native `details`/`summary` disclosure controls with visible focus styles and direct anchors. Every new SVG is decorative or labeled with a title and description; the handoff checklist is the equivalent text route. The diagram remains readable at desktop sizes and becomes horizontally scrollable on narrow screens while the checklist stays in normal flow. The source chooser collapses to one column below 700px so all four questions remain available near the opening.

## Review risks

- The generated Federal scene must be present at `/images/record/federal.webp` and `/images/record/federal-small.webp` before media validation; the shared component already defines the expected paths.
- Live source availability can change after build. Existing snapshot freshness, partial, unavailable, and “unknown” language remains in place and was not broadened by this enhancement.
- The handoff is a note structure, not an agency workflow or a result. Recheck current source pages and solicitation-specific requirements whenever a reader makes an operational procurement decision.
