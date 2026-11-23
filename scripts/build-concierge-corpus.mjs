#!/usr/bin/env node
// Concierge corpus from the staged release (ADR 0001, Ravonics/Ravonics-Website#12).
// scripts/build-site.mjs calls writeConciergeCorpus(staging) once the staging tree
// holds exactly what will be published. Run alone: node scripts/build-concierge-corpus.mjs [SITE_DIR]

import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildCorpus } from '../src/lib/concierge-corpus.ts';

export const CONCIERGE_CORPUS_PATH = 'concierge/corpus.json';
const SITE_ORIGIN = 'https://ravonics.com';

/** Published routes are the release's sitemap: what the site offers to every reader. */
export async function releaseRoutes(siteDir) {
  const sitemapFile = path.join(siteDir, 'sitemap.xml');
  const sitemap = await fs.readFile(sitemapFile, 'utf8').catch((error) => {
    throw new Error(`Concierge corpus: cannot read ${sitemapFile}: ${error.message}`);
  });
  const routes = [...sitemap.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)]
    .map((match) => match[1])
    .filter((url) => url.startsWith(`${SITE_ORIGIN}/`))
    .map((url) => url.slice(SITE_ORIGIN.length));
  if (routes.length === 0) throw new Error(`Concierge corpus: ${sitemapFile} lists no ${SITE_ORIGIN} routes`);
  return [...new Set(routes)];
}

function fileForRoute(siteDir, route) {
  const relative = route.endsWith('/') ? `${route}index.html` : route;
  return path.join(siteDir, ...relative.split('/').filter(Boolean));
}

/** Build the corpus from SITE_DIR's sitemap routes and write it into SITE_DIR. */
export async function writeConciergeCorpus(siteDir) {
  const routes = await releaseRoutes(siteDir);
  const missing = [];
  const pages = [];
  for (const route of routes) {
    try {
      pages.push({ route, html: await fs.readFile(fileForRoute(siteDir, route), 'utf8') });
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      missing.push(route);
    }
  }
  if (missing.length > 0) {
    throw new Error(`Concierge corpus: sitemap routes missing from the release: ${missing.join(', ')}`);
  }
  const corpus = buildCorpus(pages);
  const body = `${JSON.stringify(corpus)}\n`;
  const target = path.join(siteDir, CONCIERGE_CORPUS_PATH);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, body);
  return {
    path: CONCIERGE_CORPUS_PATH,
    sha256: crypto.createHash('sha256').update(body).digest('hex'),
    pages: pages.length,
    chunks: corpus.chunks.length
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const siteDir = path.resolve(process.argv[2] || 'build/site');
  const result = await writeConciergeCorpus(siteDir);
  console.log(JSON.stringify(result, null, 2));
}
