# Capability evidence and publishing cadence

Refs Ravonics/Ravonics-Website#13.

Ravonics LLC was founded in 2026 and has no corporate past performance yet. Until it does,
capability evidence comes from three sources, kept apart in
`src/data/past-performance.json` and validated by `src/lib/past-performance.ts`:

| Entity | Holder | What it may claim |
|---|---|---|
| `corporate` | Ravonics LLC | Prime awards, subcontracts, SBIR/STTR held by Ravonics itself, each with at least one evidence link. |
| `founder-career` | Sean Hackney | The founder's personal career. Never presented as company past performance. |
| `partner` | The partner company | A partner's capability maturity, attributed to that partner. |

The build reads the record, rejects any invalid entry (wrong holder for the entity, an
unregistered NAICS code, an internal product name, a corporate entry with no evidence),
and generates `/line-card.html` and its Service JSON-LD from it. `npm test` runs the same
checks. Every field and the attribution rule are in `docs/past-performance.md`.

## Adding evidence

Follow the steps in `docs/past-performance.md`. In short:

1. Add an entry to `src/data/past-performance.json`. Use `"public": false` until the owner
   clears it for the website.
2. For a corporate award, add the contract or award number source as an evidence link
   (USAspending, SAM.gov, the agency's award notice) and give a dollar value only when it
   is public (`"shareable": true`).
3. Run `npm test` and open a Draft MR. The line card updates on merge.

## Publishing cadence (proposal, pending Sean's confirmation)

Proposed rate: **two capability posts a month**, one technical and one buyer-facing.
Sean authors or approves each post; the site carries no ghost-written expertise.

Topic queue, in priority order:

1. Post-quantum readiness: what NIST FIPS 203, 204 and 205 mean for an agency's
   cryptographic inventory.
2. NIST SP 800-171 alignment for a small business: what we have in place and what a CMMC
   assessment will check.
3. AI/ML in federal programs: evaluation and governance before deployment.
4. Secure delivery pipelines: signed builds and SBOMs, with a partner reference.
5. Doing business with a HUBZone small business: set-asides and price evaluation
   preference, explained for contracting officers.

## Review checklist for each post

- Every claim matches `.build-spec.md` (UEI, CAGE, NAICS, "SBA HUBZone Certified" with no end
  date, "SAM.gov registered (Active)" with no expiration date).
- No corporate past performance is claimed; founder and partner history is attributed.
- No internal product or code names (see `FORBIDDEN_PUBLIC_NAMES` in `src/lib/public-guardrails.ts`).
- No certification beyond SBA HUBZone is claimed as held; CMMC, FedRAMP and others are roadmap.
- Sources are linked; the post names its author.
- The post links to the relevant capability page and to `/line-card.html`.
