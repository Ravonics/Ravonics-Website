# Files page evidence note

- Route: `/record/files/`
- Component: `src/components/record/pages/Files.astro`
- Reader job: select the right public document and understand its scope.
- Page signature: document selector → file metadata → use guidance.

## Evidence used

- `Ravonics-Capability-Statement.pdf` and `Ravonics-Relevant-Experience.pdf` are the two public root PDFs copied into the canonical site artifact by `scripts/build-site.mjs`. The component reads their byte sizes with build-time `fs.stat`; it does not infer a rebuild date from the file metadata.
- The two primary document descriptions are transcribed from those PDFs and the public `company/doing-business.html` and `company/about.html` routes.
- Report titles, reader decisions, theses, canonical HTML routes, and declared generated PDF paths are sourced from `src/data/editorial-corpus.json`. The canonical build renders the declared report PDFs after Astro builds the HTML editions.
- The report shelf names the HTML edition as the screen reading path and does not claim PDF accessibility or tagged-PDF conformance.

## Editorial boundaries

- Ravonics LLC was established in 2026 and the Relevant Experience document explicitly states that the company has no corporate past performance of its own.
- Founder career history is attributed to Sean Hackney individually. Partner ecosystem descriptions provide context; neither category is presented as Ravonics contract history or customer outcomes.
- No roadmap file receives a link without a declared artifact. No expiry date, award, certification status, sentiment, or operational outcome is invented on this page.
- Next links use routes present in the Astro source/build contract: `/record/verify/`, `/reports.html`, and `/briefs/access.html`.

## Review prompts

- Confirm both primary PDFs are present in `build/site` after the canonical build and that displayed byte sizes match the shipped files.
- Confirm every report HTML and generated PDF link resolves in the promoted artifact; the report PDF links depend on the canonical PDF-rendering stage.
- Check the selection diagram’s numbered list as the complete text equivalent at 390px viewport width and with JavaScript disabled.
