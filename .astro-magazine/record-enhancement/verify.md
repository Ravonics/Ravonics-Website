# Verify page enhancement handoff

## Scope

`src/components/record/pages/Verify.astro` now opens with a supporting `RecordScene` (`page="verify"`), a
source-backed evidence receipt infographic, and a local verification worksheet. Existing verification copy,
source links, IDs, evidence-chain diagram, matrix, correction guidance, and next-route links remain in place.

The worksheet is intentionally blank and local. It has no submit action, network request, browser storage, or
automatic entity/PII fill. Its plain-text receipt is rendered as a visible static template when JavaScript is
disabled and updates live when JavaScript is available.

## New stable IDs and selectors

- `#verify-receipt`, `[data-media-id="verify-evidence-receipt"]`, `#verify-receipt-title`, and
  `#verify-receipt-desc` identify the provenance infographic and its accessible description.
- `#verify-worksheet`, `#verify-worksheet-title`, and `[data-verify-worksheet]` identify the worksheet region.
- `#verify-entity`, `#verify-claim`, `#verify-source-url`, `#verify-check-date`, `#verify-displayed-result`,
  `#verify-discrepancy`, and `#verify-next-action` are the blank local fields.
- `[data-verify-copy]`, `[data-verify-download]`, and `[data-verify-print]` are the optional enhancement
  controls. `[data-verify-status]` reports success and error states through `aria-live="polite"`.
- `[data-verify-receipt-text]` is the selectable plain-text fallback and print content.

## Expected behaviors

- Input events update the seven-line receipt without leaving the page.
- Copy uses the Clipboard API when available and falls back to selecting the visible receipt text. If both are
  unavailable, the status tells the reader to copy the selected text manually.
- Download creates a local `.txt` download named `ravonics-verification-receipt.txt`; download errors leave the
  visible receipt available.
- Print opens the browser print flow. Print CSS keeps the worksheet and receipt while hiding the surrounding
  reading sections.
- With JavaScript disabled, labels, blank controls, the static receipt template, and browser-print instructions
  remain available. Copy and download controls are inert but clearly described as JavaScript enhancements.
- Keyboard focus is visible on fields, buttons, and the selectable receipt. The SVG includes a title, description,
  and adjacent text equivalent.

## Source and claim boundary

The page retains its existing source-backed claims and links. The opening additions make no new external claim.
The current source note names the following primary or first-party references (reviewed 9 September 2026):

- [SAM.gov Entity Information](https://sam.gov/entity-information)
- [SAM.gov Entity Registration](https://sam.gov/entity-registration)
- [SAM.gov Entity Registration Checklist](https://sam.gov/sites/default/files/2024-11/entity-checklist.pdf)
- [SBA contracting officials guidance](https://www.sba.gov/contracting-officials/)
- [SBA Small Business Search](https://search.certifications.sba.gov/)
- [SBA certifications guidance](https://www.sba.gov/certifications/)
- [SBA HUBZone map](https://maps.certify.sba.gov/hubzone/map)

The page continues to distinguish a company declaration, an agency record, map geography, a returned award row,
and a current verification observation. It does not state legal advice, eligibility, award, performance, or a
current external status without a reader rechecking the named source.

## Validation

- `npx prettier --check src/components/record/pages/Verify.astro` — pass.
- `npx astro check` — 0 errors; one pre-existing hint remains in `src/pages/insights/index.astro` (`count` is
  declared but unused).
- Full build, browser, and screenshot checks are intentionally deferred to the integrating agent.

## Follow-up risk

The supporting scene references `/images/record/verify.webp` and its small `srcset` variant through
`RecordScene.astro`; the image worker must supply those files and confirm the final artwork matches the alt text
and caption before release.
