import { createHash } from 'node:crypto';
import { findForbiddenNames } from './public-guardrails.ts';

/**
 * Concierge corpus and retrieval (ADR 0001, Ravonics/Ravonics-Website#12).
 *
 * The corpus is cut from the staged release HTML at build time, so the concierge
 * can only ever quote what the release publishes. Retrieval is lexical BM25 over
 * that corpus with title and heading boosts and a small federal synonym table;
 * the index is rebuilt in memory from corpus.json by whoever serves answers.
 */

export const CORPUS_SCHEMA_VERSION = 1;
const MIN_CHUNK_WORDS = 200;
const MAX_CHUNK_WORDS = 400;
/** A trailing piece shorter than this joins the chunk before it rather than standing alone. */
const MIN_TAIL_WORDS = 60;

export interface CorpusChunk {
  /** Route plus position, for example /company/doing-business.html#2. */
  id: string;
  route: string;
  title: string;
  heading: string;
  text: string;
  sha256: string;
}

export interface ConciergeCorpus {
  schemaVersion: typeof CORPUS_SCHEMA_VERSION;
  chunks: CorpusChunk[];
}

export interface CorpusPage {
  route: string;
  html: string;
}

const NAMED_ENTITIES: Readonly<Record<string, string>> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ndash: '-',
  mdash: '-',
  hellip: '...',
  rsquo: "'",
  lsquo: "'",
  rdquo: '"',
  ldquo: '"',
  middot: '·',
  bull: '·',
  copy: '©',
  reg: '®',
  trade: '™',
  times: '×',
  deg: '°'
};

function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (entity, body: string) => {
    if (body[0] === '#') {
      const code =
        body[1] === 'x' || body[1] === 'X' ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : ' ';
    }
    return NAMED_ENTITIES[body.toLowerCase()] ?? entity;
  });
}

function plainText(html: string): string {
  return decodeEntities(html.replace(/<[^>]*>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

/** Elements whose text is never answer material: code, navigation, forms and decoration. */
const DROPPED_ELEMENTS = [
  'script',
  'style',
  'noscript',
  'template',
  'svg',
  'nav',
  'form',
  'header',
  'footer'
];

/**
 * The main landmark of a page, without code, navigation, forms or the site header
 * and footer. Every published page has exactly one main (scripts/site-quality.mjs);
 * a page without one contributes its body.
 */
function contentHtml(html: string): string {
  let content =
    html.match(/<main\b[^>]*>([\s\S]*)<\/main>/i)?.[1] ??
    html.match(/<body\b[^>]*>([\s\S]*)<\/body>/i)?.[1] ??
    '';
  content = content.replace(/<!--[\s\S]*?-->/g, ' ');
  for (const element of DROPPED_ELEMENTS) {
    content = content.replace(new RegExp(`<${element}\\b[\\s\\S]*?<\\/${element}>`, 'gi'), ' ');
  }
  return content;
}

function pageTitle(html: string): string {
  return plainText(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '');
}

interface Section {
  heading: string;
  words: string[];
}

/** The page's text split at each h1 to h4, each section under its heading. */
function sections(html: string): Section[] {
  const marked = contentHtml(html).replace(
    /<h([1-4])\b[^>]*>([\s\S]*?)<\/h\1>/gi,
    (_match, _level: string, inner: string) => `\u0001${plainText(inner)}\u0002`
  );
  const result: Section[] = [{ heading: '', words: [] }];
  for (const part of marked.split('\u0001')) {
    const [heading, body] = part.includes('\u0002') ? part.split('\u0002', 2) : [null, part];
    // The heading stays in the text too: a merged chunk keeps every heading it spans.
    if (heading !== null) result.push({ heading, words: heading.split(' ').filter(Boolean) });
    const words = plainText(body).split(' ').filter(Boolean);
    result[result.length - 1].words.push(...words);
  }
  return result.filter((section) => section.words.length > 0);
}

/**
 * Sections merged until a chunk reaches MIN_CHUNK_WORDS, and any section longer
 * than MAX_CHUNK_WORDS cut into even pieces. A chunk keeps the heading it starts under.
 */
function chunkSections(list: Section[]): Section[] {
  const chunks: Section[] = [];
  let current: Section | null = null;
  const flush = () => {
    if (current && current.words.length > 0) chunks.push(current);
    current = null;
  };
  for (const section of list) {
    if (section.words.length > MAX_CHUNK_WORDS) {
      flush();
      const pieces = Math.ceil(section.words.length / MAX_CHUNK_WORDS);
      const size = Math.ceil(section.words.length / pieces);
      for (let start = 0; start < section.words.length; start += size) {
        chunks.push({ heading: section.heading, words: section.words.slice(start, start + size) });
      }
      continue;
    }
    if (current && current.words.length + section.words.length > MAX_CHUNK_WORDS) flush();
    current ??= { heading: section.heading, words: [] };
    current.words.push(...section.words);
    if (current.words.length >= MIN_CHUNK_WORDS) flush();
  }
  flush();
  return chunks.reduce<Section[]>((merged, chunk) => {
    const previous = merged[merged.length - 1];
    if (previous && chunk.words.length < MIN_TAIL_WORDS) previous.words.push(...chunk.words);
    else merged.push(chunk);
    return merged;
  }, []);
}

/** Chunks of one published page. */
export function chunkPage(page: CorpusPage): CorpusChunk[] {
  const title = pageTitle(page.html);
  return chunkSections(sections(page.html)).map((chunk, index) => {
    const text = chunk.words.join(' ');
    return {
      id: `${page.route}#${index + 1}`,
      route: page.route,
      title,
      heading: chunk.heading || title,
      text,
      sha256: createHash('sha256').update(text).digest('hex')
    };
  });
}

/**
 * The corpus for a release. Throws, listing every problem, when a chunk carries an
 * internal name: the release must not publish it, and the concierge must never quote it.
 */
export function buildCorpus(pages: readonly CorpusPage[]): ConciergeCorpus {
  const chunks = [...pages].sort((a, b) => a.route.localeCompare(b.route)).flatMap(chunkPage);
  const problems = chunks.flatMap((chunk) =>
    findForbiddenNames(`${chunk.title} ${chunk.heading} ${chunk.text}`).map(
      (name) => `  ${chunk.id}: internal name "${name}"`
    )
  );
  if (problems.length > 0) {
    throw new Error(
      `Concierge corpus contains internal names the public site must never print:\n${problems.join('\n')}`
    );
  }
  return { schemaVersion: CORPUS_SCHEMA_VERSION, chunks };
}

// Retrieval ------------------------------------------------------------------

const STOP_WORDS: ReadonlySet<string> = new Set(
  'a an and are as at be by can do does for from has have how i in is it its of on or our the their this to was we what when where which who why will with you your'.split(
    ' '
  )
);

/** Federal procurement terms a buyer uses for what the site says another way. */
const SYNONYMS: Readonly<Record<string, readonly string[]>> = {
  uei: ['uei', 'sam', 'entity'],
  sam: ['sam', 'uei', 'registration'],
  naics: ['naics', 'codes'],
  hubzone: ['hubzone', 'sba', 'certified'],
  rfp: ['rfp', 'proposal', 'solicitation'],
  rfi: ['rfi', 'sources', 'information'],
  teaming: ['teaming', 'partner', 'subcontract', 'prime'],
  team: ['teaming', 'partner'],
  sbir: ['sbir', 'sttr', 'research'],
  contact: ['contact', 'email'],
  clearance: ['clearance', 'public', 'trust']
};

export function tokenize(text: string): string[] {
  return (
    text
      .toLowerCase()
      .normalize('NFKD')
      .match(/[\p{L}\p{N}]+/gu) ?? []
  ).filter((token) => !STOP_WORDS.has(token));
}

const K1 = 1.2;
const B = 0.75;
const TITLE_BOOST = 2;
const HEADING_BOOST = 1.5;

export interface CorpusIndex {
  chunks: readonly CorpusChunk[];
  /** Field-weighted term frequency per chunk. */
  frequencies: Map<string, number>[];
  lengths: number[];
  averageLength: number;
  documentFrequency: Map<string, number>;
}

export function buildIndex(corpus: ConciergeCorpus): CorpusIndex {
  const frequencies = corpus.chunks.map((chunk) => {
    const weights = new Map<string, number>();
    const add = (text: string, weight: number) => {
      for (const token of tokenize(text)) weights.set(token, (weights.get(token) ?? 0) + weight);
    };
    add(chunk.text, 1);
    add(chunk.title, TITLE_BOOST);
    if (chunk.heading !== chunk.title) add(chunk.heading, HEADING_BOOST);
    return weights;
  });
  const lengths = frequencies.map((weights) => [...weights.values()].reduce((sum, value) => sum + value, 0));
  const documentFrequency = new Map<string, number>();
  for (const weights of frequencies) {
    for (const token of weights.keys()) documentFrequency.set(token, (documentFrequency.get(token) ?? 0) + 1);
  }
  const averageLength = lengths.reduce((sum, value) => sum + value, 0) / Math.max(lengths.length, 1);
  return { chunks: corpus.chunks, frequencies, lengths, averageLength, documentFrequency };
}

export interface SearchHit {
  chunk: CorpusChunk;
  score: number;
}

/** The best k chunks for a question, highest BM25 score first; none when nothing matches. */
export function search(index: CorpusIndex, question: string, k = 6): SearchHit[] {
  const terms = new Set(tokenize(question).flatMap((token) => [token, ...(SYNONYMS[token] ?? [])]));
  const total = index.chunks.length;
  const hits: SearchHit[] = [];
  index.frequencies.forEach((weights, position) => {
    let score = 0;
    for (const term of terms) {
      const frequency = weights.get(term);
      if (!frequency) continue;
      const documents = index.documentFrequency.get(term) ?? 0;
      const idf = Math.log(1 + (total - documents + 0.5) / (documents + 0.5));
      const norm = K1 * (1 - B + (B * index.lengths[position]) / index.averageLength);
      score += (idf * frequency * (K1 + 1)) / (frequency + norm);
    }
    if (score > 0) hits.push({ chunk: index.chunks[position], score });
  });
  return hits.sort((a, b) => b.score - a.score || a.chunk.id.localeCompare(b.chunk.id)).slice(0, k);
}
