import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { addTrustFooterLinks, TRUST_FOOTER_LINKS } from '../src/lib/legacy-footer.ts';

const root = new URL('../', import.meta.url);
const ROOT_PAGES = ['index.html', 'contact.html', 'booking.html', 'privacy.html', 'terms.html'];
const LIVE_DIRECTORIES = ['capabilities', 'solutions', 'industries', 'company', 'insights'];

async function livePages() {
  const pages = [...ROOT_PAGES];
  for (const directory of LIVE_DIRECTORIES) {
    for (const name of await readdir(new URL(`${directory}/`, root))) {
      if (name.endsWith('.html')) pages.push(`${directory}/${name}`);
    }
  }
  return pages.sort();
}

function subfooterOf(markup) {
  return markup.match(/<div\s+class=["']subfooter["'][^>]*>[\s\S]*?<\/footer>/i)?.[0] ?? '';
}

function structure(markup) {
  return ['<div', 'class=', '<style', 'col-'].map((token) => markup.split(token).length - 1);
}

test('every live legacy footer links the trust center, security policy and accessibility report once', async () => {
  const pages = await livePages();
  const withSubfooter = [];
  for (const page of pages) {
    const source = await readFile(new URL(page, root), 'utf8');
    if (!subfooterOf(source).includes('Visual Sitemap</a>')) continue;
    withSubfooter.push(page);
    const footer = subfooterOf(addTrustFooterLinks(source));
    for (const { href } of TRUST_FOOTER_LINKS) {
      assert.equal(footer.split(`href="${href}"`).length - 1, 1, `${page}: ${href} in footer`);
    }
  }
  assert.ok(withSubfooter.includes('index.html'), 'the home page footer is covered');
  assert.ok(withSubfooter.length >= 40, `only ${withSubfooter.length} live pages have the subfooter line`);
});

test('the transform keeps the copy-only structural fingerprint and is idempotent', async () => {
  const source = await readFile(new URL('index.html', root), 'utf8');
  const once = addTrustFooterLinks(source);
  assert.notEqual(once, source);
  assert.deepEqual(structure(once), structure(source));
  assert.equal(addTrustFooterLinks(once), once);
});

test('a page without the subfooter line is returned unchanged', () => {
  const markup = '<html><body><footer><p>No subfooter here</p></footer></body></html>';
  assert.equal(addTrustFooterLinks(markup), markup);
});

test('every live legacy footer links the capability line card once, and the link is idempotent', async () => {
  const pages = await livePages();
  for (const page of pages) {
    const source = await readFile(new URL(page, root), 'utf8');
    if (!subfooterOf(source).includes('Visual Sitemap</a>')) continue;
    const once = addTrustFooterLinks(source);
    const footer = subfooterOf(once);
    assert.equal(footer.split('href="/line-card.html"').length - 1, 1, `${page}: /line-card.html in footer`);
    assert.equal(addTrustFooterLinks(once), once, `${page}: transform is idempotent`);
  }
});
