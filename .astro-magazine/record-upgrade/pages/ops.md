# Ops page evidence note

## Scope

The Ops page answers: what operational-readiness signals are recorded in the historical register, and what should be reviewed next? It is a dated snapshot and review aid. It does not claim current compliance, a production health result, a contract award, or an independent certification finding.

## Implementation

- Route component: `src/components/record/pages/Ops.astro`.
- Component contract: static Astro component with no props, one primary `h1`, semantic sections/tables, a no-JavaScript evidence ladder, and scoped CSS.
- Infographic: `data-media-id="record-ops-evidence-ladder"`; the SVG has a title/description and the page includes a visible four-step text equivalent.
- Visual treatment: compact white/light-gray surface, muted red accents, system UI typography, and a 32px maximum `h1` so the page remains dense inside the retained Record shell.

## Snapshot source and calculations

The retained historical Operations register is in `dist/record/index.html` between `__OPS_START__` and `__OPS_END__`. It contains 43 rows, each stamped from the 8 September 2026 review (the source stamps are `99e070b`, `d74f7fb`, or `ca0137c`). The row shape is `[family index, requirement, status key, evidence text, route, sub-note, freshness stamp]`.

The page's local snapshot constants are a direct tally of those rows:

| Family           | Present | Partial | Roadmap | Missing | Unverified | Unmeasured |  Info |  Total |
| ---------------- | ------: | ------: | ------: | ------: | ---------: | ---------: | ----: | -----: |
| Company facts    |      11 |       0 |       0 |       0 |          0 |          0 |     0 |     11 |
| Certs & vehicles |       3 |       0 |       5 |       0 |          0 |          0 |     0 |      8 |
| Documents        |       4 |       2 |       0 |       1 |          0 |          0 |     0 |      7 |
| Site systems     |       7 |       0 |       0 |       0 |          0 |          1 |     1 |      9 |
| Compliance       |       5 |       0 |       0 |       0 |          0 |          0 |     0 |      5 |
| Pipeline         |       3 |       0 |       0 |       0 |          0 |          0 |     0 |      3 |
| **Total**        |  **33** |   **2** |   **5** |   **1** |      **0** |      **1** | **1** | **43** |

The page displays four derived callouts: 33 Present signals; 3 Partial-or-Missing signals (`2 + 1`); 5 Roadmap items; and 1 Unmeasured row. The remaining Info row is context and is excluded from the readiness-oriented callouts. No score, weighted maturity model, or overall percentage is derived.

## Public source boundaries

- `company/doing-business.html`: public legal entity, UEI, CAGE, SAM.gov wording, codes, and acquisition-facing material; the source prints “SAM.gov registered (Active)” and “SBA HUBZone Certified” without a validity date in the captured page.
- `company/certifications.html`: public held-versus-roadmap language and founder U.S. Public Trust context; the historical register lists GSA Schedule, CMMC, FedRAMP, ITAR, and AS9100 as roadmap items.
- `contact.html`: address, district, phone, and contact/intake path.
- `src/components/record/pages/Verify.astro` and `src/components/record/pages/Federal.astro`: current source links and boundaries for repeating SAM.gov, SBA Small Business Search, USAspending, and Federal Register checks. The Ops page links to these pages rather than copying a live result.
- `https://pagespeed.web.dev/analysis?url=https://ravonics.com/`: linked next action for measuring Core Web Vitals; no score is hardcoded.

The page intentionally keeps the canonical SAM/HUBZone wording separate from planned certifications. A public statement or source link is not independent proof, and a file or route being present is not evidence of compliance, availability, security, or production health.

## Validation

- Parsed the `OPS_ROWS` literal from `dist/record/index.html` with Node and confirmed 43 rows and the family/status totals above before writing the component.
- Confirmed the component has one `<h1>`, no client script, no props, one stable `data-media-id`, and a visible text equivalent for the graphic.
- `npx prettier --check src/components/record/pages/Ops.astro .astro-magazine/record-upgrade/pages/ops.md` passes.
- `npx astro check` passes with 0 errors and 0 warnings; it reports one pre-existing hint in `src/pages/insights/index.astro`.
- `@astrojs/compiler` parse of `Ops.astro` reports zero diagnostics; a Node tally of the source `OPS_ROWS` literal confirms the 43-row family/status totals.
- The full production build and browser route checks remain with the primary agent because this page desk owns only the component and evidence note.

## Historical limitation for integration

The retained register includes workflow-era wording such as “no local builds” in its pipeline row. That statement is stale context for the current implementation and should be corrected or clearly dated in the monolith by the primary agent; this page deliberately preserves the source snapshot and does not edit `dist/record/index.html`.
