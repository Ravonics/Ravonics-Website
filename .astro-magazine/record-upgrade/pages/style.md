# Style — usable visual reference

- **Route/component:** `/record/style/` · `src/components/record/pages/Style.astro`
- **Reader job:** Give a buyer, researcher, or future page author a concise visual reference for the conventions visible in Ravonics public pages and the retained Record Room shell.
- **Distinct job:** This page explains palette roles, type hierarchy, recurring public-site components, and where those conventions should be kept separate from Record Room reading UI. It does not claim to be a formal brand manual or replace the retained interactive Style pane below the static article.
- **Page signature:** source distinction → role-based swatches → type specimen/table → component anatomy diagram → practical reuse guidance → evidence and limits.
- **No-JavaScript behavior:** All swatches, type values, diagram labels, tables, links, and reading guidance are server-rendered. The page makes no runtime network request.

## Evidence used

The public site uses the color scheme loaded by `css/colors/scheme-01.css`:

| Role        | Value     | Use observed in source               |
| ----------- | --------- | ------------------------------------ |
| Primary     | `#93242A` | Primary action and accent fills      |
| Secondary   | `#D98F4E` | Companion color in the active scheme |
| Heading     | `#181D24` | Heading ink from `css/style.css`     |
| Body        | `#5D6371` | Body-copy color from `css/style.css` |
| Dark field  | `#101010` | Dark section/background token        |
| Light field | `#F8F9FA` | Light background token               |

The Record Room document declares its own shell values in the retained `dist/record/index.html`: ink
`#17212B`, muted text `#66717D`, rule `#CBD1D8`, paper `#FFFFFF`, canvas `#EEF1F4`, and accent `#9D3026`.
Its body font is `system-ui, sans-serif`. The page keeps these values separate from the source site theme so a
Record route remains a readable evidence surface while the public site remains recognizable.

`css/style.css` declares the public type stack as `"Manrope", Helvetica, Arial, sans-serif`, body size 16px and
weight 500, and heading values H1 64px, H2 56px, H3 28px, H4 20px, H5 18px, and H6 16px. The corresponding
leading values are 1.15, 1.3, 1.5, and 1.6 for H4–H6; body leading is 1.9. It also declares the button geometry
used in the component samples: 15px bold type, `6px 25px` padding, a 30px radius, primary `#93242A`, and the
outline `.btn-line` treatment.

The recurring sequence in the anatomy figure is an interpretation of structures visible in the captured source
pages: `.subtitle` label, heading, explanatory copy or evidence block, and `.btn-main`/`.btn-line` action. The
arrows describe observed composition order only. They do not represent traffic, conversion, capability, approval,
or a design mandate.

## Source register and boundaries

- **Ravonics home and public routes:** the shared stylesheet links and repeated public-page structures were checked against `index.html`, `company/about.html`, and `capabilities/ai.html` on 2026-09-09.
- **Palette and components:** `css/style.css` and `css/colors/scheme-01.css`, checked on 2026-09-09.
- **Record shell:** `dist/record/index.html`, including its inline shell variables and retained Style pane, checked on 2026-09-09.
- **Visual archive:** `/record/screens/` is the reader-facing path to captured pages; it is a complementary inspection route, not a source of audience or brand approval data.

No separate approved brand manual, contrast audit, user preference study, or audience measurement was available in
this scope. Hex values and type dimensions are source declarations; role labels such as “action fill” and “reading
text” describe where those declarations appear. A future brand decision should be reviewed against the current
public source and accessibility checks before becoming a new site-wide rule.

## Review and validation

- The component has exactly one page `h1`, capped at 32px in its scoped styles.
- The palette figure names every swatch with role and hex value; the type table is the equivalent for source dimensions.
- The component anatomy figure includes a numbered list and a prose caption so its meaning survives without color, CSS, or JavaScript.
- Responsive CSS collapses grids at 900px and 520px and avoids fixed-width content or horizontal overflow at the 390px Record viewport.
- Focused validation: `npx prettier --check src/components/record/pages/Style.astro` and `npm run check` after the other Record page components are present.

Recheck this note and the component when `css/style.css`, `css/colors/scheme-01.css`, or the retained Record shell
changes. The old interactive Style pane should remain below the static article unless its separate owner changes
that contract.
