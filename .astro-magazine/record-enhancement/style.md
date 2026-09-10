# Style page enhancement note

Updated 2026-09-09 for marketers, contracting officers, program and capture leads, partners, and maintainers who
need to choose a brand treatment, prove the field and wording, and hand off usable files without opening a separate
design tool.

## Page intent

Style remains the source-backed visual field guide for Ravonics. The opening now gives a reader three compact choices:
check text contrast, review a logo treatment, or download an existing asset. The original palette, type, component,
voice, press-kit, and source sections remain in place, with the new workbench and handoff aids pointing into them.

## Additive changes in `Style.astro`

- Added a compact quick-action strip before the long introduction, with inline `RecordIcon` cues and in-page anchors.
- Added an eager `RecordScene` for `page="style"` in the first two viewports. `RecordScene` owns the reviewed
  canonical alt text from `src/data/record-media.json`; the caption describes the editorial role and does not add a
  corporate claim.
- Added the fixed-palette contrast workbench. Native selects restrict choices to the 12 existing public and Record
  colors. The static HTML contains the default `#17212B` on `#FFFFFF` preview and ratio; JavaScript only updates the
  preview, output, and planning note after a selection changes. No state is stored and no network request is made.
- Added the logo treatment checklist for field, clearspace, size, and co-branding review. Its native checkboxes are a
  local unsaved aid and do not represent approval.
- Added a five-step brand handoff infographic: source → treatment → proof → package → check. The card text is the
  accessible text equivalent of the visual sequence.
- Converted the existing press asset list into direct download cards for the existing SVG, WebP, PNG, and AVIF paths.
- Added shared inline icons to the major section labels and every new action, field, checklist item, handoff step, and
  download card. Existing lockup paths, copy, section IDs, logos, type values, and page voice are preserved.

## New selectors and IDs

- `#record-style-quickstart`, `.record-style__quickstart-actions`
- `#record-style-workbench`, `[data-contrast-workbench]`, `#record-style-contrast-foreground`,
  `#record-style-contrast-background`, `[data-contrast-preview]`, `#record-style-contrast-output`,
  `#record-style-contrast-status`, `#record-style-workbench-note`
- `#record-style-logo-checklist`, `.record-style__checklist`
- `#record-style-handoff-map`, `#record-style-handoff-title`, `#record-style-handoff-caption`,
  `.record-style__handoff-steps`
- `#record-style-asset-cards`, `.record-style__asset-cards`, `.record-style__asset-icon`

## Contrast calculation

Both the Astro frontmatter default and the browser enhancement use the same WCAG relative-luminance calculation:
normalize each six-digit sRGB channel to 0–1; linearize at `0.04045` (`channel / 12.92` below the threshold,
`((channel + 0.055) / 1.055) ^ 2.4` otherwise); calculate `0.2126R + 0.7152G + 0.0722B`; then calculate
`(Lmax + 0.05) / (Lmin + 0.05)`. The UI labels this as text contrast planning only. It does not make a page-wide,
logo, icon, focus, photography, print, or accessibility-conformance claim.

## Source basis

- Existing swatch values and roles: `css/style.css`, `css/colors/scheme-01.css`, and the Record shell values already
  documented in this page.
- Existing public assets: `/images/logo/logo.svg`, `/images/logo/logo-white.svg`, `/images/logo-icon.webp`,
  `/images/favicon-16.png`, `/images/favicon-32.png`, and `/images/og-image.avif`.
- Reviewed photo metadata and alt text: `src/data/record-media.json`, consumed by `src/components/record/RecordScene.astro`.
- Contrast context and limits: [W3C WCAG 2.2 Understanding SC 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html).
- Existing lockup dimensions and usage boundaries remain the source of the checklist language; the additions do not
  invent a trademark rule, government endorsement, performance result, or certification.

## Validation intent

At integration time, run the repository's canonical Astro check and formatter. Review `/record/style/` at desktop and
390px widths, confirm the Style scene appears in the opening sequence, exercise both native selects with keyboard
focus, verify the output and preview update without a reload, test the static default with JavaScript disabled, and
activate each direct download card. Check that all existing lockup, section, source, and press-kit links still resolve.

## Review risks

- The `RecordScene` asset and canonical alt text depend on the existing `style` entry in `record-media.json` and the
  generated `/images/record/style*.webp` files.
- The `download` attribute is a browser hint; deployments or cross-origin asset policies may open a file instead of
  saving it. The href remains a direct, usable asset URL.
- The workbench uses fixed hex colors and does not inspect images, gradients, font rendering, focus indicators, logo
  treatment, or non-text contrast. The planning note intentionally avoids treating a ratio as a full audit.
- Checklist state is intentionally ephemeral. If a durable approval record is needed, it belongs in the team's
  change-control workflow rather than this no-storage page tool.
