#!/usr/bin/env node
// build-link-graph.mjs — extract the content+chrome link graph for the visual sitemap.
//
// WHAT: for each of the 58 manifest pages (dist/sitemap/manifest.json), parse the
// SOURCE-repo HTML file and extract <a href> targets in THREE zones — header
// (markup before <main id="content">), main (inside it), footer (after </main>) —
// then emit dist/sitemap/graph.json:
//   { generatedAt, base, nodes: [{file,url,title,section,number[,redirect][,captured]}],
//     edges: [[fromFile,toFile]],
//     zones: { content: [[fromFile,toFile]], chrome: [[fromFile,toFile]] },
//     cta: [{target, inContent, inChrome}] }
// Edge/node keys are manifest `file` paths (numbers shift on regen, files don't).
// `edges` is the content-zone set (identical to zones.content): the same
// content-topology shape the viewer has always rendered, so the existing network
// view keeps working. `zones.chrome` is header+footer combined (deduped per
// from/to pair). `cta` ranks every node with indegree>0 by total distinct-source
// indegree (inContent+inChrome desc, filename asc) so the topology view can track
// chrome-driven CTAs (e.g. contact.html is linked from ~56 chromes but only one
// <main>). The viewer (a sibling track) reads zones/cta at render time.
//
// WHEN TO RUN: after any capture regen (scripts/qa-screenshots.mjs flow, which
// rewrites manifest.json), before or together with `npm run routes:generate`
// (`npm run sitemap:graph`, then `npm run routes:check` must stay green).
//
// REGEN-OWNERSHIP WARNING: NEVER re-run the global sitemap skill generator
// against this repo's dist/sitemap — it would wipe the hand-evolved viewer
// (index.html, grid.html, LIVE_URL table, section grouping). Capture new pages
// via the qa-screenshots flow and hand-maintain the viewer.
//
// METHOD (zero-dep, regex-based, in the style of scripts/site-quality.mjs):
// - Zone-split on the <main id="content"> element: header = everything before its
//   open tag, footer = everything after its close tag. Never scope by header
//   class — header markup varies across pages.
// - Normalize: resolve document-relative hrefs against the page's directory AND
//   root-absolute hrefs (/contact.html) against the site root; strip ?query and
//   #fragment. Drop external/protocol (http:, mailto:, //), bare-# links,
//   directory routes (/, /sitemap/), and asset links (.png/.pdf/.css/...).
//   Drop self-links (covers both contact.html and /contact.html on contact.html).
// - Node set: the 58 manifest pages stay full nodes. Uncaptured-but-linked
//   CTA-relevant targets (Astro routes with no pre-build .html: briefs/*,
//   reports*, insights*, topics*, authors.html, methodology.html) become
//   `captured:false` leaf nodes — but ONLY when referenced by >=1 edge, never
//   orphans. Title falls back to the file path: the live route title is unknown
//   pre-build and must not be invented; the viewer owns relabelling.
// - LEAF CAP: at most ~20 leaf targets are kept (top 20 by total distinct-source
//   indegree); any beyond that are excluded from nodes AND all edge sets (every
//   edge endpoint must resolve to a node — the viewer indexes edges by node) and
//   reported on stdout. 2026-09-08 run: 15 leaf candidates, cap not triggered.
//   Dropped-by-cap targets are dynamic per run, so they are logged, not listed here.
// - Pages with no <main id="content"> (today: the two src/*.html PDF build
//   sources) become zero-outdegree nodes. Do NOT invent URL mappings for them —
//   the viewer owns the LIVE_URL table.
// - Manifest `redirect` entries, if any reappear, pass through onto the node.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MANIFEST = path.join(ROOT, 'dist', 'sitemap', 'manifest.json');
const OUT = path.join(ROOT, 'dist', 'sitemap', 'graph.json');

const MAIN_OPEN_PATTERN = /<main\b[^>]*\bid\s*=\s*["']?content["']?[^>]*>/i;
const MAIN_CLOSE_PATTERN = /<\/main\s*>/i;
const HREF_PATTERN = /<a\b[^>]*?\bhref\s*=\s*["']([^"']+)["']/gi;
const PROTOCOL_PATTERN = /^(?:[a-zA-Z][a-zA-Z0-9+.-]*:|\/\/|#)/;
const ASSET_PATTERN =
  /\.(?:png|jpe?g|webp|avif|gif|svg|ico|css|js|mjs|pdf|xml|json|txt|woff2?|ttf|eot|otf|mp4|webm|map)$/i;
// Uncaptured-but-linked CTA families (Astro routes with no pre-build .html).
// articles/topics taxonomy lives here too: topics/*.html + insights/flagships/*.
const CTA_FAMILY_PATTERN =
  /^(?:briefs\/|reports(?:\.html|\/)|insights(?:\.html|\/|$)|topics(?:\.html|\/)|authors\.html|methodology\.html)/;
const LEAF_CAP = 20;

// Section grouping mirrors sectionOf() in dist/sitemap/index.html: top-level
// files group as "Top level", everything else groups by first directory.
function sectionOf(file) {
  const slash = file.indexOf('/');
  return slash === -1 ? 'Top level' : file.slice(0, slash);
}

// Resolve one href to a site file key, or null when the link is out of scope.
// knownFiles gates manifest targets; CTA-family misses are returned as
// leaf-candidates (caller promotes them to captured:false nodes only if edged).
function normalizeHref(href, fromFile, knownFiles) {
  const raw = href.trim();
  if (!raw || PROTOCOL_PATTERN.test(raw)) return null;
  const clean = raw.split(/[?#]/, 1)[0].trim();
  if (!clean) return null;
  if (ASSET_PATTERN.test(clean)) return null;
  let resolved;
  if (clean.startsWith('/')) {
    resolved = clean.replace(/^\/+/, '');
    if (!resolved || resolved.endsWith('/')) return null; // directory route, no file key
  } else {
    const dir = path.posix.dirname(fromFile);
    resolved = path.posix.normalize(dir === '.' ? clean : `${dir}/${clean}`);
  }
  if (resolved === fromFile) return null; // self-link (relative or root-absolute)
  if (knownFiles.has(resolved)) return { file: resolved, leaf: false };
  if (!resolved.startsWith('.') && clean.endsWith('.html') && CTA_FAMILY_PATTERN.test(resolved)) {
    return { file: resolved, leaf: true };
  }
  return null;
}

function addEdge(edgeSets, zone, from, to) {
  let perTarget = edgeSets[zone].get(to);
  if (!perTarget) {
    perTarget = new Map();
    edgeSets[zone].set(to, perTarget);
  }
  if (!perTarget.has(from)) perTarget.set(from, from);
}

const manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
const knownFiles = new Set(manifest.map((entry) => entry.file));
const base = new URL(manifest[0].url).origin;

// Per-zone link index: zone -> target file -> Map(fromFile -> fromFile).
// Content edges mirror the historic `edges` output (deduped from/to pairs).
const edgeSets = { content: new Map(), header: new Map(), footer: new Map() };
const dirRoutesSkipped = new Map(); // directory href (e.g. /sitemap/) -> occurrence count

for (const entry of manifest) {
  const sourcePath = path.join(ROOT, entry.file);
  if (!fs.existsSync(sourcePath)) {
    console.warn(`warning: source missing, zero-outdegree node: ${entry.file}`);
    continue;
  }
  const html = fs.readFileSync(sourcePath, 'utf8');
  const openMatch = html.match(MAIN_OPEN_PATTERN);
  if (!openMatch) continue; // e.g. src/*.html PDF sources: node with no out-edges
  const headerHtml = html.slice(0, openMatch.index);
  const afterOpen = html.slice(openMatch.index + openMatch[0].length);
  const closeMatch = afterOpen.match(MAIN_CLOSE_PATTERN);
  const mainHtml = closeMatch ? afterOpen.slice(0, closeMatch.index) : afterOpen;
  const footerHtml = closeMatch ? afterOpen.slice(closeMatch.index + closeMatch[0].length) : '';
  for (const [zone, zoneHtml] of [
    ['header', headerHtml],
    ['content', mainHtml],
    ['footer', footerHtml]
  ]) {
    for (const match of zoneHtml.matchAll(HREF_PATTERN)) {
      const target = normalizeHref(match[1], entry.file, knownFiles);
      if (!target) {
        const raw = match[1].trim();
        const clean = raw.split(/[?#]/, 1)[0].trim();
        if (clean.startsWith('/') && !ASSET_PATTERN.test(clean)) {
          const key = clean.endsWith('/') || clean === '/' ? clean : null;
          if (key) dirRoutesSkipped.set(key, (dirRoutesSkipped.get(key) ?? 0) + 1);
        }
        continue;
      }
      addEdge(edgeSets, zone, entry.file, target.file);
    }
  }
}

// Promote leaf candidates to nodes only when actually referenced (no orphans),
// capped at LEAF_CAP by total distinct-source indegree.
const leafIndegree = new Map(); // file -> { content: Set, chrome: Set }
for (const zone of ['content', 'header', 'footer']) {
  for (const [target, sources] of edgeSets[zone]) {
    if (knownFiles.has(target)) continue;
    let rec = leafIndegree.get(target);
    if (!rec) {
      rec = { content: new Set(), chrome: new Set() };
      leafIndegree.set(target, rec);
    }
    const bucket = zone === 'content' ? rec.content : rec.chrome;
    for (const from of sources.keys()) bucket.add(from);
  }
}
const rankedLeaves = [...leafIndegree.entries()]
  .map(([file, rec]) => ({ file, total: rec.content.size + rec.chrome.size }))
  .sort((a, b) => (b.total === a.total ? (a.file < b.file ? -1 : 1) : b.total - a.total));
const keptLeaves = rankedLeaves.slice(0, LEAF_CAP).map((leaf) => leaf.file);
const droppedLeaves = rankedLeaves.slice(LEAF_CAP);
for (const dropped of droppedLeaves) {
  for (const zone of ['content', 'header', 'footer']) edgeSets[zone].delete(dropped.file);
}

function pairsOf(zoneMap) {
  const pairs = [];
  for (const [target, sources] of zoneMap) {
    for (const from of sources.keys()) pairs.push([from, target]);
  }
  pairs.sort((a, b) => (a[0] === b[0] ? (a[1] < b[1] ? -1 : 1) : a[0] < b[0] ? -1 : 1));
  return pairs;
}

const contentPairs = pairsOf(edgeSets.content);
const chromeMap = new Map(); // target -> Map(from -> from): header+footer combined
for (const zone of ['header', 'footer']) {
  for (const [target, sources] of edgeSets[zone]) {
    let into = chromeMap.get(target);
    if (!into) {
      into = new Map();
      chromeMap.set(target, into);
    }
    for (const from of sources.keys()) into.set(from, from);
  }
}
const chromePairs = pairsOf(chromeMap);

// cta ranking over ALL nodes with indegree>0 (manifest + kept leaves).
const ctaByTarget = new Map(); // target -> { inContent: Set, inChrome: Set }
function tally(map, bucket) {
  for (const [target, sources] of map) {
    let rec = ctaByTarget.get(target);
    if (!rec) {
      rec = { inContent: new Set(), inChrome: new Set() };
      ctaByTarget.set(target, rec);
    }
    for (const from of sources.keys()) rec[bucket].add(from);
  }
}
tally(edgeSets.content, 'inContent');
tally(chromeMap, 'inChrome');
const cta = [...ctaByTarget.entries()]
  .map(([target, rec]) => ({ target, inContent: rec.inContent.size, inChrome: rec.inChrome.size }))
  .sort((a, b) =>
    b.inContent + b.inChrome === a.inContent + a.inChrome
      ? a.target < b.target
        ? -1
        : 1
      : b.inContent + b.inChrome - (a.inContent + a.inChrome)
  );

const nodes = manifest.map((entry) => {
  const node = {
    file: entry.file,
    url: entry.url,
    title: entry.title,
    section: sectionOf(entry.file),
    number: entry.number
  };
  if (entry.redirect) node.redirect = entry.redirect;
  return node;
});
for (const file of keptLeaves) {
  nodes.push({
    file,
    url: `${base}/${file}`,
    title: file, // live route title unknown pre-build; never invent one
    section: sectionOf(file),
    captured: false
  });
}
nodes.sort((a, b) => {
  const aKnown = knownFiles.has(a.file) ? 0 : 1;
  const bKnown = knownFiles.has(b.file) ? 0 : 1;
  if (aKnown !== bKnown) return aKnown - bKnown;
  return a.file < b.file ? -1 : 1;
});

const graph = {
  generatedAt: new Date().toISOString(),
  base,
  nodes,
  edges: contentPairs,
  zones: { content: contentPairs, chrome: chromePairs },
  cta
};
fs.writeFileSync(OUT, `${JSON.stringify(graph, null, 2)}\n`);

const headerPairs = pairsOf(edgeSets.header);
const footerPairs = pairsOf(edgeSets.footer);
console.log(
  `Link graph: ${nodes.length} nodes (${manifest.length} manifest + ${keptLeaves.length} uncaptured leaves), ` +
    `${contentPairs.length} content edges, ${headerPairs.length} header edges, ` +
    `${footerPairs.length} footer edges, ${chromePairs.length} chrome edges -> ${OUT}`
);
console.log(`Leaf targets kept (${keptLeaves.length}): ${keptLeaves.join(', ') || 'none'}`);
if (droppedLeaves.length > 0) {
  console.log(
    `Leaf targets dropped by cap (${droppedLeaves.length}): ` +
      droppedLeaves.map((leaf) => `${leaf.file} (${leaf.total})`).join(', ')
  );
}
if (dirRoutesSkipped.size > 0) {
  console.log(
    `Directory routes skipped (no file key): ` +
      [...dirRoutesSkipped.entries()].map(([route, n]) => `${route} (x${n})`).join(', ')
  );
}
console.log(
  `Top CTA targets: ${cta
    .slice(0, 10)
    .map((row) => `${row.target} (content ${row.inContent}, chrome ${row.inChrome})`)
    .join(', ')}`
);
