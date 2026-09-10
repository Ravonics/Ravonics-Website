# Marketing — public reach and content signals

## Route and reader job

- **Route/component:** `/record/marketing/` · `src/components/record/pages/Marketing.astro`
- **Reader job:** Help a buyer, researcher, or prospective collaborator separate the public company content surface from broad technology context and from audience behavior that this build does not measure.
- **Distinct job:** This page explains what public route structure, dated Federal Register term matches, and human-review hashtag links can show. It does not replace the retained site link graph, page inventory, Federal lookup, or live analytics.
- **Primary next actions:** `/record/nav/` for company-owned route relationships and `/record/metrics/` for measured page-inventory definitions.
- **Rendering:** Static, no-props Astro fragment. The committed JSON is imported at build time; the page makes no runtime network request and loads no analytics, social feed, tracking script, or widget.
- **Visual method:** A compact signal-lane intro leads into a horizontal-bar infographic with a semantic table equivalent, then bounded source previews, a company/topic/open-question lane map, social discovery links, and one method/limits panel. The figures expose stable `data-media-id` values: `record-marketing-topic-activity` and `record-marketing-signal-lanes`.

## Evidence and snapshot method

The page reads `src/data/record-public-data.json`, schema version 1, generated at `2026-09-09T12:01:58.947Z`. The artifact is a build-time committed snapshot with `snapshotStatus: verified`, freshness status `fresh`, a 30-day maximum age, and `runtimeNetwork: false`. The three source requests returned HTTP 200 at that retrieval time. Each query retained its API `count` and at most five newest records. Counts and retained records are displayed separately; a missing or unavailable response is rendered as unknown, never as zero.

The visualization reports Federal Register document counts for full-text terms over `2023-01-01` through `2026-09-09`, in documents:

| Term                    | Count | Retained records | Exact query                                                                                                                                                                                                                                                                    |
| ----------------------- | ----: | ---------------: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| artificial intelligence |   914 |         5 newest | [Federal Register API query](https://www.federalregister.gov/api/v1/documents.json?format=json&order=newest&per_page=5&conditions%5Bpublication_date%5D%5Bgte%5D=2023-01-01&conditions%5Bpublication_date%5D%5Blte%5D=2026-09-09&conditions%5Bterm%5D=artificial+intelligence) |
| quantum computing       |   109 |         5 newest | [Federal Register API query](https://www.federalregister.gov/api/v1/documents.json?format=json&order=newest&per_page=5&conditions%5Bpublication_date%5D%5Bgte%5D=2023-01-01&conditions%5Bpublication_date%5D%5Blte%5D=2026-09-09&conditions%5Bterm%5D=quantum+computing)       |
| autonomous systems      |   365 |         5 newest | [Federal Register API query](https://www.federalregister.gov/api/v1/documents.json?format=json&order=newest&per_page=5&conditions%5Bpublication_date%5D%5Bgte%5D=2023-01-01&conditions%5Bpublication_date%5D%5Blte%5D=2026-09-09&conditions%5Bterm%5D=autonomous+systems)      |

The source is the [Federal Register API documentation](https://www.federalregister.gov/developers/documentation/api/v1) and the [Federal Register public dataset](https://www.federalregister.gov/). Each retained preview links to its Federal Register HTML record and to the GovInfo PDF when the API supplied one. The companion [public-data evidence note](../public-data.md) records the ingestion script, parser validation, source allowlist, timeout, failure policy, and refresh command.

## Social discovery status

Social data is unavailable. No authorized X or Instagram API credentials are present, so the page exposes platform discovery links only. X access requirements are documented in [X Search Posts Recent](https://docs.x.com/x-api/posts/search-recent-posts); Instagram access requirements are documented in [Instagram Graph API hashtag search](https://developers.facebook.com/documentation/instagram-platform/instagram-graph-api/reference/ig-hashtag-search). The page includes these human-review links for `#ravonics`, `#quantum`, `#artificialintelligence`, and `#autonomoussystems` on both platforms. It does not scrape posts or infer counts, sentiment, popularity, traffic, leads, or Ravonics activity from a hashtag page.

## Interpretation boundary

- Federal Register term matches describe general technology-policy context. A match does not establish a Ravonics mention, customer, award, partner, endorsement, delivery result, or company performance.
- The public site map can describe published routes and links. It cannot establish visits, referrals, reading time, sharing, inquiries, conversion, or audience size without authorized analytics.
- The visual bars are scaled within this dated snapshot and are not a market ranking or capability score. The visible table is the accessible equivalent and carries the same units, period, source links, and response state.
- A stale top-level snapshot or source response must remain visibly dated; an unavailable source must remain unknown. The component has explicit empty and stale handling for topic counts and record previews.

## Review and limitations

- **Checked:** 2026-09-09 against the committed JSON artifact and the companion public-data note.
- **Unverified:** Current Federal Register results after the snapshot period, legal or procurement conclusions from a document, and any current social-post content require opening the linked official source and reviewing it directly.
- **Visual limitation:** CSS bars and lane map communicate relative scale and reading order only; all essential values and interpretation are available in text and table form. The compact mobile layout stacks the lanes and keeps the source table horizontally scrollable with its headers.
- **Next review:** Refresh the committed snapshot intentionally with the ingestion script, inspect source status and diff, and rerun the public-data tests before changing the displayed date or counts.
