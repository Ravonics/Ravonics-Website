#!/usr/bin/env node
// build-page-metrics.mjs — per-page creator/SEO metrics extractor for the visual sitemap.
//
// WHAT: for each of the 58 manifest pages (dist/sitemap/manifest.json), parse the
// SOURCE-repo HTML file and emit dist/sitemap/page-metrics.json:
//   { generatedAt, base, comment, pages: [{file,number,section,url,
//     layout, media, seo, keywords, a11y, rollup, rollupReasons}],
//     rollups: {red:[], amber:[]}, siteTerms: [], banners: [] }
// Join keys (file, number, section, url) mirror graph.json nodes; sectionOf() is the
// same grouping (top-level files group as "Top level", else first directory).
//
// WHEN TO RUN: after any capture regen (same flow as `npm run sitemap:graph`),
// before or together with `npm run routes:check` (`npm run metrics:build`).
//
// METHOD (zero-dep, regex-based, in the style of scripts/build-link-graph.mjs):
// - Zone-split on the <main id="content"> element with the SAME anchor pattern
//   build-link-graph uses: header = everything before its open tag (imgHero zone),
//   main = inside it (imgContent zone), footer = after its close tag. Pages with no
//   <main id="content"> (today: the two src/*.html PDF build sources) treat the
//   whole document as the header zone and report hasMainContent:false.
// - Title/description/canonical parsing follows the scripts/site-routes.mjs
//   approach (attribute-order tolerant alternates, so the content-first meta
//   layout used by all 56 live pages never false-flags as missing — the naive
//   name-first grep failure). Description values are quote-aware and tag-local
//   (the verbatim [^"']* class truncates apostrophe descriptions); presence
//   verdicts stay ledger-identical. Canonical gains an href-first fallback;
//   all live pages are currently rel-first.
// - REPORT, DON'T RE-GATE: this script never duplicates site-quality.mjs
//   pass/fail gates. It reports magnitudes + values (lengths, counts, texts) and
//   a purely informational rollup per page. Do NOT touch site-quality.mjs or the
//   viewer here (sibling tracks).
// - ROLLUP RULES (informational only): red = missing title/desc/canonical,
//   h1Count!=1, imgMissingAlt>0, orphanInputs>0; amber = titleLen>70 or <30,
//   descLen>320 or <120; src/* rows are "excluded" (PDF sources, never red);
//   twitterCount=0 is a site-wide banner only, never per-page red.
// - A11Y IS REPORT-ONLY, NEVER FAIL-GRADED: lang, landmark counts, skip-link
//   (+href check), input/label pairing, altLen<8 flagged as "review". Contrast,
//   focus order, keyboard traps and screen-reader quality are NOT statically
//   computable — stated in the output `comment` field, not inferred.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MANIFEST = path.join(ROOT, 'dist', 'sitemap', 'manifest.json');
const OUT = path.join(ROOT, 'dist', 'sitemap', 'page-metrics.json');

// Same anchor build-link-graph.mjs zones on (attribute-order tolerant by design).
const MAIN_OPEN_PATTERN = /<main\b[^>]*\bid\s*=\s*["']?content["']?[^>]*>/i;
const MAIN_CLOSE_PATTERN = /<\/main\s*>/i;
const HEADER_TAG_PATTERN = /<header\b[^>]*>/i;
const HEADER_CLASS_PATTERN = /\bclass\s*=\s*["']([^"']*)["']/i;
const SECTION_PATTERN = /<section\b([^>]*)>/gi;
const SUBHEADER_PATTERN = /\bid\s*=\s*["']subheader["']/i;
const IMG_PATTERN = /<img\b[^>]*>/gi;
const ALT_PATTERN = /\balt\s*=\s*(("[^"]*")|('[^']*')|([^\s>]+))/i;
const BGIMAGE_PATTERN = /\bdata-bgimage\s*=/gi;
// site-routes.mjs parsing approach (attribute-order tolerant two-alternate
// description match), upgraded to quote-aware tag-local values: the verbatim
// [^"']* value class truncates the two descriptions containing apostrophes
// (ai-ethics-defense, quantum-defense-optimization) to 7/10 chars. Presence
// verdicts are identical to the ledger (56 present, src/* missing); only the
// reported magnitudes become truthful.
const TITLE_PATTERN = /<title[^>]*>([\s\S]*?)<\/title>/i;
const DESC_PATTERNS = [
  /<meta[^>]*?\bname\s*=\s*"description"[^>]*?\bcontent\s*=\s*"([^"]*)"/i,
  /<meta[^>]*?\bcontent\s*=\s*"([^"]*)"[^>]*?\bname\s*=\s*"description"/i,
  /<meta[^>]*?\bname\s*=\s*'description'[^>]*?\bcontent\s*=\s*'([^']*)'/i,
  /<meta[^>]*?\bcontent\s*=\s*'([^']*)'[^>]*?\bname\s*=\s*'description'/i
];
const CANONICAL_REL_FIRST = /<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']*)["']/i;
const CANONICAL_HREF_FIRST = /<link[^>]+href=["']([^"']*)["'][^>]+rel=["']canonical["']/i;
// Keywords use the same two-alternate (either attribute order) shape, but each
// alternate is pinned to double- or single-quoted values and stays tag-local
// ([^>]*? between attributes, [^"]*/[^']* for the value) so the match can never
// span across tags the way a backreferenced [\s\S]*? can.
const KEYWORDS_PATTERNS = [
  /<meta[^>]*?\bname\s*=\s*"keywords"[^>]*?\bcontent\s*=\s*"([^"]*)"/i,
  /<meta[^>]*?\bcontent\s*=\s*"([^"]*)"[^>]*?\bname\s*=\s*"keywords"/i,
  /<meta[^>]*?\bname\s*=\s*'keywords'[^>]*?\bcontent\s*=\s*'([^']*)'/i,
  /<meta[^>]*?\bcontent\s*=\s*'([^']*)'[^>]*?\bname\s*=\s*'keywords'/i
];
const H1_PATTERN = /<h1\b[^>]*>([\s\S]*?)<\/h1\s*>/gi;
const H2_PATTERN = /<h2\b[^>]*>([\s\S]*?)<\/h2\s*>/gi;
const OG_PATTERN = /<meta\b[^>]*\bproperty\s*=\s*["']og:[^"']+["'][^>]*>/gi;
const TWITTER_PATTERN = /<meta\b[^>]*\bname\s*=\s*["']twitter:[^"']+["'][^>]*>/gi;
// Template quirk: all 56 live pages declare their Twitter Card tags as
// property="twitter:*" (non-standard) instead of name="twitter:*", so the
// standard twitterCount is 0 site-wide while twitterPropertyCount is 5/page.
const TWITTER_PROP_PATTERN = /<meta\b[^>]*\bproperty\s*=\s*["']twitter:[^"']+["'][^>]*>/gi;
const JSONLD_PATTERN =
  /<script\b[^>]*\btype\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script\s*>/gi;
const AT_TYPE_PATTERN = /"@type"\s*:\s*"([^"]+)"/g;
const LANDMARK_PATTERNS = {
  main: /<main\b/gi,
  nav: /<nav\b/gi,
  header: /<header\b/gi,
  footer: /<footer\b/gi
};
const LANG_PATTERN = /<html\b[^>]*\blang\s*=\s*["']([^"']+)["']/i;
const LABEL_PATTERN = /<label\b([^>]*)>([\s\S]*?)<\/label\s*>/gi;
const LABEL_FOR_PATTERN = /\bfor\s*=\s*["']([^"']+)["']/i;
const INPUT_PATTERN = /<input\b[^>]*>/gi;
const TEXTAREA_PATTERN = /<textarea\b[^>]*>/gi;
const SELECT_PATTERN = /<select\b[^>]*>/gi;
const INPUT_TYPE_PATTERN = /\btype\s*=\s*["']?([^"'\s>]+)["']?/i;
const INPUT_ID_PATTERN = /\bid\s*=\s*["']([^"']+)["']/i;
const HONEYPOT_TABINDEX = /\btabindex\s*=\s*["']-1["']/i;
// Input types that never need a visible label association.
const UNLABELLED_INPUT_TYPES = new Set(['hidden', 'submit', 'button', 'reset', 'image']);
const CANONICAL_OK_PATTERN = /^https:\/\/ravonics\.com(?:\/|$)/;
const WORD_PATTERN = /[a-z]{2,}/g;
// ~40-word inline stopword list for h1/h2 + main-body top-term tables.
const STOPWORDS = new Set(
  'a,an,the,and,or,of,to,in,for,on,with,as,by,at,from,into,is,are,was,were,be,been,being,it,its,this,that,these,those,we,our,you,your,they,their,them,he,she,his,her,not,will,can,all,more,than,also,such'.split(
    ','
  )
);
const SITE_TERMS_CAP = 40;
const MAIN_TOP_CAP = 10;
const H1H2_TOP_CAP = 10;

// Section grouping mirrors sectionOf() in build-link-graph.mjs and
// dist/sitemap/index.html: top-level files group as "Top level".
function sectionOf(file) {
  const slash = file.indexOf('/');
  return slash === -1 ? 'Top level' : file.slice(0, slash);
}

// Page-template taxonomy (evidence-derived, report-only): the old Layout
// column read headerVariant, which 55 of 58 pages share, so every row looked
// identical. These rules key off main-zone structure sampled across all 58
// manifest pages, ordered most-specific first so form, table, and article
// markers beat raw section and image counts. Names describe the template
// family honestly (hero-led detail vs longform article vs ledgers), never a
// quality verdict. Thresholds cite the observed clusters: booking inputs=25
// (next busiest 6), doing-business tables=2 (next 1), article pages carry
// <article> with grids=5, gallery holds 12 content images with h2=0,
// capabilities pair h2=18-20 with 2 sections, index alone reaches 10+.
function templateOf(signals) {
  const { hasMain, sections, forms, inputs, tables, articles, imgs, h2, grids, words } = signals;
  if (!hasMain) return 'pdf-source';
  if (sections >= 8) return 'home-showcase';
  if (inputs >= 10) return 'form-intake';
  if (tables >= 2) return 'data-reference';
  if (forms >= 1) return 'form-contact';
  if (articles >= 1) return 'article';
  if (imgs >= 10 && h2 === 0) return 'gallery-led';
  if (sections === 3 && h2 >= 4 && h2 <= 8 && imgs >= 4) return 'listing-index';
  if (h2 >= 15 && sections === 2) return 'capability-detail';
  if (imgs >= 4 && h2 >= 6 && h2 <= 10 && grids >= 10) return 'service-detail';
  if (sections === 4 && h2 <= 4) return 'company-profile';
  if (sections >= 5) return 'section-hub';
  if (imgs === 0 && words >= 800) return 'legal-longform';
  if (imgs === 0) return 'text-led';
  return 'standard';
}

function first(html, expression) {
  return html.match(expression)?.[1]?.trim() || '';
}

function firstOf(html, expressions) {
  for (const expression of expressions) {
    const value = first(html, expression);
    if (value) return value;
  }
  return '';
}

function stripTags(value) {
  return value
    .replace(/<script\b[\s\S]*?<\/script\s*>/gi, ' ')
    .replace(/<style\b[\s\S]*?<\/style\s*>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'");
}

function tokensOf(text) {
  return text.toLowerCase().match(WORD_PATTERN) || [];
}

function topTerms(words, cap) {
  const counts = new Map();
  for (const word of words) {
    if (STOPWORDS.has(word)) continue;
    counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([term, count]) => ({ term, count }))
    .sort((a, b) => (b.count === a.count ? (a.term < b.term ? -1 : 1) : b.count - a.count))
    .slice(0, cap);
}

function collectJsonLdTypes(html) {
  const types = new Set();
  for (const match of html.matchAll(JSONLD_PATTERN)) {
    const block = match[1].trim();
    let parsed = null;
    try {
      parsed = JSON.parse(block);
    } catch {
      parsed = null;
    }
    if (parsed) {
      const walk = (node) => {
        if (Array.isArray(node)) {
          node.forEach(walk);
          return;
        }
        if (node && typeof node === 'object') {
          if (typeof node['@type'] === 'string') types.add(node['@type']);
          else if (Array.isArray(node['@type'])) {
            for (const entry of node['@type']) if (typeof entry === 'string') types.add(entry);
          }
          for (const value of Object.values(node)) walk(value);
        }
      };
      walk(parsed);
    } else {
      // Unparseable block: fall back to raw @type mentions rather than dropping it.
      for (const typeMatch of block.matchAll(AT_TYPE_PATTERN)) types.add(typeMatch[1]);
    }
  }
  return [...types].sort();
}

function headerVariantOf(html) {
  const tag = html.match(HEADER_TAG_PATTERN)?.[0];
  if (!tag) return 'none';
  const classes = tag.match(HEADER_CLASS_PATTERN)?.[1] || '';
  if (/\brv-site-header\b/.test(classes)) return 'rv-site-header';
  if (/\bheader-static\b/.test(classes)) return 'header-static';
  return 'header-other';
}

function splitZones(html) {
  const openMatch = html.match(MAIN_OPEN_PATTERN);
  if (!openMatch) return { headerHtml: html, mainHtml: '', footerHtml: '', hasMain: false };
  const headerHtml = html.slice(0, openMatch.index);
  const afterOpen = html.slice(openMatch.index + openMatch[0].length);
  const closeMatch = afterOpen.match(MAIN_CLOSE_PATTERN);
  if (!closeMatch) return { headerHtml, mainHtml: afterOpen, footerHtml: '', hasMain: true };
  return {
    headerHtml,
    mainHtml: afterOpen.slice(0, closeMatch.index),
    footerHtml: afterOpen.slice(closeMatch.index + closeMatch[0].length),
    hasMain: true
  };
}

function altOf(imgTag) {
  const match = imgTag.match(ALT_PATTERN);
  if (!match) return { missing: true, empty: false, length: 0, value: null };
  let value = match[1];
  if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
    value = value.slice(1, -1);
  }
  const trimmed = value.trim();
  return { missing: false, empty: trimmed === '', length: trimmed.length, value: trimmed };
}

function imgStats(zoneHtml) {
  const tags = zoneHtml.match(IMG_PATTERN) || [];
  let missing = 0;
  let empty = 0;
  const shortReview = [];
  for (const tag of tags) {
    const alt = altOf(tag);
    if (alt.missing) missing += 1;
    else if (alt.empty) empty += 1;
    else if (alt.length < 8) {
      const src = tag.match(/\bsrc\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/i)?.[1] || '(no src)';
      shortReview.push({ src: src.slice(0, 120), alt: alt.value.slice(0, 120), len: alt.length });
    }
  }
  return { total: tags.length, missing, empty, shortReview };
}

function labelInfo(html) {
  const fors = new Set();
  const spans = [];
  for (const match of html.matchAll(LABEL_PATTERN)) {
    const forValue = match[1].match(LABEL_FOR_PATTERN)?.[1];
    if (forValue) fors.add(forValue);
    spans.push([match.index, match.index + match[0].length]);
  }
  return { fors, spans };
}

function formStats(html) {
  const inputs = html.match(INPUT_PATTERN) || [];
  const labels = (html.match(/<label\b/gi) || []).length;
  const textareas = (html.match(TEXTAREA_PATTERN) || []).length;
  const selects = (html.match(SELECT_PATTERN) || []).length;
  const { fors, spans } = labelInfo(html);
  const candidates = [];
  const pushCandidate = (pattern, tagName) => {
    for (const match of html.matchAll(pattern)) {
      const tag = match[0];
      if (tagName === 'input') {
        const type = (tag.match(INPUT_TYPE_PATTERN)?.[1] || 'text').toLowerCase();
        if (UNLABELLED_INPUT_TYPES.has(type)) continue;
        // Site honeypot convention (e.g. name=company_website, tabindex=-1):
        // intentionally unlabeled, never fail-grade it as an orphan.
        if (HONEYPOT_TABINDEX.test(tag) && !INPUT_ID_PATTERN.test(tag)) continue;
      }
      candidates.push({ tag: tagName, id: tag.match(INPUT_ID_PATTERN)?.[1] || null, index: match.index });
    }
  };
  pushCandidate(INPUT_PATTERN, 'input');
  pushCandidate(TEXTAREA_PATTERN, 'textarea');
  pushCandidate(SELECT_PATTERN, 'select');
  const orphanIds = [];
  for (const candidate of candidates) {
    if (candidate.id && fors.has(candidate.id)) continue;
    const wrapped = spans.some(([start, end]) => candidate.index > start && candidate.index < end);
    if (wrapped) continue;
    orphanIds.push(candidate.id || `(no-id ${candidate.tag}@${candidate.index})`);
  }
  // Non-hidden inputs mirror the headline count; labelables drive orphan pairing.
  const visibleInputs = inputs.filter((tag) => {
    const type = (tag.match(INPUT_TYPE_PATTERN)?.[1] || 'text').toLowerCase();
    return type !== 'hidden';
  });
  return {
    inputs: visibleInputs.length,
    labels,
    textareas,
    selects,
    orphanInputs: orphanIds.length,
    orphanIds: orphanIds.slice(0, 20)
  };
}

function skipLinkInfo(html) {
  for (const match of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a\s*>/gi)) {
    const attrs = match[1];
    const text = stripTags(match[2]).trim();
    const href = attrs.match(/\bhref\s*=\s*["']([^"']*)["']/i)?.[1] || '';
    const marked = /\bskip-link\b/i.test(attrs) || /^skip\b/i.test(text);
    if (marked) return { skipLink: true, skipHref: href, skipHrefOk: href === '#content' };
  }
  return { skipLink: false, skipHref: '', skipHrefOk: false };
}

const manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
const base = new URL(manifest[0].url).origin;

// First pass: per-page magnitudes + values (titleDup resolved in a second pass).
const pages = manifest.map((entry) => {
  const sourcePath = path.join(ROOT, entry.file);
  const html = fs.existsSync(sourcePath) ? fs.readFileSync(sourcePath, 'utf8') : '';
  const { headerHtml, mainHtml, footerHtml, hasMain } = splitZones(html);
  const heroStats = imgStats(headerHtml);
  const contentStats = imgStats(mainHtml);
  const footerStats = imgStats(hasMain ? footerHtml : '');
  const totalMissing = heroStats.missing + contentStats.missing + footerStats.missing;
  const totalEmpty = heroStats.empty + contentStats.empty + footerStats.empty;

  const title = first(html, TITLE_PATTERN);
  const description = firstOf(html, DESC_PATTERNS);
  const canonical = first(html, CANONICAL_REL_FIRST) || first(html, CANONICAL_HREF_FIRST);
  const h1Texts = [...html.matchAll(H1_PATTERN)].map((match) => stripTags(match[1]).trim()).filter(Boolean);
  const h1Count = (html.match(/<h1\b/gi) || []).length;
  const h2Texts = [...html.matchAll(H2_PATTERN)].map((match) => stripTags(match[1]).trim()).filter(Boolean);
  const keywordsContent = firstOf(html, KEYWORDS_PATTERNS);
  const metaTerms = keywordsContent
    .split(',')
    .map((term) => term.trim())
    .filter(Boolean);
  const mainText = stripTags(mainHtml);
  const mainTokens = tokensOf(mainText);
  const mainTop = topTerms(mainTokens, MAIN_TOP_CAP);
  const h1h2Top = topTerms(tokensOf(stripTags([...h1Texts, ...h2Texts].join(' '))), H1H2_TOP_CAP);
  // Main-zone structural signals for the template taxonomy (whole-document
  // counts would mix footer chrome such as the six footer h2s into every
  // page, so the taxonomy zones exactly like the media splits above).
  const mainSections = (mainHtml.match(/<section\b/gi) || []).length;
  const mainForms = (mainHtml.match(/<form\b/gi) || []).length;
  const mainInputs = (mainHtml.match(INPUT_PATTERN) || []).length;
  const mainTables = (mainHtml.match(/<table\b/gi) || []).length;
  const mainArticles = (mainHtml.match(/<article\b/gi) || []).length;
  const mainGrids = (mainHtml.match(/\bcol-(?:lg|md|sm|xl)-/gi) || []).length;
  const mainH2 = (mainHtml.match(/<h2\b/gi) || []).length;
  const template = templateOf({
    hasMain,
    sections: mainSections,
    forms: mainForms,
    inputs: mainInputs,
    tables: mainTables,
    articles: mainArticles,
    imgs: contentStats.total,
    h2: mainH2,
    grids: mainGrids,
    words: mainTokens.length
  });

  const sectionAttrs = [...html.matchAll(SECTION_PATTERN)].map((match) => match[1]);
  const sectionClasses = [
    ...new Set(
      sectionAttrs.map((attrs) => attrs.match(/\bclass\s*=\s*["']([^"']*)["']/i)?.[1]?.trim()).filter(Boolean)
    )
  ].sort();

  const forms = formStats(html);
  const skip = skipLinkInfo(html);
  const landmarks = {};
  for (const [name, pattern] of Object.entries(LANDMARK_PATTERNS)) {
    landmarks[name] = html.match(pattern)?.length || 0;
  }

  return {
    file: entry.file,
    number: entry.number,
    section: sectionOf(entry.file),
    url: entry.url,
    ...(entry.redirect ? { redirect: entry.redirect } : {}),
    layout: {
      template,
      headerVariant: headerVariantOf(html),
      hasMainContent: hasMain,
      sectionCount: sectionAttrs.length,
      sectionClasses,
      subheader: SUBHEADER_PATTERN.test(html)
    },
    media: {
      imgTotal: heroStats.total + contentStats.total + footerStats.total,
      imgHero: heroStats.total,
      imgContent: contentStats.total,
      imgFooter: footerStats.total,
      imgMissingAlt: totalMissing,
      imgEmptyAlt: totalEmpty,
      bgimageCount: html.match(BGIMAGE_PATTERN)?.length || 0,
      shotW: entry.w ?? null,
      shotH: entry.h ?? null,
      thumb: entry.thumb ?? null
    },
    seo: {
      title,
      titleLen: title.length,
      titleDup: false, // resolved in the second pass below
      descLen: description.length,
      descMissing: description === '',
      canonical,
      canonicalOk: canonical !== '' && CANONICAL_OK_PATTERN.test(canonical),
      h1: h1Texts[0] || '',
      h1Count,
      h2Count: (html.match(/<h2\b/gi) || []).length,
      h2Texts,
      keywords: metaTerms,
      ogCount: html.match(OG_PATTERN)?.length || 0,
      twitterCount: html.match(TWITTER_PATTERN)?.length || 0,
      twitterPropertyCount: html.match(TWITTER_PROP_PATTERN)?.length || 0,
      jsonldCount: [...html.matchAll(JSONLD_PATTERN)].length,
      jsonldTypes: collectJsonLdTypes(html),
      wordCountMain: mainTokens.length
    },
    keywords: {
      meta: metaTerms,
      h1h2Top,
      mainWords: mainTokens.length,
      mainTop
    },
    a11y: {
      lang: html.match(LANG_PATTERN)?.[1] || '',
      landmarks,
      ...skip,
      inputs: forms.inputs,
      labels: forms.labels,
      textareas: forms.textareas,
      selects: forms.selects,
      orphanInputs: forms.orphanInputs,
      orphanIds: forms.orphanIds,
      altShortReview: [...heroStats.shortReview, ...contentStats.shortReview, ...footerStats.shortReview]
    },
    _mainTokens: mainTokens.filter((word) => !STOPWORDS.has(word)),
    rollup: 'ok',
    rollupReasons: []
  };
});

// Second pass: duplicate titles + informational rollups.
const titleCounts = new Map();
for (const page of pages) titleCounts.set(page.seo.title, (titleCounts.get(page.seo.title) ?? 0) + 1);
const red = [];
const amber = [];
for (const page of pages) {
  page.seo.titleDup = (titleCounts.get(page.seo.title) ?? 0) > 1;
  if (page.file.startsWith('src/')) {
    page.rollup = 'excluded';
    page.rollupReasons.push('pdf-source-excluded');
    delete page._mainTokens;
    continue;
  }
  const reasons = page.rollupReasons;
  if (!page.seo.title) reasons.push('red:missing-title');
  if (page.seo.descMissing) reasons.push('red:missing-description');
  if (!page.seo.canonical) reasons.push('red:missing-canonical');
  if (page.seo.h1Count !== 1) reasons.push(`red:h1Count=${page.seo.h1Count}`);
  if (page.media.imgMissingAlt > 0) reasons.push(`red:imgMissingAlt=${page.media.imgMissingAlt}`);
  if (page.a11y.orphanInputs > 0) reasons.push(`red:orphanInputs=${page.a11y.orphanInputs}`);
  if (reasons.length > 0) {
    page.rollup = 'red';
    red.push(page.file);
    delete page._mainTokens;
    continue;
  }
  if (page.seo.titleLen > 70 || page.seo.titleLen < 30) reasons.push(`amber:titleLen=${page.seo.titleLen}`);
  if (page.seo.descLen > 320 || page.seo.descLen < 120) reasons.push(`amber:descLen=${page.seo.descLen}`);
  if (reasons.length > 0) {
    page.rollup = 'amber';
    amber.push(page.file);
  }
  delete page._mainTokens;
}

// Global siteTerms frequency table: the cannibalization centerpiece — every
// filtered main-body term ranked by total uses, with the count of pages using it.
const termTotals = new Map();
for (const entry of manifest) {
  const page = pages.find((candidate) => candidate.file === entry.file);
  if (!page || page.rollup === 'excluded') continue;
  const sourcePath = path.join(ROOT, entry.file);
  if (!fs.existsSync(sourcePath)) continue;
  const { mainHtml } = splitZones(fs.readFileSync(sourcePath, 'utf8'));
  const seen = new Set();
  for (const word of tokensOf(stripTags(mainHtml))) {
    if (STOPWORDS.has(word)) continue;
    let record = termTotals.get(word);
    if (!record) {
      record = { term: word, count: 0, pages: 0 };
      termTotals.set(word, record);
    }
    record.count += 1;
    if (!seen.has(word)) {
      seen.add(word);
      record.pages += 1;
    }
  }
}
const siteTerms = [...termTotals.values()]
  .sort((a, b) => (b.count === a.count ? (a.term < b.term ? -1 : 1) : b.count - a.count))
  .slice(0, SITE_TERMS_CAP);

// twitterCount=0 is a site-wide banner only, never a per-page red. The template
// declares Twitter Card tags as property="twitter:*" (counted separately).
const twitterPages = pages.filter((page) => page.seo.twitterCount > 0).length;
const twitterPropPages = pages.filter((page) => page.seo.twitterPropertyCount > 0).length;
const banners = [];
if (twitterPages === 0) {
  banners.push(`twitterCount=0 on all ${pages.length} pages (site-wide banner only, never per-page red)`);
}
if (twitterPropPages > 0) {
  banners.push(
    `template quirk: ${twitterPropPages} pages carry property="twitter:*" tags (non-standard ` +
      `attribute) instead of name="twitter:*"; see twitterPropertyCount`
  );
}

const output = {
  generatedAt: new Date().toISOString(),
  base,
  comment:
    'LIMITS (a11y is report-only, never fail-graded): contrast ratios, focus order, ' +
    'keyboard traps, and screen-reader quality are NOT statically computable from HTML ' +
    'and are intentionally absent. altShortReview flags alt text shorter than 8 ' +
    'characters as "review", not failure. Rollups are informational magnitudes for ' +
    'creator/SEO triage, not site-quality.mjs gates.',
  pages,
  rollups: { red: red.sort(), amber: amber.sort() },
  siteTerms,
  banners
};
fs.writeFileSync(OUT, `${JSON.stringify(output, null, 2)}\n`);

// Sanity summary (expected: header-static=55 rv-site-header=1 none=2,
// imgMissingAlt=0 site-wide, title dups=0, twitter 0/58).
const variantCounts = {};
const templateCounts = {};
for (const page of pages) {
  variantCounts[page.layout.headerVariant] = (variantCounts[page.layout.headerVariant] ?? 0) + 1;
  templateCounts[page.layout.template] = (templateCounts[page.layout.template] ?? 0) + 1;
}
const missingAltSiteWide = pages.reduce((sum, page) => sum + page.media.imgMissingAlt, 0);
const emptyAltSiteWide = pages.reduce((sum, page) => sum + page.media.imgEmptyAlt, 0);
const dupTitles = [...titleCounts.entries()].filter(([, count]) => count > 1);
const excluded = pages.filter((page) => page.rollup === 'excluded').length;
console.log(`Page metrics: ${pages.length} pages -> ${OUT}`);
console.log(
  `headerVariants: ${Object.entries(variantCounts)
    .map(([variant, count]) => `${variant}=${count}`)
    .join(' ')}`
);
console.log(
  `templates: ${Object.entries(templateCounts)
    .sort((a, b) => b[1] - a[1])
    .map(([template, count]) => `${template}=${count}`)
    .join(' ')}`
);
console.log(`imgMissingAlt site-wide: ${missingAltSiteWide} (empty: ${emptyAltSiteWide})`);
console.log(`title dups: ${dupTitles.length}${dupTitles.map(([title]) => ` [${title}]`).join('')}`);
console.log(`twitter pages with tags: ${twitterPages}/${pages.length}`);
console.log(`rollups: red=${red.length} amber=${amber.length} excluded=${excluded}`);
if (red.length > 0) console.log(`red pages: ${[...red].sort().join(', ')}`);
console.log(
  `siteTerms top 10: ${siteTerms
    .slice(0, 10)
    .map((row) => `${row.term} (${row.count}/${row.pages}p)`)
    .join(', ')}`
);
