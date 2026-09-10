# Screens — visual archive

- **Route/component:** `/record/screens/` · `src/components/record/pages/Screens.astro`
- **Reader job:** Let a buyer, researcher, or collaborator understand what the dated visual archive covers, distinguish archived captures from the current website, and reach the full inspection tools quickly.
- **Distinct job:** This page owns capture coverage and archive orientation. Metrics owns page-inventory measurements; Nav owns link topology; the retained viewer below owns search, thumbnail sizing, split-pane preview, keyboard navigation, fullscreen inspection, and lightbox behavior.
- **Checked:** 2026-09-09
- **Page signature:** compact archive thesis → coverage bars and status table → representative captures → retained inspection tools → expandable capture method.
- **Rendering:** Static, no-props Astro fragment. The component reads `dist/record/manifest.json` and `dist/record/meta.json` at build time, measures the selected WebP thumbnails with the installed image metadata tooling, and adds no client script, network request, framework, or global CSS.

## Evidence and snapshot method

- `dist/record/manifest.json` contains 58 manifest entries in the checked artifact. The component derives the displayed total, successful-capture total, section grouping, status totals, capture timestamp, route URLs, source screenshot dimensions, and thumbnail paths from the entries rather than hard-coding counts.
- `dist/record/meta.json` was generated at `2026-09-08T14:18:26.059Z` and reports `pageCount: 58` and `successfulCaptures: 58`. Manifest entries carry the capture timestamp `2026-09-08T19:06:37Z`; the page shows the entry timestamp as the archive date and keeps the separate metadata generation time in the native method disclosure.
- The checked status result is 58 `ok: true` entries, with no redirect or failed entries. The visual coverage rows still include all three status columns and the accessible table so a future regeneration cannot hide a changed status mix.
- The first path segment creates the route sections `Top level`, `capabilities`, `company`, `industries`, `insights`, and `solutions`; `src/` is labeled **Build documents**. The two `src/` entries are included in the archive record as build-document captures and are not presented as additional public routes.
- Representative thumbnails are real local derivatives: `shots/thumbs/19-index.webp` (480×3047), `shots/thumbs/02-capabilities-ai.webp` (480×1173), and `shots/thumbs/12-company-about.webp` (480×1401). Source captures are preserved with their manifest dimensions (1280×8125, 1280×3127, and 1280×3734 respectively). Each example links separately to the current route and to its retained viewer hash (`#page-19`, `#page-02`, or `#page-12`).

## Interpretation boundary

- A capture is historical visual evidence from the recorded timestamp. A public route link opens the current website, which may have changed; it is not a claim that the current page matches the image.
- A successful capture means the manifest marked the capture `ok`. It does not establish content accuracy, accessibility, availability now, visitor behavior, traffic, or performance.
- The section bars communicate coverage and status distribution only. The table is the accessible equivalent and remains authoritative for exact values; no graph or page-metrics totals are repeated here.
- The `src/` captures are build inputs/document views. They are labeled separately so archive coverage is not mistaken for public route coverage.

## Visual and interaction method

- `data-media-id="record-screens-coverage"` marks the coverage figure; each representative figure receives a stable capture-specific media ID.
- The page uses white/light-gray fields, a muted red status accent, system UI typography, a compact 32px maximum `h1`, and scoped component CSS. The coverage table has real column and row headers, a caption, a visible narrow-screen overflow cue, and a text status equivalent to the bars.
- Three measured thumbnails provide orientation without recreating the full gallery. Native links jump to the retained `#grid` and preserve deep links such as `/record/#page-02`; the existing viewer remains responsible for search, slider, split-pane preview, keyboard, fullscreen, and lightbox tools below the fragment.
- `<details>` keeps the source files, date distinction, status rule, build-document boundary, and current-versus-archive link distinction available without pushing the grid away from the opening view.

## Validation and next review

- Focused checks: `npm exec --offline -- prettier --check src/components/record/pages/Screens.astro .astro-magazine/record-upgrade/pages/screens.md`; then `npm run check` and the canonical build after the shared route/page wave resolves.
- Manual review target: direct `/record/screens/` at 390px and desktop widths; verify one `h1`, no horizontal page overflow, visible coverage/table status, measured thumbnail dimensions, current-route links, `/record/#page-02`, and the retained gallery anchor.
- The component itself has no runtime failure state because it is a build-time artifact read. If `manifest.json`, `meta.json`, or a selected thumbnail is unavailable, the Astro build should fail or retain the manifest dimensions; refresh/regenerate the record intentionally before changing this page’s displayed date or counts.
