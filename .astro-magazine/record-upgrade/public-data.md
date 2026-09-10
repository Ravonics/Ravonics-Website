# Record Room public-data snapshot

Status: implemented as a build-time, committed snapshot on 2026-09-09.

The Record Room uses three keyless Federal Register full-text searches to give
readers a bounded view of the federal policy context around terms Ravonics
discusses: `artificial intelligence`, `quantum computing`, and `autonomous
systems`. The snapshot is public-sector context. A document match does not
identify Ravonics, a customer, an award, a partner, or company activity.

## Evidence and retrieved data

The source is the [Federal Register API documentation](https://www.federalregister.gov/developers/documentation/api/v1),
which states that its APIs do not require API keys. The API response returned
HTTP 200 for all three requests at `2026-09-09T12:01:58.947Z`.

| Query                     | Publication period            |         Count | Bounded sample | API request                                                                                                                                                                                                                                                    |
| ------------------------- | ----------------------------- | ------------: | -------------: | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `artificial intelligence` | 2023-01-01 through 2026-09-09 | 914 documents |       5 newest | [open query](https://www.federalregister.gov/api/v1/documents.json?format=json&order=newest&per_page=5&conditions%5Bpublication_date%5D%5Bgte%5D=2023-01-01&conditions%5Bpublication_date%5D%5Blte%5D=2026-09-09&conditions%5Bterm%5D=artificial+intelligence) |
| `quantum computing`       | 2023-01-01 through 2026-09-09 | 109 documents |       5 newest | [open query](https://www.federalregister.gov/api/v1/documents.json?format=json&order=newest&per_page=5&conditions%5Bpublication_date%5D%5Bgte%5D=2023-01-01&conditions%5Bpublication_date%5D%5Blte%5D=2026-09-09&conditions%5Bterm%5D=quantum+computing)       |
| `autonomous systems`      | 2023-01-01 through 2026-09-09 | 365 documents |       5 newest | [open query](https://www.federalregister.gov/api/v1/documents.json?format=json&order=newest&per_page=5&conditions%5Bpublication_date%5D%5Bgte%5D=2023-01-01&conditions%5Bpublication_date%5D%5Blte%5D=2026-09-09&conditions%5Bterm%5D=autonomous+systems)      |

Counts are the API's `count` field and are measured in documents. The records
under each source retain only source-provided document number, title, type,
publication date, HTML URL, GovInfo PDF URL when present, agencies, and a
shortened abstract. No score or sentiment field is derived.

FederalRegister.gov says that its XML rendition is an informational resource
and does not replace the official electronic or print edition; it links to
GovInfo PDFs for official records. That limitation is preserved in each source
record and is why the UI links readers to the original document and PDF.

## Contract and failure behavior

[`src/data/record-public-data.json`](../../src/data/record-public-data.json) is
the committed artifact. [`scripts/ingest-record-public-data.mjs`](../../scripts/ingest-record-public-data.mjs)
owns the schema and build-time refresh.

The snapshot has `schemaVersion: 1`, a generation timestamp, a 30-day freshness
window, the exact date range and query, source URL, retrieval timestamp, HTTP
status, units, and per-source hard limits. Every run allows at most three
requests, at most five retained records per source, and an 8-second timeout per
request. The published page performs no network request.

The source state is explicit:

- `ok` retains a valid count and bounded records.
- `partial` retains the count and valid records while recording dropped records
  or API errors.
- `unavailable` retains an empty record list, the HTTP status when known, and a
  bounded error code/message. It must never render as zero.
- `stale` is assigned by `applyFreshness()` when a committed snapshot is older
  than its 30-day window. An unavailable source remains unavailable even when
  its snapshot is old.

Malformed top-level JSON, missing `count`/`results`, impossible calendar dates,
missing stable URLs, untrusted document hosts, non-2xx responses, and aborted
requests all follow those paths. A non-zero API count with an empty page is
partial evidence rather than a clean zero. Document links are accepted only
from FederalRegister.gov and GovInfo's HTTPS hosts. The parser does not
silently turn malformed data into a successful empty result.

Refresh the artifact intentionally at build time:

```sh
node scripts/ingest-record-public-data.mjs \
  --start-date 2023-01-01 \
  --end-date 2026-09-09 \
  --max-records 5 \
  --timeout-ms 8000
```

Use the current UTC date for a new `--end-date`; review the resulting diff and
source status before committing. Tests use fake responses and do not call the
network:

```sh
node --test tests/record-public-data.test.mjs
```

## Social discovery boundary

The snapshot exposes human-review links for `#ravonics`, `#quantum`,
`#artificialintelligence`, and `#autonomoussystems` on X and Instagram. It
intentionally reports `socialDiscovery.status: "unavailable"` and includes no
volume, sentiment, or post data.

The current [X Search Posts Recent documentation](https://docs.x.com/x-api/posts/search-recent-posts)
requires a Bearer token for `GET /2/tweets/search/recent`; X also limits the
endpoint to the access plan granted to the developer account. The current
[Instagram Graph API hashtag-search documentation](https://developers.facebook.com/documentation/instagram-platform/instagram-graph-api/reference/ig-hashtag-search)
is an authorized Graph API endpoint, so it cannot be used from this static
build without the required Meta app/account authorization. No credentials are
present here. Public hashtag pages are discovery links only, and broad topic
mentions must not be presented as Ravonics activity.

## Legacy USAspending assessment for integration owners

The retained legacy viewer in `dist/record/index.html` has a separate live
USAspending lookup for UEI `YCBDVKN1A9G7`. The [official USAspending API
documentation](https://api.usaspending.gov/) confirms that the API is public;
the legacy code's keyless POST shape is plausible and its six award-type groups
avoid the API's single-group constraint. It still has material runtime risks:

- There is no request timeout or cancellation. A stalled group can leave the
  card in “Checking” indefinitely.
- A 200 response with a missing or malformed `results` array becomes `[]`, so
  malformed data can be mistaken for a clean zero.
- Each group requests page 1 with limit 10. The result is a top sample, not a
  complete award set, while the UI labels the merged sample as a total.
- Partial group failures are surfaced, but retry is only an implicit page
  reload and there is no stale snapshot fallback.
- Amount sorting coerces missing/non-numeric amounts to zero and can reorder
  loans or records with unlisted amounts; duplicate awards across groups are
  not removed.
- Live browser CORS/network behavior remains outside the committed snapshot,
  so an unreachable API correctly means unknown but still makes the card
  unavailable to a user.

These issues are recorded for the shell/integration owner. This workstream
does not edit the legacy monolith or claim that the USAspending result proves
anything about Ravonics beyond the queried public identifier.
