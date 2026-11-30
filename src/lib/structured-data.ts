/**
 * Sitewide structured data (Ravonics/Ravonics-Website#10).
 *
 * One source for the Organization entity and per-route BreadcrumbList, injected
 * at build time into both the legacy template pages (legacy-document.ts) and
 * the publication shell (MagazineLayout.astro). Values come from the canonical
 * facts in .build-spec.md: the three primary NAICS codes are the ones structured
 * data carries, and no phone or social profile is published until verified.
 */

export const SITE_ORIGIN = 'https://ravonics.com';
export const ORGANIZATION_ID = `${SITE_ORIGIN}/#organization`;

type JsonLd = Record<string, unknown>;

export const organizationSchema: JsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': ORGANIZATION_ID,
  name: 'Ravonics',
  legalName: 'Ravonics LLC',
  url: `${SITE_ORIGIN}/`,
  logo: `${SITE_ORIGIN}/images/logo/logo.svg`,
  email: 'contact@ravonics.com',
  foundingDate: '2026',
  description:
    'Ravonics LLC is an SBA HUBZone Certified small business in Ravenswood, West Virginia, providing AI, systems engineering, and research and development services to U.S. federal agencies.',
  address: {
    '@type': 'PostalAddress',
    streetAddress: '313 Walnut St',
    addressLocality: 'Ravenswood',
    addressRegion: 'WV',
    postalCode: '26164',
    addressCountry: 'US'
  },
  identifier: [
    { '@type': 'PropertyValue', propertyID: 'SAM.gov UEI', value: 'YCBDVKN1A9G7' },
    { '@type': 'PropertyValue', propertyID: 'CAGE Code', value: '20DS8' }
  ],
  naics: '541512, 541330, 541715',
  // schema.org Certification takes validFrom; EducationalOccupationalCredential
  // does not (validator.schema.org warned on every page). No end date is published.
  hasCertification: {
    '@type': 'Certification',
    name: 'SBA HUBZone Certified',
    issuedBy: { '@type': 'GovernmentOrganization', name: 'U.S. Small Business Administration' },
    certificationStatus: 'https://schema.org/CertificationActive',
    validFrom: '2026-06-22'
  },
  contactPoint: {
    '@type': 'ContactPoint',
    contactType: 'sales',
    email: 'contact@ravonics.com',
    areaServed: 'US',
    availableLanguage: 'English'
  },
  areaServed: { '@type': 'Country', name: 'United States' }
};

/** Section index pages a route can sit under; a section without an index page is skipped. */
const SECTION_PARENTS: Array<{ prefix: string; name: string; route: string }> = [
  { prefix: '/reports/', name: 'Research reports', route: '/reports.html' },
  { prefix: '/topics/', name: 'Topic map', route: '/topics.html' },
  { prefix: '/insights/', name: 'Insights', route: '/insights.html' },
  { prefix: '/authors/', name: 'Authors and reviewers', route: '/authors.html' }
];

const HTML_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  '#39': "'",
  apos: "'"
};

function decodeEntities(text: string): string {
  return text.replace(/&(amp|lt|gt|quot|#39|apos);/g, (_, entity: string) => HTML_ENTITIES[entity]);
}

/** The page's own name: its <title> text up to the first " | " or " - " separator. */
export function breadcrumbName(title: string, route: string): string {
  const name = decodeEntities(title)
    .split(/\s+[|–—-]\s+/)[0]
    ?.trim();
  return name || route;
}

export function breadcrumbSchema(route: string, title: string): JsonLd | null {
  if (route === '/' || route === '/index.html') return null;
  const items: Array<{ name: string; url: string }> = [{ name: 'Home', url: `${SITE_ORIGIN}/` }];
  const parent = SECTION_PARENTS.find((section) => route.startsWith(section.prefix));
  if (parent && parent.route !== route)
    items.push({ name: parent.name, url: `${SITE_ORIGIN}${parent.route}` });
  items.push({ name: breadcrumbName(title, route), url: `${SITE_ORIGIN}${route}` });
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url
    }))
  };
}

const JSON_LD_PATTERN = /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;

/** Top-level @types already declared by the page's own JSON-LD blocks. */
export function declaredSchemaTypes(markup: string): Set<string> {
  const types = new Set<string>();
  for (const match of markup.matchAll(JSON_LD_PATTERN)) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(match[1]);
    } catch (error) {
      throw new Error(`Invalid JSON-LD block in page source: ${(error as Error).message}`);
    }
    const nodes = Array.isArray(parsed) ? parsed : [parsed];
    for (const node of nodes) {
      if (!node || typeof node !== 'object') continue;
      const graph = (node as JsonLd)['@graph'];
      for (const entry of Array.isArray(graph) ? graph : [node]) {
        const type = (entry as JsonLd)['@type'];
        for (const value of Array.isArray(type) ? type : [type])
          if (typeof value === 'string') types.add(value);
      }
    }
  }
  return types;
}

function scriptTag(schema: JsonLd): string {
  // Escape "<" so no string value can close the script element early.
  return `<script type="application/ld+json">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script>`;
}

/**
 * JSON-LD the route still needs: the Organization entity unless the page already
 * declares its own, and a BreadcrumbList for every route below the home page.
 */
export function sitewideSchemaMarkup(route: string, title: string, existingMarkup: string): string {
  const declared = declaredSchemaTypes(existingMarkup);
  const blocks: JsonLd[] = [];
  if (!declared.has('Organization')) blocks.push(organizationSchema);
  const breadcrumbs = declared.has('BreadcrumbList') ? null : breadcrumbSchema(route, title);
  if (breadcrumbs) blocks.push(breadcrumbs);
  return blocks.map(scriptTag).join('\n');
}
