/**
 * Service structured data for capability and solution pages
 * (Ravonics/Ravonics-Website#10 item 2, #13 item 4).
 *
 * Each capability and solution page carries a hand-written Service JSON-LD block.
 * At build time this module completes it from two sources, so the page never
 * drifts from them: the NAICS map below, which ties each service to the
 * registered NAICS codes it is bought under, and the past-performance record
 * (src/data/past-performance.json), whose public entries are listed as evidence
 * on every route they support. A new capability or solution page fails the
 * build until it has a NAICS mapping here.
 */
import { ORGANIZATION_ID, SITE_ORIGIN } from './structured-data.ts';
import {
  REGISTERED_NAICS,
  type PastPerformanceEntry,
  type PastPerformanceRecord
} from './past-performance.ts';

export type Naics = (typeof REGISTERED_NAICS)[number];
type JsonLd = Record<string, unknown>;

/** Official 2022 NAICS titles for the codes Ravonics is registered under. */
export const NAICS_TITLES: Record<Naics, string> = {
  '541512': 'Computer Systems Design Services',
  '541330': 'Engineering Services',
  '541715':
    'Research and Development in the Physical, Engineering, and Life Sciences (except Nanotechnology and Biotechnology)',
  '518210': 'Computing Infrastructure Providers, Data Processing, Web Hosting, and Related Services',
  '541511': 'Custom Computer Programming Services',
  '541513': 'Computer Facilities Management Services',
  '541519': 'Other Computer Related Services',
  '541690': 'Other Scientific and Technical Consulting Services',
  '611420': 'Computer Training'
};

/** The registered NAICS codes each service is offered under, most specific first. */
export const SERVICE_NAICS: Record<string, readonly Naics[]> = {
  '/capabilities/ai.html': ['541512', '541511', '541715'],
  '/capabilities/autonomous-systems.html': ['541330', '541715', '541512'],
  '/capabilities/computer-vision.html': ['541512', '541511', '541715'],
  '/capabilities/computing.html': ['518210', '541512', '541715'],
  '/capabilities/cryptography.html': ['541512', '541715'],
  '/capabilities/integration.html': ['541512', '541330', '541519'],
  '/capabilities/intelligence.html': ['541512', '541511'],
  '/capabilities/quantum.html': ['541715', '541690'],
  '/capabilities/robotics.html': ['541330', '541511', '541715'],
  '/capabilities/tactical-comms.html': ['541330', '541512'],
  '/solutions/ai-platforms.html': ['541512', '541511', '518210'],
  '/solutions/cloud-native.html': ['541512', '541511', '518210'],
  '/solutions/cloud.html': ['518210', '541512', '541513'],
  '/solutions/digital-transformation.html': ['541512', '541690', '541519'],
  '/solutions/hud-systems.html': ['541330', '541512'],
  '/solutions/jadc2.html': ['541512', '541330'],
  '/solutions/zero-trust.html': ['541512', '541519', '541690']
};

const SERVICE_ROUTE = /^\/(capabilities|solutions)\/[a-z0-9-]+\.html$/;
const JSON_LD_BLOCK = /(<script\b[^>]*type=["']application\/ld\+json["'][^>]*>)([\s\S]*?)(<\/script>)/gi;

function isService(node: unknown): node is JsonLd {
  if (!node || typeof node !== 'object') return false;
  const type = (node as JsonLd)['@type'];
  return Array.isArray(type) ? type.includes('Service') : type === 'Service';
}

function evidenceFor(route: string, record: PastPerformanceRecord): PastPerformanceEntry[] {
  return record.entries.filter((entry) => entry.public && entry.capabilities.includes(route));
}

/** The page's Service node, completed with provider, URL, NAICS and evidence. */
export function completeService(service: JsonLd, route: string, record: PastPerformanceRecord): JsonLd {
  const naics = SERVICE_NAICS[route];
  if (!naics) throw new Error(`${route}: no NAICS mapping in src/lib/service-schema.ts SERVICE_NAICS`);
  const existing = Array.isArray(service.additionalProperty) ? (service.additionalProperty as JsonLd[]) : [];
  const kept = existing.filter(
    (property) =>
      property.propertyID !== 'NAICS' && !String(property.propertyID ?? '').startsWith('Evidence (')
  );
  return {
    ...service,
    url: typeof service.url === 'string' ? service.url : `${SITE_ORIGIN}${route}`,
    provider: { '@type': 'Organization', '@id': ORGANIZATION_ID, name: 'Ravonics LLC' },
    additionalProperty: [
      ...kept,
      ...naics.map((code) => ({
        '@type': 'PropertyValue',
        propertyID: 'NAICS',
        value: code,
        name: NAICS_TITLES[code]
      })),
      // Same labels as the line card: the entity says whose evidence it is.
      ...evidenceFor(route, record).map((entry) => ({
        '@type': 'PropertyValue',
        propertyID: `Evidence (${entry.entity})`,
        value: entry.title
      }))
    ]
  };
}

/**
 * Rewrite the Service JSON-LD of a capability or solution page. Other routes pass
 * through unchanged. Throws when such a page has no Service block or no mapping.
 */
export function completeServiceSchemas(
  document: string,
  route: string,
  record: PastPerformanceRecord
): string {
  if (!SERVICE_ROUTE.test(route)) return document;
  let services = 0;
  const output = document.replace(JSON_LD_BLOCK, (block, open: string, body: string, close: string) => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(body);
    } catch (error) {
      throw new Error(`${route}: invalid JSON-LD block: ${(error as Error).message}`);
    }
    const rewrite = (node: unknown): unknown => {
      if (!isService(node)) return node;
      services += 1;
      return completeService(node, route, record);
    };
    let next: unknown;
    if (Array.isArray(parsed)) next = parsed.map(rewrite);
    else if (parsed && typeof parsed === 'object' && Array.isArray((parsed as JsonLd)['@graph'])) {
      next = { ...(parsed as JsonLd), '@graph': ((parsed as JsonLd)['@graph'] as unknown[]).map(rewrite) };
    } else next = rewrite(parsed);
    if (next === parsed) return block;
    // Escape "<" so no string value can close the script element early.
    return `${open}${JSON.stringify(next).replace(/</g, '\\u003c')}${close}`;
  });
  if (services === 0) throw new Error(`${route}: capability and solution pages need a Service JSON-LD block`);
  return output;
}
