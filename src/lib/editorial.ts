import corpus from '../data/editorial-corpus.json';

export interface EditorialSource {
  id: string;
  title: string;
  publisher: string;
  url: string;
  notes: string;
}

export interface EditorialDesk {
  id: string;
  slug: string;
  label: string;
  lens: string;
  sources: string[];
}

export interface EditorialArticle {
  id: string;
  kind: 'article';
  status: string;
  title: string;
  slug: string;
  route: string;
  canonical: string;
  cluster: string;
  parent_hub: string;
  readerJob: string;
  reader_job: string;
  thesis: string;
  novelty: string;
  differentiation: string;
  format: string;
  sourceIds: string[];
  mediaIds: string[];
  interactionId: string;
  relatedRoutes: Array<{ label: string; route: string }>;
  deskLabel: string;
  deskLens: string;
  bodyHtml: string;
}

export interface EditorialBriefPage {
  page: number;
  job: string;
  substantive: boolean;
  claim_ids: string[];
  source_ids: string[];
  visual_ids: string[];
  accessibility_state: string;
}

export interface EditorialBrief {
  id: string;
  kind: 'brief';
  status: string;
  title: string;
  slug: string;
  canonical_html: string;
  download_path: string;
  cluster: string;
  reader_decision: string;
  thesis: string;
  sources: string[];
  pages: EditorialBriefPage[];
  related_articles: string[];
  sections: string[];
  target_physical_pages: number;
  minimum_designed_pages: number;
  minimum_substantive_pages: number;
}

export interface EditorialCorpus {
  schema_version: string;
  generated_at: string;
  sources: EditorialSource[];
  desks: EditorialDesk[];
  articles: EditorialArticle[];
  briefs: EditorialBrief[];
  staticRoutes: Array<{ route: string; kind: string; title: string; description: string; feed: boolean }>;
  editorialRoutes: Array<{ route: string; kind: string; title: string; description: string; feed: boolean }>;
}

export const editorialCorpus = corpus as EditorialCorpus;
export const editorialArticles = editorialCorpus.articles;
export const editorialBriefs = editorialCorpus.briefs;
export const editorialDesks = editorialCorpus.desks;
export const editorialSources = editorialCorpus.sources;

export function getArticleBySlug(slug: string): EditorialArticle | undefined {
  return editorialArticles.find((article) => article.slug === slug);
}

export function getBriefBySlug(slug: string): EditorialBrief | undefined {
  return editorialBriefs.find((brief) => brief.slug === slug);
}

export function getSourceById(id: string): EditorialSource | undefined {
  return editorialSources.find((source) => source.id === id);
}

export function getEditorialNavItems(): Array<{ label: string; route: string }> {
  return [
    { label: 'Publication index', route: '/insights.html' },
    { label: 'Topic map', route: '/topics.html' },
    { label: 'Research reports', route: '/reports.html' },
    ...editorialDesks.map((desk) => ({ label: desk.label, route: `/topics/${desk.slug}.html` })),
    { label: 'Authors and reviewers', route: '/authors.html' },
    { label: 'Methodology', route: '/methodology.html' },
    { label: 'Visual sitemap', route: '/sitemap.html' },
    { label: 'Brief access', route: '/briefs/access.html' }
  ];
}
