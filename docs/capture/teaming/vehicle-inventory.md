# Partner contract vehicle inventory

Internal capture document for Ravonics/Ravonics-Website#2. It is not published on ravonics.com: the site build copies an explicit allowlist into `build/site`, and the gh-pages publish guard rejects any Markdown file.

- **Query date:** 2026-12-06
- **Sources:** public data only. USASpending.gov API v2 (no key), the SAM.gov public search index (no account), and the GSA CALC v3 API (no key).
- **Constraints met:** no sign-ups, no accounts, no spend, no contact with partners or agencies.

## Summary

| Partner | Federal registration | Vehicles found (IDIQ, GSA MAS, BPA, GWAC) |
| --- | --- | --- |
| Droid Ops Inc. | No SAM.gov entity found by name | **None found** |
| Viper Dynamics | No SAM.gov entity found by name | **None found** |
| Dream Limited | Never registered for federal work | **Not applicable** |

None of the three partners holds a vehicle that public data can see. So the partner-vehicle teaming route in #2 is empty today.

## Queries and results

Every USASpending search used `time_period: [{start_date: "2007-10-01", end_date: "2026-12-31"}]`.

IDV award type codes searched: `IDV_A, IDV_B, IDV_B_A, IDV_B_B, IDV_B_C, IDV_C, IDV_D, IDV_E`. These cover GWACs, IDCs/IDIQs, FSS/GSA MAS, BOAs and BPAs. Contract codes searched: `A, B, C, D`.

### Droid Ops Inc.

| Lookup | Request | Results |
| --- | --- | --- |
| USASpending recipient autocomplete | `POST /api/v2/autocomplete/recipient/` `{"search_text":"Droid Ops"}`, also `"DroidOps"` | 0 |
| USASpending recipient list | `POST /api/v2/recipient/` `{"keyword":"Droid Ops","award_type":"all"}`, also `"DroidOps"` | 0 |
| USASpending IDV awards | `POST /api/v2/search/spending_by_award/` `{"filters":{"recipient_search_text":["Droid Ops"],"award_type_codes":[IDV codes]}}`, also `"DroidOps"` | 0 |
| USASpending contract awards | same, `award_type_codes: ["A","B","C","D"]` | 0 |
| USASpending subawards | same, `"subawards": true` | 0 |
| SAM.gov public search | `GET https://sam.gov/api/prod/sgs/v1/search/?index=ei&is_active=true&q=Droid%20Ops` | 5 fuzzy hits, none matching this entity; `q=DroidOps`: 0 |
| GSA CALC v3 (MAS labor rates) | `GET https://api.gsa.gov/acquisition/calc/v3/api/ceilingrates/?keyword=Droid%20Ops`, also `DroidOps` | 0 |

**Vehicles: none found.**

### Viper Dynamics

| Lookup | Request | Results |
| --- | --- | --- |
| USASpending recipient autocomplete | `{"search_text":"Viper Dynamics"}` | 0 |
| USASpending recipient list | `{"keyword":"Viper Dynamics","award_type":"all"}` | 0 |
| USASpending IDV awards | `recipient_search_text: ["Viper Dynamics"]`, IDV codes | 0 |
| USASpending contract awards | same, contract codes | 0 |
| USASpending subawards | same, `"subawards": true` | 0 |
| SAM.gov public search | `q=Viper%20Dynamics`, `index=ei`, `is_active=true` | 4 fuzzy hits, none matching this entity |
| GSA CALC v3 | `keyword=Viper%20Dynamics` | 0 |

**Vehicles: none found.**

### Dream Limited

Not applicable. Dream Limited is never registered for federal work, so it cannot hold or extend a federal vehicle. USASpending autocomplete for "Dream Limited" returned 10 names, all unrelated companies that happen to share the words.

## Method notes and caveats

- **Control query.** The same IDV search for a known contractor ("Booz Allen") returned awards (for example W91ZLK11A0006). So the API and filters work, and the zeros above are real zeros.
- **Ravonics itself.** USASpending searches for "Ravonics" and for its public UEI returned 0 awards. This is consistent with #2: Ravonics has no vehicle of its own.
- **SAM.gov.** The SAM.gov Entity Management API v3 needs an API key tied to an account, and accounts are out of scope. This inventory used the public `sgs/v1/search` index behind the sam.gov search page instead. The fuzzy hits it returned were unrelated exclusion records. They are not reproduced here because some name private individuals.
- **Name matching.** Every lookup is by legal name. If a partner is registered under a different legal name or a DBA, these searches would miss it. To close that gap, re-run the same queries with the partner's UEI (`recipient_search_text` accepts a UEI).
- **NAICS/PSC fit.** With no vehicles, there are no vehicle NAICS/PSC codes to match. For reference, Ravonics' own registered NAICS codes that fit AI/ML and systems engineering are 541512, 541330, 541715, 541511 and 541519. Relevant PSCs include DA01 (IT and telecom: business application/application development) and R425 (engineering and technical support).

## Re-running

Each query above is one `curl` with no key. For example:

```sh
curl -s -X POST https://api.usaspending.gov/api/v2/search/spending_by_award/ \
  -H 'Content-Type: application/json' \
  -d '{"filters":{"recipient_search_text":["Viper Dynamics"],"award_type_codes":["IDV_A","IDV_B","IDV_B_A","IDV_B_B","IDV_B_C","IDV_C","IDV_D","IDV_E"],"time_period":[{"start_date":"2007-10-01","end_date":"2026-12-31"}]},"fields":["Award ID","Recipient Name","Awarding Agency"],"limit":10,"page":1}'
```
