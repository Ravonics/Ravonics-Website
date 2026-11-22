# Color-contrast options for #14

axe `color-contrast` (serious) fails on `/company/about.html` and the eight `/reports/*.html`
pages. `tests/site.spec.ts` tolerates it on those nine routes through `KNOWN_CONTRAST_DEBT`.
The fix changes how those pages look, so the design pick belongs to the owner. This folder holds
two contrast-safe options. Neither is linked by any page, and `styles/` is never published
(`scripts/build-site.mjs` refuses it in the build output).

## Root cause

| Where | Element | Colors today | Ratio |
|---|---|---|---|
| about | fact labels (`.op-5.fs-15`: SAM.gov Status, UEI, CAGE Code, ...) | 50% opacity grey, renders #aeb1b8 on #ffffff | 2.14 |
| reports | cover title (`header.brief-cover h2`) | #181d24 on #101010 | 1.12 |
| reports | cover kicker and download link | #93242a on #101010 | 2.28 |
| reports | "Reader decision" line | #5f636b on #101010 | 3.15 |
| reports | page numbers (`.brief-page-number`) | #ffc66d on #ffffff | 1.54 |

The report cover is a `<header>`. The template's global rule `header { background: var(--bg-dark-1) }`
in `css/style.css` paints it #101010, while `MagazineLayout` forces dark text on the content slot
with `!important`. The dark band is an accident of that collision, not a design choice.

## Option A: "Light cover" (`option-a.css`)

The cover goes back to the white page its text was designed for. The kicker and download link keep
the brand maroon. Page numbers use a darker amber. The about labels lose the 50% opacity and use the
template's body grey.

| | Today | Option A |
|---|---|---|
| Report cover | ![](screenshots/report-cover-current.png) | ![](screenshots/report-cover-option-a.png) |
| Page number | ![](screenshots/report-page-number-current.png) | ![](screenshots/report-page-number-option-a.png) |
| About facts | ![](screenshots/about-facts-current.png) | ![](screenshots/about-facts-option-a.png) |

## Option B: "Dark cover" (`option-b.css`)

The dark band stays as a deliberate masthead (rounded, padded), and everything on it turns light:
a light title, light grey text, a pink-maroon kicker and download link. Page numbers keep the
brand amber on a dark chip. The about labels stay a quiet grey at regular weight, at the lightest
grey that still passes.

| | Today | Option B |
|---|---|---|
| Report cover | ![](screenshots/report-cover-current.png) | ![](screenshots/report-cover-option-b.png) |
| Page number | ![](screenshots/report-page-number-current.png) | ![](screenshots/report-page-number-option-b.png) |
| About facts | ![](screenshots/about-facts-current.png) | ![](screenshots/about-facts-option-b.png) |

## Evidence

Each option was injected into the live pages (ravonics.com, with transitions off) and checked with
`@axe-core/playwright` 4.13.0, rule `color-contrast`. Both options showed 0 violations on all nine
routes, against 9 failing nodes on about and about 40 on each report page today (cover text plus 35 page numbers). Each CSS file
states every color pair and its ratio, and every pair is at least 4.5:1 (WCAG 2.2 AA, normal text).

## After the owner picks

Fold the chosen rules into the source stylesheets: the report rules into
`src/styles/editorial-publication.css`, and the about rule into `css/style.css` next to
`.company-facts .op-5.fs-15`. Then delete the nine routes from `KNOWN_CONTRAST_DEBT` in
`tests/site.spec.ts`, so the route contract enforces contrast everywhere, and remove this folder.
