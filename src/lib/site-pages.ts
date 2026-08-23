import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';

const ROOT = process.cwd();

const ROOT_PAGES = new Set(['index.html', 'contact.html', 'booking.html', 'privacy.html', 'terms.html']);
const LIVE_DIRECTORIES = ['capabilities', 'solutions', 'industries', 'company', 'insights'];
const ROUTE_KIND_ORDER = [
  'home',
  'capability',
  'solution',
  'industry',
  'company',
  'insight',
  'conversion',
  'legal'
] as const;

const ROUTE_KIND_LABELS: Record<(typeof ROUTE_KIND_ORDER)[number], string> = {
  home: 'Home',
  capability: 'Capabilities',
  solution: 'Solutions',
  industry: 'Industries',
  company: 'Company',
  insight: 'Insights',
  conversion: 'Engage',
  legal: 'Legal'
};

const ROUTE_READER_JOB: Record<(typeof ROUTE_KIND_ORDER)[number], string> = {
  home: 'Frame the publication and mission focus in under 30 seconds.',
  capability: 'Show why this capability matters operationally.',
  solution: 'Explain how solutions reduce risk and accelerate outcomes.',
  industry: 'Translate architecture into sector-specific decisions.',
  company: 'Establish trust signals and operating authority.',
  insight: 'Surface practical implementation lessons and tradeoffs.',
  conversion: 'Guide the user toward compliant engagement paths.',
  legal: 'Protect compliance clarity and policy expectations.'
};

const ROUTE_SUMMARY: Record<(typeof ROUTE_KIND_ORDER)[number], string> = {
  home: 'Editorial command entry and mission orientation.',
  capability: 'Capability portfolio and service depth.',
  solution: 'Solution patterns for federal and mission contexts.',
  industry: 'Sector applications and operating context.',
  company: 'Company structure, compliance posture, and team.',
  insight: 'Technical perspectives and practical findings.',
  conversion: 'Contact, inquiry, and qualification workflows.',
  legal: 'Policy, compliance, and legal commitments.'
};

const HEADLINE_PATTERNS = {
  title: /<title[^>]*>([\s\S]*?)<\/title>/i,
  description: /<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i,
  descriptionFallback: /<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i,
  canonical: /<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']*)["']/i,
  headImage: /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']*)["']/i,
  twitterImage: /<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']*)["']/i,
  schema: /<script[^>]+type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi,
  socialMeta: /<meta[^>]+(?:property|name)=["'](?:og|twitter):[^"']+["'][^>]*>/gi,
  iconLink: /<link[^>]+rel=["'](?:shortcut icon|icon|apple-touch-icon)["'][^>]*>/gi,
  preconnect: /<link[^>]+rel=["']preconnect["'][^>]*>/gi
};

const BODY_PATTERN = /<body[^>]*>([\s\S]*?)<\/body>/i;
const MAIN_PATTERN = /<main\b[^>]*>([\s\S]*?)<\/main>/i;
const SCRIPT_PATTERN = /<script\b[\s\S]*?<\/script>/gi;
const IMAGE_PATTERN = /<img\b[^>]*>/gi;
const FORM_PATTERN = /<form\b[^>]*>/gi;
const HASH_LINK_PATTERN = /<a\b[^>]+href=["']#[^"']*["'][^>]*>/i;

export const PageKind = z.enum([
  'home',
  'capability',
  'solution',
  'industry',
  'company',
  'insight',
  'conversion',
  'legal'
]);

export type PageKind = z.infer<typeof PageKind>;

export const PageMetadataSchema = z.object({
  route: z.string().regex(/^\/(?:[^?#]*)$/),
  source: z.string().min(1),
  slug: z.string().min(1),
  kind: PageKind,
  kindLabel: z.string().min(1),
  sectionSummary: z.string().min(1),
  readerJob: z.string().min(1),
  title: z.string().min(1),
  description: z.string(),
  canonical: z.url(),
  hasJsonLd: z.boolean(),
  hasMain: z.boolean(),
  hasArticle: z.boolean(),
  sourceImage: z.string().nullable(),
  mediaCount: z.number().int().nonnegative(),
  navOrder: z.number().int().nonnegative(),
  hasVideo: z.boolean(),
  hasCarousel: z.boolean(),
  hasCarouselImage: z.boolean()
});

export type PageMetadata = z.infer<typeof PageMetadataSchema>;

export interface ParsedRouteContent {
  route: string;
  source: string;
  mainContent: string;
  scriptsMarkup: string;
  schemaMarkup: string;
  headMarkup: string;
  heroImage: string | null;
  mediaCount: number;
  hasInteraction: boolean;
}

export interface RouteSectionNavItem {
  label: string;
  route: string;
}

export interface RouteSection {
  kind: PageKind | 'publication';
  label: string;
  summary: string;
  pages: RouteSectionNavItem[];
}

const MEDIA_DIMENSIONS = loadMediaDimensions();

function loadMediaDimensions(): Map<string, { width: string; height: string }> {
  const manifestPath = path.join(ROOT, 'image-manifest.csv');
  if (!fs.existsSync(manifestPath)) return new Map();

  const lines = fs.readFileSync(manifestPath, 'utf8').split(/\r?\n/).filter(Boolean);
  const headers = lines.shift()?.split(',') ?? [];
  const targetIndex = headers.indexOf('target_path');
  const widthIndex = headers.indexOf('width');
  const heightIndex = headers.indexOf('height');
  if (targetIndex < 0 || widthIndex < 0 || heightIndex < 0) return new Map();

  const dimensions = new Map<string, { width: string; height: string }>();
  for (const line of lines) {
    const columns = line.split(',');
    const target = columns[targetIndex]?.trim();
    const width = columns[widthIndex]?.trim();
    const height = columns[heightIndex]?.trim();
    if (target && /^\d+$/.test(width) && /^\d+$/.test(height)) {
      dimensions.set(target.replace(/^\/+/, ''), { width, height });
    }
  }
  return dimensions;
}

function dimensionsForImage(source: string): { width: string; height: string } | null {
  const normalized = source
    .replace(/^https?:\/\/[^/]+/i, '')
    .replace(/^\/+/, '')
    .split(/[?#]/, 1)[0];
  return MEDIA_DIMENSIONS.get(normalized) ?? null;
}

export function getProjectRoot(): string {
  return ROOT;
}

function first(html: string, expression: RegExp): string {
  return html.match(expression)?.[1]?.trim() ?? '';
}

function fileKind(relative: string): PageKind {
  if (relative === 'index.html') return 'home';
  if (relative === 'contact.html' || relative === 'booking.html') return 'conversion';
  if (relative === 'privacy.html' || relative === 'terms.html') return 'legal';

  const directory = relative.split('/')[0];
  if (directory === 'capabilities') return 'capability';
  if (directory === 'solutions') return 'solution';
  if (directory === 'industries') return 'industry';
  if (directory === 'company') return 'company';
  return 'insight';
}

function routeFor(relative: string): string {
  return relative === 'index.html' ? '/' : `/${relative}`;
}

function routeSlug(route: string): string {
  return route === '/'
    ? 'home'
    : route
        .replace(/^\//, '')
        .replace(/\.html$/, '')
        .replace(/\//g, '-');
}

function collectLiveFiles(): string[] {
  const files = [
    ...htmlFilesIn('', true),
    ...LIVE_DIRECTORIES.flatMap((directory) => htmlFilesIn(directory, false))
  ];
  return files.sort();
}

function htmlFilesIn(directory: string, includeRoot: boolean): string[] {
  const absolute = path.join(ROOT, directory);
  if (!fs.existsSync(absolute)) return [];
  return fs
    .readdirSync(absolute, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.html'))
    .filter((entry) => !includeRoot || ROOT_PAGES.has(entry.name))
    .map((entry) => path.join(directory, entry.name));
}

function routeFingerprint(route: string): string {
  return crypto.createHash('sha1').update(route).digest('hex').slice(0, 8);
}

function stripSchemaFromMarkup(markup: string): string {
  return markup.replace(HEADLINE_PATTERNS.schema, '');
}

function normalizeLegacyMainMarkup(markup: string): string {
  return markup.replace(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi, '').replace(/<h([2-6])\b[^>]*>\s*<\/h\1>/gi, '');
}

function enrichMediaAndInteraction(html: string, route: string): string {
  const idPrefix = `media-${routeFingerprint(route)}-`;
  let mediaCount = 0;
  let interactionCount = 0;

  let output = html;
  output = output.replace(IMAGE_PATTERN, (image) => {
    mediaCount += 1;
    const source = image.match(/\bsrc=["']([^"']+)["']/i)?.[1] ?? '';
    const dimensions = dimensionsForImage(source);
    const additions: string[] = [];
    if (!/data-media-id=/.test(image)) {
      additions.push(`data-media-id="${idPrefix}${String(mediaCount).padStart(3, '0')}"`);
    }
    if (!/loading=/.test(image)) {
      additions.push('loading="lazy"');
    }
    if (!/decoding=/.test(image)) {
      additions.push('decoding="async"');
    }
    if (dimensions && !/\bwidth=/.test(image) && !/\bheight=/.test(image)) {
      additions.push(`width="${dimensions.width}"`, `height="${dimensions.height}"`);
    }
    if (!/\bsizes=/.test(image)) {
      additions.push('sizes="(max-width: 700px) calc(100vw - 2rem), 860px"');
    }
    return additions.length ? image.replace(/>/, ` ${additions.join(' ')}>`) : image;
  });

  output = output.replace(FORM_PATTERN, (match) => {
    if (/data-interaction-id=/.test(match)) return match;
    interactionCount += 1;
    return match.replace(/>$/, ` data-interaction-id="interaction-${routeFingerprint(route)}">`);
  });

  output = output.replace(
    /(<[^>]+\bclass=["'][^"']*(?:owl-carousel|swiper|carousel)[^"']*["'][^>]*)(>)/gi,
    (match, start: string, end: string) => {
      if (/data-carousel=/.test(start)) return match;
      interactionCount += 1;
      const id = `carousel-${routeFingerprint(route)}-${String(interactionCount).padStart(2, '0')}`;
      return `${start} data-carousel="${id}" data-interaction-id="${id}"${end}`;
    }
  );

  return output;
}

function extractHeadData(html: string): { schemaMarkup: string; headMarkup: string } {
  const schema = [...new Set(html.match(HEADLINE_PATTERNS.schema) ?? [])];
  const social = [...new Set([...html.matchAll(HEADLINE_PATTERNS.socialMeta)].map((entry) => entry[0]))];
  const icons = [...new Set([...html.matchAll(HEADLINE_PATTERNS.iconLink)].map((entry) => entry[0]))];
  const preconnect = [...new Set([...html.matchAll(HEADLINE_PATTERNS.preconnect)].map((entry) => entry[0]))];

  return {
    schemaMarkup: schema.join('\n'),
    headMarkup: [...social, ...icons, ...preconnect].join('\n')
  };
}

function extractScriptsFromBody(body: string, mainStart: number, mainEnd: number): string[] {
  const scripts: string[] = [];
  for (const match of body.matchAll(SCRIPT_PATTERN)) {
    const index = match.index ?? 0;
    if (index < mainStart || index > mainEnd) {
      scripts.push(match[0]);
    }
  }
  return scripts;
}

export function getLivePages(): PageMetadata[] {
  const navOrderMap = new Map<PageKind, number>();
  ROUTE_KIND_ORDER.forEach((kind, index) => {
    navOrderMap.set(kind, index);
  });

  return collectLiveFiles().map((relative) => {
    const source = path.join(ROOT, relative);
    const html = fs.readFileSync(source, 'utf8');

    const kind = fileKind(relative);
    const route = routeFor(relative);
    const title = first(html, HEADLINE_PATTERNS.title) || route.replace(/^\//, '');
    const description =
      first(html, HEADLINE_PATTERNS.description) ||
      first(html, HEADLINE_PATTERNS.descriptionFallback) ||
      `${ROUTE_READER_JOB[kind]} ${ROUTE_SUMMARY[kind]}`;
    const canonical =
      first(html, HEADLINE_PATTERNS.canonical) || `https://ravonics.com${route === '/' ? '/' : route}`;

    return PageMetadataSchema.parse({
      route,
      source,
      slug: routeSlug(route),
      kind,
      kindLabel: ROUTE_KIND_LABELS[kind],
      sectionSummary: ROUTE_SUMMARY[kind],
      readerJob: ROUTE_READER_JOB[kind],
      title,
      description,
      canonical,
      hasJsonLd: /<script[^>]+type=["']application\/ld\+json["']/i.test(html),
      hasMain: /<main\b/i.test(html),
      hasArticle: /<article\b/i.test(html),
      sourceImage:
        first(html, HEADLINE_PATTERNS.headImage) || first(html, HEADLINE_PATTERNS.twitterImage) || null,
      mediaCount: (html.match(IMAGE_PATTERN) || []).length,
      navOrder: navOrderMap.get(kind) ?? 999,
      hasVideo: /<video\b|<iframe\b[^>]*youtube|<iframe\b[^>]*vimeo/i.test(html),
      hasCarousel: /swiper|carousel|glide/i.test(html),
      hasCarouselImage: /swiper-wrapper|carousel|glide__/i.test(html)
    });
  });
}

export function getInsightPages(): PageMetadata[] {
  return getLivePages().filter((page) => page.kind === 'insight');
}

export function getRouteGroups(pages: PageMetadata[]): RouteSection[] {
  const grouped = new Map<PageKind, RouteSection>();

  for (const page of pages) {
    const section = grouped.get(page.kind);
    const item = { label: page.title, route: page.route };
    if (!section) {
      grouped.set(page.kind, {
        kind: page.kind,
        label: ROUTE_KIND_LABELS[page.kind],
        summary: ROUTE_SUMMARY[page.kind],
        pages: [item]
      });
    } else {
      section.pages.push(item);
    }
  }

  return ROUTE_KIND_ORDER.map((kind) => grouped.get(kind)).filter(
    (entry): entry is RouteSection => entry !== undefined
  );
}

export function getPublicationRouteGroups(
  pages: PageMetadata[],
  publicationPages: RouteSectionNavItem[] = []
): RouteSection[] {
  const groups = getRouteGroups(pages);
  if (!publicationPages.length) return groups;
  return [
    ...groups,
    {
      kind: 'publication',
      label: 'Publication',
      summary: 'Desk hubs, nested technical articles, reports, and editorial methods.',
      pages: publicationPages
    }
  ];
}

export function getRelatedPages(
  page: PageMetadata,
  allPages: PageMetadata[],
  limit = 6
): RouteSectionNavItem[] {
  const candidateKinds: PageKind[] =
    page.kind === 'insight' ? ['insight', 'company', 'solution'] : [page.kind, 'insight'];
  return allPages
    .filter((candidate) => candidateKinds.includes(candidate.kind) && candidate.route !== page.route)
    .slice(0, limit)
    .map((candidate) => ({ label: candidate.title, route: candidate.route }));
}

export function parseRouteDocument(page: PageMetadata): ParsedRouteContent {
  const html = fs.readFileSync(page.source, 'utf8');
  const body = html.match(BODY_PATTERN)?.[1] ?? '';
  const mainMatch = body.match(MAIN_PATTERN);
  const mainStart = mainMatch ? (mainMatch.index ?? 0) : -1;
  const mainEnd = mainMatch ? mainStart + mainMatch[0].length : -1;
  const rawMain = (mainMatch?.[1] ?? '').trim();

  const scripts = extractScriptsFromBody(body, mainStart, mainEnd)
    .filter((script) => !/type=["']application\/ld\+json["']/.test(script))
    .join('\n');
  const { schemaMarkup, headMarkup } = extractHeadData(html);
  const normalizedMain = normalizeLegacyMainMarkup(rawMain);
  const mediaCount = (normalizedMain.match(IMAGE_PATTERN) || []).length;
  const hasInteraction =
    HASH_LINK_PATTERN.test(normalizedMain) ||
    /data-lightbox|data-gallery|data-carousel|owl-carousel|swiper|<form\b|<video\b|class=["'][^"']*gallery[^"']*/i.test(
      normalizedMain
    );

  const heroImage =
    first(html, HEADLINE_PATTERNS.headImage) ||
    first(html, HEADLINE_PATTERNS.twitterImage) ||
    first(rawMain, /<img\b[^>]+src=["']([^"']+)["'][^>]*>/i) ||
    null;

  return {
    route: page.route,
    source: page.source,
    mainContent: enrichMediaAndInteraction(
      normalizeLegacyMainMarkup(stripSchemaFromMarkup(rawMain)),
      page.route
    ),
    scriptsMarkup: scripts,
    schemaMarkup,
    headMarkup,
    heroImage,
    mediaCount,
    hasInteraction
  };
}
