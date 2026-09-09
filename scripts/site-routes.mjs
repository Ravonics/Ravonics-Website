import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
export const SITE_ORIGIN = 'https://ravonics.com';
const ROOT_PAGES = new Set(['index.html', 'contact.html', 'booking.html', 'privacy.html', 'terms.html']);
const LIVE_DIRECTORIES = ['capabilities', 'solutions', 'industries', 'company', 'insights'];
const RECORD_ROUTES = [
  [
    'facts',
    'Ravonics LLC company profile',
    'Ravonics LLC company profile: federal identifiers, seven capability areas, affiliated companies, contracting status, and public contact information.',
    'src/pages/record/index.astro'
  ],
  [
    'leadership',
    'Ravonics leadership and affiliates',
    'Sean Hackney’s public leadership profile, Ravonics affiliated companies, INSTAR Lab research partnership, and attribution of individual experience.',
    'src/pages/record/[slug]/index.astro'
  ],
  [
    'federal',
    'Ravonics federal contracting profile',
    'Ravonics federal identifiers, NAICS and PSC classifications, HUBZone status, contract vehicles, and corporate past-performance status.',
    'src/pages/record/[slug]/index.astro'
  ],
  [
    'verify',
    'Ravonics source and credential register',
    'Ravonics company facts and credential status with source attribution, publication context, and clear limits on independent verification.',
    'src/pages/record/[slug]/index.astro'
  ],
  [
    'files',
    'Ravonics documents and summaries',
    'Substantive summaries of Ravonics capability and relevant-experience documents, with optional downloads and publication inventory.',
    'src/pages/record/[slug]/index.astro'
  ],
  [
    'marketing',
    'Ravonics capabilities and market profile',
    'Ravonics federal market position, public information channels, and current page titles, descriptions, and canonical URLs.',
    'src/pages/record/[slug]/index.astro'
  ],
  [
    'journeys',
    'Ravonics decision briefs',
    'Ravonics company and contracting facts organized for capture managers, contracting officers, growth leaders, and executives.',
    'src/pages/record/[slug]/index.astro'
  ],
  [
    'nav',
    'Ravonics website route inventory',
    'Ravonics website routes, sections, and internal link relationships from the captured site inventory.',
    'src/pages/record/[slug]/index.astro'
  ],
  [
    'metrics',
    'Ravonics website content measurements',
    'Measured page, text, image, heading, and metadata inventory for the captured Ravonics website, with dates and measurement scope.',
    'src/pages/record/[slug]/index.astro'
  ],
  [
    'ops',
    'Ravonics business and readiness status',
    'Ravonics corporate past-performance, financial-disclosure, contracting, and security-roadmap status for business evaluation.',
    'src/pages/record/[slug]/index.astro'
  ],
  [
    'screens',
    'Ravonics website screenshot archive',
    'The visual archive of captured public pages, with direct links, dated capture context, and the preserved inspection tools.',
    'src/pages/record/[slug]/index.astro'
  ],
  [
    'style',
    'Ravonics brand reference',
    'Ravonics brand colors, measured contrast, typography, logo downloads, company description, and available creative assets.',
    'src/pages/record/[slug]/index.astro'
  ]
];

function editorialCorpus() {
  const file = path.join(ROOT, 'src/data/editorial-corpus.json');
  if (!fs.existsSync(file)) return null;
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

function htmlFiles(directory, rootOnly) {
  const absolute = path.join(ROOT, directory);
  if (!fs.existsSync(absolute)) return [];
  return fs
    .readdirSync(absolute, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.html'))
    .filter((entry) => !rootOnly || ROOT_PAGES.has(entry.name))
    .map((entry) => path.join(directory, entry.name));
}

function first(html, expression) {
  return html.match(expression)?.[1]?.trim() || '';
}

function kindFor(relative) {
  if (relative === 'index.html') return 'home';
  if (relative === 'contact.html' || relative === 'booking.html') return 'conversion';
  if (relative === 'privacy.html' || relative === 'terms.html') return 'legal';
  const directory = relative.split('/')[0];
  return directory === 'capabilities'
    ? 'capability'
    : directory === 'solutions'
      ? 'solution'
      : directory === 'industries'
        ? 'industry'
        : directory === 'company'
          ? 'company'
          : 'insight';
}

export function routeFor(relative) {
  return relative === 'index.html' ? '/' : `/${relative}`;
}

export function collectLiveRoutes() {
  const legacyRoutes = [
    ...htmlFiles('', true),
    ...LIVE_DIRECTORIES.flatMap((directory) => htmlFiles(directory, false))
  ]
    .sort()
    .map((source) => {
      const absolute = path.join(ROOT, source);
      const html = fs.readFileSync(absolute, 'utf8');
      return {
        source,
        route: routeFor(source),
        kind: kindFor(source),
        title: first(html, /<title[^>]*>([\s\S]*?)<\/title>/i),
        description:
          first(html, /<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i) ||
          first(html, /<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i),
        canonical: first(html, /<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']*)["']/i),
        html
      };
    });
  const corpus = editorialCorpus();
  const editorialRoutes = (corpus?.editorialRoutes || []).map((page) => ({
    source: 'src/data/editorial-corpus.json',
    route: page.route,
    kind: page.kind,
    title: page.title,
    description: page.description,
    canonical: `${SITE_ORIGIN}${page.route}`,
    html: '',
    editorial: true,
    feed: page.feed
  }));
  // The retained split-pane viewer is bridged into each native Record Room
  // route. Flagged editorial so file-based quality checks are skipped, with
  // feed:false so these utility/editorial pages never enter Insights RSS.
  const galleryRoutes = RECORD_ROUTES.map(([slug, title, description, source]) => ({
    source,
    route: slug === 'facts' ? '/record/' : `/record/${slug}/`,
    kind: 'insight',
    title: `${title} | Ravonics Record Room`,
    description,
    canonical: `${SITE_ORIGIN}${slug === 'facts' ? '/record/' : `/record/${slug}/`}`,
    html: '',
    editorial: true,
    feed: false
  }));
  return [...legacyRoutes, ...editorialRoutes, ...galleryRoutes].sort((left, right) =>
    left.route.localeCompare(right.route)
  );
}

export function xmlEscape(value) {
  return String(value).replace(
    /[<>&'\"]/g,
    (character) =>
      ({
        '<': '&lt;',
        '>': '&gt;',
        '&': '&amp;',
        "'": '&apos;',
        '"': '&quot;'
      })[character]
  );
}

export function sitemapXml(routes = collectLiveRoutes()) {
  const urls = routes.map(
    (page) => `  <url>\n    <loc>${xmlEscape(`${SITE_ORIGIN}${page.route}`)}</loc>\n  </url>`
  );
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

export function rssXml(routes = collectLiveRoutes()) {
  const items = routes
    .filter((page) => page.kind === 'insight' && page.feed !== false)
    .map(
      (page) =>
        `    <item>\n      <title>${xmlEscape(page.title)}</title>\n      <link>${xmlEscape(`${SITE_ORIGIN}${page.route}`)}</link>\n      <guid isPermaLink="true">${xmlEscape(`${SITE_ORIGIN}${page.route}`)}</guid>\n      <description>${xmlEscape(page.description)}</description>\n    </item>`
    );

  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0">\n  <channel>\n    <title>Ravonics Insights</title>\n    <link>${SITE_ORIGIN}</link>\n    <description>Technical perspectives on federal AI, autonomy, cryptography, cloud, and systems engineering.</description>\n    <language>en-us</language>\n${items.join('\n')}\n  </channel>\n</rss>\n`;
}
