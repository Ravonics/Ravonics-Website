# Outside primes with active DoD vehicles in Ravonics NAICS

Internal capture document for Ravonics/Ravonics-Website#2. Not for publication.
Public data only (USASpending API v2). Queried 2026-12-06. **No contact has been made with any company, agency or person named here.**

## What this list is for

[fit-list.md](fit-list.md) route 2: Ravonics teams as a subcontractor with an outside prime that already holds a vehicle. Large primes carry small-business subcontracting plans (FAR 52.219-9) with a HUBZone goal, and Ravonics (UEI YCBDVKN1A9G7) is HUBZone certified. Choosing a prime and contacting it is a CEO act.

## Method

1. **Rank by spend.** `POST /api/v2/search/spending_by_category/recipient/`, limit 100, with these filters:
   - award_type_codes `["C"]` (delivery and task orders)
   - naics_codes `["541512","541330","541715","541511","541519"]` (Ravonics NAICS)
   - awarding toptier agency Department of Defense
   - time_period 2024-10-01 to 2026-12-06

   The result is one row per UEI (legal entity). Rows are summed by company name, so several UEIs of one company count together (the UEI column gives the number).
2. **Exclude** FFRDCs and university labs (JHU APL, MITRE, Georgia Tech, Penn State, Caltech). Keep the top 10 companies.
3. **Find active vehicles.** For each UEI of a company: `POST /api/v2/search/spending_by_award/` with the same filters, the 100 largest orders, keeping orders whose end date is on or after 2026-12-06. The parent IDV is the last two segments of each order's `generated_internal_id`. Active-order amounts are summed per parent IDV.
4. **Pick one vehicle per company** with this rule: the parent IDV with the most active-order dollars that (a) can still take orders (ordering end on or after 2026-12-06, read from `/api/v2/awards/CONT_IDV_<id>/` `period_of_performance.end_date`), and (b) whose largest active order has a services or R&D PSC (letter code) or an IT code (7xxx), not a hardware PSC.
   - Spot check: for N0017819D7264, FA807518D0006, W519TC25D0039, HQ085125DE001 and 47QTCK18D0003, that date matches `Last Date to Order` from spending_by_award.

## Ranked list

Spend is DoD-awarded task-order obligations in Ravonics NAICS, 2024-10-01 to 2026-12-06. Ceiling is the IDV's base-and-all-options value; for multiple-award vehicles (IAC MAC, SeaPort-NxG) that is the shared programme ceiling, not this holder's share. The order amount is the order's lifetime obligation.

| # | Company | UEIs | DoD spend | Vehicle | IDV | Agency | Ordering period | Ceiling | Example active order (NAICS/PSC, obligated, end) | Fit for Ravonics |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Leidos, Inc. | 4 | $4.3B | DoD Information Analysis Center Multiple Award Contract (IAC MAC) | [FA807518D0009](https://www.usaspending.gov/award/CONT_IDV_FA807518D0009_9700) | Department of the Air Force | 2018-09-27 to 2028-03-31 | $48B | [FA807524F0016](https://www.usaspending.gov/award/CONT_AWD_FA807524F0016_9700_FA807518D0009_9700): 541715/AC32, $145M, ends 2029-06-02 | Good: multiple-award R&D vehicle; AI/ML and analytics work fits. |
| 2 | Lockheed Martin Corporation | 7 | $4.2B | MDA obsolescence mitigation IDIQ | [HQ085325D0001](https://www.usaspending.gov/award/CONT_IDV_HQ085325D0001_9700) | Missile Defense Agency | 2025-02-01 to 2035-01-31 | $7.3B | [HQ085325FE002](https://www.usaspending.gov/award/CONT_AWD_HQ085325FE002_9700_HQ085325D0001_9700): 541715/J012, $444M, ends 2031-03-25 | Low to medium: hardware sustainment programme; narrow sub room. |
| 3 | CACI (CACI, Inc. - Federal; CACI Technologies, LLC) | 2 | $4.0B | DoD IAC MAC | [FA807518D0006](https://www.usaspending.gov/award/CONT_IDV_FA807518D0006_9700) | Department of the Air Force | 2018-09-25 to 2028-03-31 | $48B | [FA807522F0030](https://www.usaspending.gov/award/CONT_AWD_FA807522F0030_9700_FA807518D0006_9700): 541715/AC32, $496M, ends 2027-05-04 | Good: digital engineering R&D order matches Ravonics work. |
| 4 | Booz Allen Hamilton Inc | 1 | $3.9B | Navy SeaPort-NxG | [N0017819D7264](https://www.usaspending.gov/award/CONT_IDV_N0017819D7264_9700) | Department of the Navy | 2019-01-02 to 2029-01-01 | $10B | [N0016423F3004](https://www.usaspending.gov/award/CONT_AWD_N0016423F3004_9700_N0017819D7264_9700): 541330/R425, $280M, ends 2027-05-08 | Good: unmanned-systems PEO support matches autonomy work. |
| 5 | Raytheon Company | 2 | $3.2B | AMRAAM system support IDIQ | [FA867520D0002](https://www.usaspending.gov/award/CONT_IDV_FA867520D0002_9700) | Department of the Air Force | 2020-10-01 to 2029-09-30 | $500M | [FA855626FB007](https://www.usaspending.gov/award/CONT_AWD_FA855626FB007_9700_FA867520D0002_9700): 541715/L014, $47M, ends 2029-01-29 | Low: weapon-system software on a single-award base contract. |
| 6 | Northrop Grumman Systems Corporation | 5 | $2.8B | MDA GMD Weapon System software development IDIQ | [HQ085622D0001](https://www.usaspending.gov/award/CONT_IDV_HQ085622D0001_9700) | Missile Defense Agency | 2022-07-29 to 2027-07-29 | $8.1B | [HQ085625FE001](https://www.usaspending.gov/award/CONT_AWD_HQ085625FE001_9700_HQ085622D0001_9700): 541715/N012, $569M, ends 2030-06-30 | Medium: large software programme; ordering ends 2027-07-29. |
| 7 | Science Applications International Corporation (SAIC) | 1 | $2.6B | Navy SeaPort-NxG | [N0017819D8470](https://www.usaspending.gov/award/CONT_IDV_N0017819D8470_9700) | Department of the Navy | 2019-01-02 to 2029-01-01 | $10B | [N0016420F3008](https://www.usaspending.gov/award/CONT_AWD_N0016420F3008_9700_N0017819D8470_9700): 541330/R425, $130M, ends 2027-09-30 | Good: ISR engineering support; SeaPort-NxG is broad. |
| 8 | Palantir USG Inc | 1 | $2.1B | Army enterprise agreement (single award, commercial software) | [W519TC25D0039](https://www.usaspending.gov/award/CONT_IDV_W519TC25D0039_9700) | Department of the Army | 2025-07-31 to 2035-07-31 | $10B | [W9128Z26FA001](https://www.usaspending.gov/award/CONT_AWD_W9128Z26FA001_9700_W519TC25D0039_9700): 541511/7F20, $743M, ends 2029-05-31 | Low: commercial software licences; little sub room. |
| 9 | The Boeing Company | 4 | $1.7B | MDA GMD system integration, test and readiness IDIQ | [HQ085622D0002](https://www.usaspending.gov/award/CONT_IDV_HQ085622D0002_9700) | Missile Defense Agency | 2022-08-30 to 2027-08-31 | $5.0B | [HQ085622F0005](https://www.usaspending.gov/award/CONT_AWD_HQ085622F0005_9700_HQ085622D0002_9700): 541715/AC13, $384M, ends 2027-08-31 | Medium: systems engineering; ordering ends 2027-08-31. |
| 10 | General Dynamics (GDIT; GD Mission Systems) | 2 | $1.6B | DISA Communications Technical Support Services (CTSS) | [HC102815D0007](https://www.usaspending.gov/award/CONT_IDV_HC102815D0007_9700) | Defense Information Systems Agency | 2015-09-04 to 2027-09-08 | $911M | [0001](https://www.usaspending.gov/award/CONT_AWD_0001_9700_HC102815D0007_9700): 541330/D316, $215M, ends 2027-01-05 | Medium: comms engineering; ordering ends 2027-09-08. GDIT also holds Alliant 2 GWAC 47QTCK18D0003 (to 2028-06-30). |

The rank measures size of DoD spend in Ravonics NAICS, not fit. Read the fit column separately: on present data, Booz Allen, CACI, Leidos and SAIC (all on multiple-award services or R&D vehicles) are the best starting points.

### Vehicles skipped by the rule

- Lockheed Martin Corporation: skipped HQ085926DE002 ($1.3B active orders, top order is hardware PSC 5840).
- Raytheon Company: skipped HQ085926DE008 ($1.6B active orders, top order is hardware PSC 5840); HQ072716D0006 ($1.5B active orders, ordering ended 2026-03-31).
- Leidos, CACI, Booz Allen and SAIC each hold more than one of IAC MAC, SeaPort-NxG and Alliant 2; only the largest by active orders is shown.

### Just outside the top 10

KBR Wyle Services ($1.5B), HII Mission Technologies ($1.3B), Serco ($1.1B) and Amentum ($1.0B).

## Caveats

- **Scope is DoD only**, because DoD buys most of the R&D and engineering services that Ravonics sells. An all-agency ranking differs (for example GDIT, Accenture and Deloitte rank higher).
- **Data lag:** DoD contract data on USASpending runs about 90 days behind, so recent orders are missing.
- **Partial order counts:** active orders are drawn from each UEI's 100 largest orders in the window. Counts and sums are a floor, not a total.
- **Company grouping** is by name. Subsidiaries under other names (for example Leidos' Dynetics) are not merged.
- **Single-award vehicles** (Palantir, Raytheon, Lockheed, Northrop, Boeing) only reach Ravonics as a subcontract under that prime. Multiple-award vehicles also let Ravonics team with a different holder.

No contact has been made with any company, agency or person named in this document.
