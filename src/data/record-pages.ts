import type { RecordIconName } from '../lib/record-icons';

/**
 * The Record Room route registry. Keep the public order here. The retained
 * viewer has its own toolbar order for compatibility; this registry supplies
 * the native, reloadable editorial navigation above those tools.
 */
export type RecordPageSlug =
  | 'facts'
  | 'leadership'
  | 'federal'
  | 'verify'
  | 'files'
  | 'marketing'
  | 'journeys'
  | 'nav'
  | 'metrics'
  | 'ops'
  | 'screens'
  | 'style';

export type RecordLegacyView =
  | 'grid'
  | 'editorial'
  | 'leadership'
  | 'gov'
  | 'verify'
  | 'downloads'
  | 'marketing'
  | 'journeys'
  | 'network'
  | 'metrics'
  | 'ops'
  | 'style';

/** Header tab group. Menu order groups company findings and supporting records. */
export type RecordTabGroup = 'start' | 'trust' | 'inspect' | 'run';

export interface RecordSection {
  id: string;
  label: string;
}

export interface RecordPage {
  slug: RecordPageSlug;
  route: string;
  label: string;
  icon: RecordIconName;
  title: string;
  description: string;
  legacyView: RecordLegacyView;
  /** `editorial` keeps a direct page focused on its static article until a tool is chosen. */
  initialView: RecordLegacyView;
  group: RecordTabGroup;
  /**
   * Anchor targets for the "On this page" jump list. Every id must exist as a
   * static id attribute in src/components/record/pages/*.astro. Ids are plain
   * in-page anchors on h1/h2 elements (Leadership founder points at its panel
   * article because that h2 carries no id). Never list an id starting with
   * `ops/` or `view-`: those prefixes collide with the legacy hash router in
   * record-document.ts (`#ops/...` deep links, `#view-...` view routes).
   * CI gate:
   *   for id in <each sections id below>; do
   *     grep -R -q "id=\"$id\"" src/components/record/pages/ || exit 1;
   *   done
   */
  sections: ReadonlyArray<RecordSection>;
}

export const RECORD_PAGES: readonly RecordPage[] = [
  {
    slug: 'facts',
    route: '/record/',
    label: 'Company facts',
    icon: 'facts',
    title: 'Ravonics LLC company profile',
    description:
      'Ravonics LLC company profile: federal identifiers, seven capability areas, affiliated companies, contracting status, and public contact information.',
    legacyView: 'grid',
    initialView: 'editorial',
    group: 'start',
    sections: [
      { id: 'brief-title', label: 'Company overview' },
      { id: 'identity-title', label: 'Legal identity' },
      { id: 'pathway-title', label: 'Industry classifications' },
      { id: 'procurement-title', label: 'Acquisition status' },
      { id: 'capabilities-title', label: 'Seven capability areas' }
    ]
  },
  {
    slug: 'leadership',
    route: '/record/leadership/',
    label: 'Leadership',
    icon: 'leadership',
    title: 'Ravonics leadership and affiliates',
    description:
      'Sean Hackney’s public leadership profile, Ravonics affiliated companies, INSTAR Lab research partnership, and attribution of individual experience.',
    legacyView: 'leadership',
    initialView: 'editorial',
    group: 'start',
    sections: [
      { id: 'record-leadership-founder-name', label: 'Sean Hackney' },
      { id: 'record-leadership-boundary-title', label: 'Individual experience' },
      { id: 'record-leadership-selector-title', label: 'Affiliated organizations' },
      { id: 'record-leadership-research-title', label: 'INSTAR research personnel' },
      { id: 'record-leadership-sources-title', label: 'Sources' }
    ]
  },
  {
    slug: 'federal',
    route: '/record/federal/',
    label: 'Federal records',
    icon: 'federal',
    title: 'Ravonics federal contracting profile',
    description:
      'Ravonics federal identifiers, NAICS and PSC classifications, HUBZone status, contract vehicles, and corporate past-performance status.',
    legacyView: 'gov',
    initialView: 'editorial',
    group: 'trust',
    sections: [
      { id: 'map-title', label: 'Entity and acquisition codes' },
      { id: 'record-award-title', label: 'Federal award lookup' },
      { id: 'policy-title', label: 'Current status and roadmap' }
    ]
  },
  {
    slug: 'verify',
    route: '/record/verify/',
    label: 'Source register',
    icon: 'verify',
    title: 'Ravonics source and credential register',
    description:
      'Ravonics company facts and credential status with source attribution, publication context, and clear limits on independent verification.',
    legacyView: 'verify',
    initialView: 'editorial',
    group: 'trust',
    sections: [
      { id: 'verify-worksheet-title', label: 'Dated source records' },
      { id: 'matrix-title', label: 'Findings and source basis' },
      { id: 'correction-title', label: 'Source discrepancies' }
    ]
  },
  {
    slug: 'files',
    route: '/record/files/',
    label: 'Documents',
    icon: 'files',
    title: 'Ravonics documents and summaries',
    description:
      'Substantive summaries of Ravonics capability and relevant-experience documents, with optional downloads and publication inventory.',
    legacyView: 'downloads',
    initialView: 'editorial',
    group: 'trust',
    sections: [
      { id: 'files-quick-start-title', label: 'Company documents' },
      { id: 'document-lineage-title', label: 'Document metadata' },
      { id: 'company-pdfs-title', label: 'Source artifacts' }
    ]
  },
  {
    slug: 'marketing',
    route: '/record/marketing/',
    label: 'Market profile',
    icon: 'marketing',
    title: 'Ravonics capabilities and market profile',
    description:
      'Ravonics federal market position, public information channels, and current page titles, descriptions, and canonical URLs.',
    legacyView: 'marketing',
    initialView: 'editorial',
    group: 'start',
    sections: [
      { id: 'record-marketing-company-title', label: 'Market position' },
      { id: 'record-marketing-channels-title', label: 'Public information channels' },
      { id: 'record-marketing-metadata-title', label: 'Published search metadata' }
    ]
  },
  {
    slug: 'journeys',
    route: '/record/journeys/',
    label: 'Decision briefs',
    icon: 'journeys',
    title: 'Ravonics decision briefs',
    description:
      'Ravonics company and contracting facts organized for capture managers, contracting officers, growth leaders, and executives.',
    legacyView: 'journeys',
    initialView: 'editorial',
    group: 'start',
    sections: [
      { id: 'capture-manager', label: 'Capture managers' },
      { id: 'contracting-officer', label: 'Contracting officers' },
      { id: 'growth-officer', label: 'Growth officers' },
      { id: 'executive', label: 'Executives' }
    ]
  },
  {
    slug: 'nav',
    route: '/record/nav/',
    label: 'Site map',
    icon: 'nav',
    title: 'Ravonics website route inventory',
    description:
      'Ravonics website routes, sections, and internal link relationships from the captured site inventory.',
    legacyView: 'network',
    initialView: 'network',
    group: 'inspect',
    sections: [
      { id: 'record-nav-explorer-title', label: 'Link explorer' },
      { id: 'record-nav-map-title', label: 'Section link volumes' },
      { id: 'record-nav-matrix-title', label: 'Directed edge totals' },
      { id: 'record-nav-routes-title', label: 'Route index' }
    ]
  },
  {
    slug: 'metrics',
    route: '/record/metrics/',
    label: 'Content inventory',
    icon: 'metrics',
    title: 'Ravonics website content measurements',
    description:
      'Measured page, text, image, heading, and metadata inventory for the captured Ravonics website, with dates and measurement scope.',
    legacyView: 'metrics',
    initialView: 'metrics',
    group: 'inspect',
    sections: [
      { id: 'record-metrics-totals-title', label: 'Captured totals' },
      { id: 'record-metrics-inventory-title', label: 'Page inventory' },
      { id: 'record-metrics-distribution-title', label: 'Section averages' },
      { id: 'record-metrics-findings-title', label: 'Measured observations' },
      { id: 'record-metrics-method-title', label: 'Method and sources' }
    ]
  },
  {
    slug: 'ops',
    route: '/record/ops/',
    label: 'Business status',
    icon: 'ops',
    title: 'Ravonics business and readiness status',
    description:
      'Ravonics corporate past-performance, financial-disclosure, contracting, and security-roadmap status for business evaluation.',
    legacyView: 'ops',
    initialView: 'editorial',
    group: 'run',
    sections: [
      { id: 'ops-handoff-title', label: 'Business readiness' },
      { id: 'actions-title', label: 'Future record fields' },
      { id: 'docs-title', label: 'Source records' }
    ]
  },
  {
    slug: 'screens',
    route: '/record/screens/',
    label: 'Visual archive',
    icon: 'screens',
    title: 'Ravonics website screenshot archive',
    description:
      'The visual archive of captured public pages, with direct links, dated capture context, and the preserved inspection tools.',
    legacyView: 'grid',
    initialView: 'grid',
    group: 'inspect',
    sections: [
      { id: 'screens-compare-title', label: 'Compare captures' },
      { id: 'screens-coverage-title', label: 'Archive coverage' },
      { id: 'screens-representatives-title', label: 'Representative pages' },
      { id: 'screens-gallery-title', label: 'Full screenshot viewer' }
    ]
  },
  {
    slug: 'style',
    route: '/record/style/',
    label: 'Brand guide',
    icon: 'style',
    title: 'Ravonics brand reference',
    description:
      'Ravonics brand colors, measured contrast, typography, logo downloads, company description, and available creative assets.',
    legacyView: 'style',
    initialView: 'editorial',
    group: 'run',
    sections: [
      { id: 'record-style-palette-title', label: 'Brand palette' },
      { id: 'record-style-workbench-title', label: 'Measured contrast' },
      { id: 'record-style-type-title', label: 'Typography' },
      { id: 'record-style-lockups-title', label: 'Logo downloads' },
      { id: 'record-style-voice-title', label: 'Company boilerplate' },
      { id: 'record-style-media-title', label: 'Creative assets' }
    ]
  }
] as const;

export const RECORD_PAGE_BY_SLUG: Readonly<Record<RecordPageSlug, RecordPage>> = Object.fromEntries(
  RECORD_PAGES.map((page) => [page.slug, page])
) as Record<RecordPageSlug, RecordPage>;

export function recordPageForSlug(slug: string): RecordPage | undefined {
  return RECORD_PAGE_BY_SLUG[slug as RecordPageSlug];
}

export function recordPageHref(page: RecordPage): string {
  return page.route;
}
