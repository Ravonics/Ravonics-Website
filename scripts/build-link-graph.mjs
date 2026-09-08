#!/usr/bin/env node
// build-link-graph.mjs — extract the content-link graph for the visual sitemap.
//
// WHAT: for each of the 58 manifest pages (dist/sitemap/manifest.json), parse the
// SOURCE-repo HTML file and extract <a href> targets scoped STRICTLY inside the
// single <main id="content"> element, then emit dist/sitemap/graph.json:
//   { generatedAt, base, nodes: [{file,url,title,section,number}], edges: [[fromFile,toFile]] }
// Edge/node keys are manifest `file` paths (numbers shift on regen, files don't).
//
// WHEN TO RUN: after any capture regen (scripts/qa-screenshots.mjs flow, which
// rewrites manifest.json), before or together with `npm run routes:generate`.
// The viewer (a sibling track) reads graph.json + manifest.json at render time.
//
// REGEN-OWNERSHIP WARNING: NEVER re-run the global sitemap skill generator
// against this repo's dist/sitemap — it would wipe the hand-evolved viewer
// (index.html, grid.html, LIVE_URL table, section grouping). Capture new pages
// via the qa-screenshots flow and hand-maintain the viewer.
//
// METHOD (zero-dep, regex-based, in the style of scripts/site-quality.mjs):
// - Scope by the <main id="content"> element, never by header class — header
//   markup varies across pages and chrome carries ~57-59 links/page vs a median
//   of ~11 content links, so this scoping is load-bearing.
// - Normalize: resolve document-relative hrefs against the page's directory,
//   strip ?query and #fragment, keep only targets in the known 58-file set.
//   Drop external/protocol (http:, mailto:, //), root-absolute (/...),
//   bare-# and asset links (.png/.pdf/.css/...). Drop self-links.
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

const MAIN_PATTERN = /<main\b[^>]*\bid\s*=\s*["']?content["']?[^>]*>([\s\S]*?)<\/main\s*>/i;
const HREF_PATTERN = /<a\b[^>]*?\bhref\s*=\s*["']([^"']+)["']/gi;
const PROTOCOL_PATTERN = /^(?:[a-zA-Z][a-zA-Z0-9+.-]*:|\/\/|#)/;
const ASSET_PATTERN =
  /\.(?:png|jpe?g|webp|avif|gif|svg|ico|css|js|mjs|pdf|xml|json|txt|woff2?|ttf|eot|otf|mp4|webm|map)$/i;

// Section grouping mirrors sectionOf() in dist/sitemap/index.html: top-level
// files group as "Top level", everything else groups by first directory.
function sectionOf(file) {
  const slash = file.indexOf('/');
  return slash === -1 ? 'Top level' : file.slice(0, slash);
}

function normalizeHref(href, fromFile, knownFiles) {
  const raw = href.trim();
  if (!raw || PROTOCOL_PATTERN.test(raw)) return null;
  const clean = raw.split(/[?#]/, 1)[0].trim();
  if (!clean || clean.startsWith('/')) return null;
  if (ASSET_PATTERN.test(clean)) return null;
  const dir = path.posix.dirname(fromFile);
  const resolved = path.posix.normalize(dir === '.' ? clean : `${dir}/${clean}`);
  if (!knownFiles.has(resolved) || resolved === fromFile) return null;
  return resolved;
}

const manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
const knownFiles = new Set(manifest.map((entry) => entry.file));
const base = new URL(manifest[0].url).origin;

const nodes = manifest.map((entry) => {
  const node = {
    file: entry.file,
    url: entry.url,
    title: entry.title,
    section: sectionOf(entry.file),
    number: entry.number,
  };
  if (entry.redirect) node.redirect = entry.redirect;
  return node;
});

const edgeSet = new Set();
for (const entry of manifest) {
  const sourcePath = path.join(ROOT, entry.file);
  if (!fs.existsSync(sourcePath)) {
    console.warn(`warning: source missing, zero-outdegree node: ${entry.file}`);
    continue;
  }
  const html = fs.readFileSync(sourcePath, 'utf8');
  const main = html.match(MAIN_PATTERN);
  if (!main) continue; // e.g. src/*.html PDF sources: node with no out-edges
  for (const match of main[1].matchAll(HREF_PATTERN)) {
    const target = normalizeHref(match[1], entry.file, knownFiles);
    if (target) edgeSet.add(`${entry.file}\0${target}`);
  }
}

const edges = [...edgeSet]
  .map((key) => key.split('\0'))
  .sort((a, b) => (a[0] === b[0] ? (a[1] < b[1] ? -1 : 1) : a[0] < b[0] ? -1 : 1));

const graph = { generatedAt: new Date().toISOString(), base, nodes, edges };
fs.writeFileSync(OUT, `${JSON.stringify(graph, null, 2)}\n`);

const indegree = new Map();
for (const [, to] of edges) indegree.set(to, (indegree.get(to) ?? 0) + 1);
const hubs = [...indegree.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
console.log(`Link graph: ${nodes.length} nodes, ${edges.length} edges, 0 self-links -> ${OUT}`);
console.log(`Top hubs: ${hubs.map(([file, n]) => `${file} (${n})`).join(', ')}`);
