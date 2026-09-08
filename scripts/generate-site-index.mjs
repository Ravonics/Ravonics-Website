#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { ROOT, collectLiveRoutes, rssXml, sitemapXml } from './site-routes.mjs';

const routes = collectLiveRoutes();
const expected = sitemapXml(routes);
const expectedFeed = rssXml(routes);
const sitemapPath = path.join(ROOT, 'sitemap.xml');
const feedPath = path.join(ROOT, 'rss.xml');
const shouldWrite = process.argv.includes('--write');
const current = fs.existsSync(sitemapPath) ? fs.readFileSync(sitemapPath, 'utf8') : '';
const currentFeed = fs.existsSync(feedPath) ? fs.readFileSync(feedPath, 'utf8') : '';

if (shouldWrite) {
  fs.writeFileSync(sitemapPath, expected);
  fs.writeFileSync(feedPath, expectedFeed);
  console.log(`Generated sitemap.xml and rss.xml for ${routes.length} live routes.`);
} else if (current !== expected || currentFeed !== expectedFeed) {
  console.error('sitemap.xml or rss.xml is stale. Run npm run routes:generate.');
  process.exitCode = 1;
} else {
  console.log(`sitemap.xml and rss.xml match ${routes.length} live routes.`);
}

// Gallery layout assertion (2026-09-08): the split-pane viewer IS the gallery
// index and the baked grid is grid.html. Fails loudly so a regen or hand edit
// can never silently restore the retired compact.html layout or strip the
// viewer controls (thumbnail slider, search, sort, keyboard help, lightbox).
const galleryDir = path.join(ROOT, 'dist', 'sitemap');
const galleryProblems = [];
for (const [file, markers] of [
  ['index.html', ['app-shell', 'thumb-size', 'gallery-search', 'gallery-sort', 'keys-help', 'lightbox']],
  ['grid.html', ['image-link']]
]) {
  const candidate = path.join(galleryDir, file);
  const content = fs.existsSync(candidate) ? fs.readFileSync(candidate, 'utf8') : '';
  for (const marker of markers) {
    if (!content.includes(marker)) galleryProblems.push(`${file} must contain the ${marker} marker`);
  }
}
if (fs.existsSync(path.join(galleryDir, 'compact.html'))) {
  galleryProblems.push('compact.html is retired and must not exist');
}
if (galleryProblems.length) {
  for (const problem of galleryProblems) console.error(`gallery layout: ${problem}`);
  process.exitCode = 1;
} else {
  console.log('gallery layout OK: viewer is index.html, grid is grid.html.');
}
