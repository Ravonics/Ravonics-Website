# Verify — a reproducible public-record check

## Route job

For a federal buyer, researcher, or prospective partner, answer “How can I
reproduce a check without treating a declaration as independent proof?” The
page gives a static sequence for checking Ravonics LLC’s UEI, CAGE code, SAM
registration wording, SBA profile and HUBZone status, address, and federal
award records. It keeps the authority and limits of each source visible so an
unavailable or conflicting result remains an open question.

This page is not responsible for the identity overview, live award-request
behavior, document inventory, or site topology; those jobs belong to Facts,
Federal, Files, and Nav respectively.

## Page signature

- **Format:** compact evidence workflow with a four-step static diagram, source matrix, discrepancy workflow, and next-action links.
- **First-view sequence:** reader job → evidence legend → identify/confirm/cross-check/record chain.
- **Distinct evidence modes:** source-boundary diagram, comparison table, discrepancy checklist, and correction callout.
- **Primary next actions:** `/record/federal/` for the live award lookup, `/record/files/` for source documents, `/record/` for identity context, and `/contact.html` for a bounded question.
- **No-JavaScript behavior:** all instructions, links, table rows, caveats, and diagram text are server-rendered semantic HTML.
- **Media contract:** `data-media-id="verify-evidence-chain"` identifies the source-backed evidence-chain diagram in rendered HTML. The ordered list and “Diagram text equivalent” carry the complete meaning without color or layout.

## Published evidence boundary

The component repeats only public canonical identifiers from `.build-spec.md`
Section A: Ravonics LLC, UEI `YCBDVKN1A9G7`, CAGE `20DS8`, public phrase
“SAM.gov registered (Active),” public phrase “SBA HUBZone Certified,” and the
public headquarters at 313 Walnut St, Ravenswood, WV 26164. It does not print
sensitive identifiers, validity end dates, private contact data, a live status
result, an audit stamp, or an invented award, metric, or sentiment finding.

The page now directs firm-level HUBZone verification to SBA Small Business
Search (SBS), formerly the Dynamic Small Business Search, following SBA’s
current contracting-official guidance. The SBA HUBZone map is explicitly
described as an address/geography tool. A map result can provide geographic
context; it does not by itself establish Ravonics’ firm certification. SAM.gov
entity information remains the source for the public entity and registration
check. `/record/federal/` remains the route for the existing live award lookup,
with its own source and partial-result caveats.

## Diagram methodology and accessible equivalent

The four nodes are reader actions rather than organizational stages:

1. **Identify** the entity with its public legal name, UEI, and CAGE code.
2. **Confirm** the name and registration state in SAM.gov using UEI or CAGE.
3. **Cross-check** the SBA public profile and HUBZone field in Small Business Search; use the map for geographic context only.
4. **Record** the source URL, displayed value, source date, and any discrepancy before following an award path.

Arrows communicate sequence only. They do not imply authorization, contract
award, certification, capability ranking, or procurement advice. The rendered
diagram includes an adjacent prose equivalent with the same boundary.

## Source ledger

| Source                                | Use                                                                                                          | Exact link                                                                      | Review / retrieval note                                                                     |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| SAM.gov Entity Information            | Search public entity information by UEI, CAGE, name, and active filter                                       | `https://sam.gov/entity-information`                                            | Official page retrieved 2026-09-09; external result is not copied into this static fragment |
| SAM.gov Entity Registration           | Context for UEI versus a full registration and the Check Entity Status path                                  | `https://sam.gov/entity-registration`                                           | Official page retrieved 2026-09-09                                                          |
| SAM.gov Entity Registration Checklist | Explicit instruction to check status and search by UEI or CAGE                                               | `https://sam.gov/sites/default/files/2024-11/entity-checklist.pdf`              | Official PDF retrieved 2026-09-09                                                           |
| SBA contracting officials             | Current instruction to use Small Business Search (SBS, formerly DSBS) and verify HUBZone certification there | `https://www.sba.gov/contracting-officials/`                                    | Official page retrieved 2026-09-09                                                          |
| SBA Small Business Search             | Current public firm-profile and certification search destination                                             | `https://search.certifications.sba.gov/`                                        | Official search destination linked from SBA guidance; external result is not copied here    |
| SBA certifications                    | HUBZone qualification, application, map, and recertification context                                         | `https://www.sba.gov/certifications/`                                           | Official page retrieved 2026-09-09                                                          |
| SBA HUBZone map                       | Address and mapped-geography context; not firm certification evidence by itself                              | `https://maps.certify.sba.gov/hubzone/map`                                      | Official map retrieved 2026-09-09                                                           |
| Ravonics public pages                 | Declaration layer for identity, address, and status wording                                                  | `/company/doing-business.html`, `/company/certifications.html`, `/contact.html` | Public pages reviewed 2026-09-09; declaration is labeled as such                            |
| Ravonics Federal view                 | Existing live USAspending lookup and its limitations                                                         | `/record/federal/`                                                              | Route link; no award result is asserted by this page                                        |

The official sources were checked in the browser on 9 September 2026. The
source date records retrieval of guidance, not a claim that a SAM or SBA
entity result was refreshed or that a status was independently found that day.

## Discrepancy protocol

If a source differs from the public page or from another source, the reader
should preserve the exact wording and URL, repeat the SAM search with both UEI
and CAGE, confirm the legal name, and classify the source by scope (entity
registration, SBA profile, map geography, address, or award data). Unresolved
questions should be carried forward to the appropriate agency channel or the
public contact route. The page does not provide individualized procurement,
legal, or eligibility advice.

## Known unknowns and validation

- Current SAM.gov and SBA profile details require a fresh external check; this static page cannot establish their present state.
- A map result establishes address geography only. It does not establish that Ravonics is SBA HUBZone certified.
- A Small Business Search profile or a USAspending result does not establish delivery quality, customer satisfaction, or corporate past performance.
- A missing, partial, blocked, or unavailable external result remains unknown; it must not be rendered as zero or as a clean finding.
- The component has no network request, no generated verification timestamp, no sensitive field, and no user input.
- Validation owner: Verify page implementation desk; integration review should check the exact canonical phrases, source URLs, one visible h1, the diagram text equivalent, direct action links, and 390px/desktop wrapping in the retained viewer.
