# Facts — identity and orientation

## Route job

For a federal buyer, researcher, or prospective partner arriving at `/record/`, answer “who is Ravonics, what can I verify first, and where should I go next?” by joining the public identity record to the site’s capability vocabulary and a four-step check path. The reader should be able to verify an identifier, inspect federal records, compare a capability area, or choose an engagement route without treating the page as a certification or performance claim.

This page is not responsible for leadership biographies, live federal-record retrieval, document inventory, marketing signals, site metrics, or the complete navigation graph; those jobs belong to the Leadership, Federal, Files, Marketing, Metrics, and Nav routes.

## Page signature

- **Format:** compact orientation/reference page with an identity table, a capability map, and a static identity → evidence → capability fit → procurement pathway diagram.
- **First-view sequence:** attributed identity thesis → evidence-status legend → identifiers/contact table → first verification action.
- **Distinct evidence modes:** public-page identity table, linked verification records, capability taxonomy, and a prose-equivalent pathway diagram.
- **Primary next actions:** `/record/verify/`, `/record/federal/`, `/record/files/`, and `/record/journeys/`.
- **No-JavaScript behavior:** all content is server-rendered semantic HTML; links and the table remain useful with scripts disabled.

## Published evidence boundary

The page uses claims stated on the public Ravonics About, Doing Business, Certifications, Partnerships, and Contact pages. They are presented as public declarations with direct source links. It includes the public legal name, UEI, CAGE code, headquarters, public email, NAICS vocabulary, the site’s SAM.gov registered (Active) wording, the site’s SBA HUBZone Certified wording, and the About page’s founded-2026/new-company framing.

The page intentionally does not publish the company tax identifier, any date or expiry field not shown on the public source, award totals, customer outcomes, corporate past performance, sentiment, or an independent certification finding. “HUBZone” is attributed to the company’s public wording; the SBA map is linked for geographic context while status checking belongs to the Verify route. “SAM.gov registered (Active)” is attributed to the public page and linked to the live SAM search. External records are not represented as fetched or cached data by this static fragment.

## Diagram methodology and accessible equivalent

The four diagram nodes are reader actions rather than organizational stages: **Identify** the public entity; **Check** the named sources; **Match** a mission question to the public capability map; **Engage** through a bounded procurement, research, source-file, or contact path. Arrows communicate sequence only. They do not imply authorization, contract award, certification, customer success, or capability ranking. The visible “Diagram text equivalent” states this interpretation next to the figure so the essential meaning does not depend on visual layout or color.

## Sources and review

| Source                           | Use                                                                                    | Exact link                                 | Reviewed                 |
| -------------------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------ | ------------------------ |
| Ravonics LLC, About              | founded-2026 framing, new-company/past-performance boundary, public capability context | `/company/about.html`                      | 2026-09-09               |
| Ravonics LLC, How to Do Business | legal name, UEI, CAGE, acquisition vocabulary, public status language                  | `/company/doing-business.html`             | 2026-09-09               |
| Ravonics LLC, Certifications     | held-versus-roadmap language and clearance boundary                                    | `/company/certifications.html`             | 2026-09-09               |
| Ravonics LLC, Partnerships       | public relationship and research context                                               | `/company/partnerships.html`               | 2026-09-09               |
| Ravonics LLC, Contact            | headquarters, public email, full NAICS list, identifier cross-check                    | `/contact.html`                            | 2026-09-09               |
| SAM.gov public search            | reader-side independent check for UEI `YCBDVKN1A9G7`                                   | `https://sam.gov/search/?q=YCBDVKN1A9G7`   | linked, not fetched here |
| SBA HUBZone map                  | reader-side current eligibility/status check                                           | `https://maps.certify.sba.gov/hubzone/map` | linked, not fetched here |

The date is the source review date for the repository’s public pages, not a claim that an external record was refreshed that day. On a source change, a reader report, or a status question, re-open the linked public record and update this note and the route evidence record.

## Known unknowns and validation

- Current SAM.gov and SBA status details require an external live check; this static page cannot establish their present state.
- Federal award or assistance records, corporate past performance, and external audience activity are not inferred from site copy or capability labels.
- The capability map is a navigational grouping of existing public pages. It is not a score, maturity model, readiness assessment, or proof of delivery.
- Validation owner: Facts page implementation desk; independent integration review should check every source link, every `/record/*/` next action, no private identifier leakage, and the rendered 390px/desktop layout after route integration.
