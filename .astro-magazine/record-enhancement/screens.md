# Screens — dated capture comparison

- **Route/component:** `/record/screens/` · `src/components/record/pages/Screens.astro`
- **Reader job:** Help a buyer, researcher, marketer, or contract officer inspect two archived public-page captures together, then move from visual evidence to the current route or the retained full-page viewer with the date boundary intact.
- **Distinct job:** This page owns capture coverage, archive orientation, and a compact static pair comparison. The retained viewer below still owns search, thumbnail sizing, split-pane preview, keyboard navigation, fullscreen inspection, and lightbox behavior.
- **Checked:** 2026-09-09
- **Page signature:** archive scope → quick compare action → editorial scene → two manifest-backed selectors and previews → coverage chart/table → representative captures → retained viewer → method disclosure → comparison checklist.
- **Rendering:** Static, no-props Astro fragment. The component reads `dist/record/manifest.json` and `dist/record/meta.json` at build time, measures existing representative thumbnails with the installed image metadata tooling, and uses a scoped inline script only to swap the two native preview cards.

## Comparison evidence and snapshot method

- `dist/record/manifest.json` is the sole source for the comparison options, page numbers, file labels, titles, image paths, route paths, status, capture timestamp, and source dimensions. The page does not synthesize page names or image metrics.
- The checked artifact contains 58 manifest entries, all marked `ok: true`, with 58 successful captures. The displayed snapshot line derives those values from the manifest rather than hard-coding them.
- Manifest entries carry the capture timestamp `2026-09-08T19:06:37Z`; the page renders the exact formatted UTC date/time in the snapshot, each selected card, and the review guidance. The separate metadata generation date remains in the method disclosure.
- Each card keeps three destinations visibly distinct: **Open full image** points to the archived manifest image, **Open current route** uses the route path supplied by the manifest, and **Inspect in retained viewer** preserves `/record/#page-NN` deep links. Current-route links are explicitly described as potentially changed since capture.
- The default pair is derived from existing `index.html` and `capabilities/ai.html` entries when present; the selectors expose every entry that has both a manifest image and thumbnail path. The reset button returns to that manifest-derived pair.

## Interpretation boundary

- A selected image is historical visual evidence from its captured timestamp. The public route link is a separate, current destination and carries no claim that its present content matches the capture.
- A successful capture means only that the manifest marked the entry `ok`; it does not establish accuracy, accessibility, availability, visitor behavior, or performance.
- Full image previews and retained viewer links keep the existing archive/gallery/legacy hash behavior intact. The comparison script is scoped to `[data-record-screens-compare]`, uses native `<select>` and `<button>` controls, and leaves a usable initial pair when JavaScript is disabled.

## Visual and interaction method

- The compact quick-action strip places the compare task before the longer coverage narrative. The `RecordScene` illustration appears immediately after it with the canonical `screens` media alt text supplied by `RecordScene.astro`; `RecordIcon.astro` marks the action, control, route, archive, and checklist labels.
- Each preview exposes the captured page number, source filename, manifest title, exact capture timestamp, source image dimensions, capture status, direct archived image link, current-route link when supplied, and retained viewer hash.
- The review checklist turns the visual pair into a repeatable inspection: first view, route distinction, full-page reading, and evidence recording. It adds practical depth without inventing a site metric or claim.
- No storage, network request, global stylesheet, viewer hash, or legacy preview handler is changed by this page enhancement. The direct image and route links are ordinary anchors for keyboard and no-script use.

## Validation and next review

- Focused checks: `npm exec --offline -- prettier --check src/components/record/pages/Screens.astro .astro-magazine/record-enhancement/screens.md`; then `npm run check` and the canonical build after the shared route/page wave resolves.
- Manual review target: direct `/record/screens/` at desktop, 390px, and JavaScript-disabled states; verify the two labels and initial pair, selector swaps, reset focus, exact capture date/counts, direct image links, current-route separation, `/record/#page-02`, the existing `#grid` anchor, no horizontal page overflow, and one meaningful page `h1`.
- If the capture artifact is regenerated, review the manifest-derived default pair and the date/count snapshot again. Do not revise those values by hand.
