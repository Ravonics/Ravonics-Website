import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  FORBIDDEN_PUBLIC_NAMES,
  findForbiddenNames,
  findUnheldCertificationClaims
} from '../src/lib/public-guardrails.ts';
import { buildCorpus, buildIndex, chunkPage, search } from '../src/lib/concierge-corpus.ts';
import { CONCIERGE_CORPUS_PATH, writeConciergeCorpus } from '../scripts/build-concierge-corpus.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const page = (route, body, title = 'Ravonics') =>
  `<!doctype html><html><head><title>${title}</title></head><body><main>${body}</main></body></html>`;
const words = (count, word = 'capability') => Array.from({ length: count }, () => word).join(' ');

test('every internal name is caught, whatever the casing of distinctive names', () => {
  for (const name of FORBIDDEN_PUBLIC_NAMES) {
    assert.deepEqual(findForbiddenNames(`We built ${name} last year.`), [name], name);
  }
  assert.deepEqual(findForbiddenNames('the mission control console'), ['Mission Control']);
  assert.deepEqual(findForbiddenNames('focusapiary tooling'), ['FocusApiary']);
});

test('common words that share an internal name are not flagged', () => {
  assert.deepEqual(findForbiddenNames('rotor blade inspection and orbital debris tracking'), []);
  assert.deepEqual(findForbiddenNames('Bladed rotors and SubORBITAL flight'), []);
});

test('unheld certifications stated as held are flagged', () => {
  const claims = {
    'We are CMMC Level 3 Certified.': 'CMMC certification',
    'Our platform is FedRAMP Authorized.': 'FedRAMP authorization',
    'FedRAMP In Process since spring.': 'FedRAMP authorization',
    'Ravonics is ITAR Registered.': 'ITAR registration',
    'An AS9100D Certified quality system.': 'AS9100 certification',
    'Buy through our GSA Schedule holder status.': 'GSA Schedule',
    'A TS/SCI cleared team ready on day one.': 'TS/SCI clearance',
    'SCIF-capable facilities in West Virginia.': 'SCIF facility'
  };
  for (const [text, claim] of Object.entries(claims)) {
    assert.deepEqual(findUnheldCertificationClaims(text), [claim], text);
  }
});

test('the honest roadmap wording of the copy protocol passes', () => {
  for (const text of [
    'NIST 800-171 alignment underway; CMMC assessment planned',
    'FedRAMP-aligned architecture (no authorization held)',
    'SBA HUBZone Certified',
    'Public Trust held by founder; clearable team',
    'SAM.gov registered (Active)'
  ]) {
    assert.deepEqual(findUnheldCertificationClaims(text), [], text);
  }
});

test('a page chunk keeps answer text and drops code, navigation, forms, header and footer', () => {
  const [chunk, ...rest] = chunkPage({
    route: '/company/example.html',
    html: page(
      '/company/example.html',
      `<header>Site menu</header><nav>Home About</nav><h1>Doing business</h1><p>CAGE Code 20DS8 &amp; UEI YCBDVKN1A9G7.</p>
       <script>var secret = 1;</script><style>p{}</style><form><label>Email</label></form><footer>Footer links</footer>`,
      'Doing business | Ravonics'
    )
  });
  assert.equal(rest.length, 0);
  assert.equal(chunk.id, '/company/example.html#1');
  assert.equal(chunk.title, 'Doing business | Ravonics');
  assert.equal(chunk.heading, 'Doing business');
  assert.equal(chunk.text, 'Doing business CAGE Code 20DS8 & UEI YCBDVKN1A9G7.');
  assert.equal(chunk.sha256, crypto.createHash('sha256').update(chunk.text).digest('hex'));
});

test('chunks stay within the word budget and keep the heading they start under', () => {
  const chunks = chunkPage({
    route: '/long.html',
    html: page('/long.html', `<h2>First</h2><p>${words(900)}</p><h2>Second</h2><p>${words(120, 'teaming')}</p>`)
  });
  assert.ok(chunks.every((chunk) => chunk.text.split(' ').length <= 400));
  assert.deepEqual(
    chunks.map((chunk) => chunk.heading),
    ['First', 'First', 'First', 'Second']
  );
});

test('the corpus build fails on an internal name and names the chunk', () => {
  assert.throws(
    () => buildCorpus([{ route: '/leak.html', html: page('/leak.html', '<h1>Products</h1><p>Our Hypercraft engine.</p>') }]),
    /\/leak\.html#1: internal name "Hypercraft"/
  );
});

/** The corpus of the published pages that have a page source in the repository. */
async function sourceCorpus() {
  const sitemap = await readFile(path.join(ROOT, 'sitemap.xml'), 'utf8');
  const routes = [...sitemap.matchAll(/<loc>https:\/\/ravonics\.com(\/[^<]*)<\/loc>/g)].map((match) => match[1]);
  const pages = [];
  for (const route of routes) {
    const source = path.join(ROOT, route.endsWith('/') ? `${route}index.html` : route);
    if (existsSync(source)) pages.push({ route, html: await readFile(source, 'utf8') });
  }
  assert.ok(pages.length > 40, `expected the legacy page sources, found ${pages.length}`);
  return buildCorpus(pages);
}

test('the published page sources contain no internal names', async () => {
  const corpus = await sourceCorpus();
  assert.ok(corpus.chunks.length > 0);
});

test('retrieval answers the fixed buyer questions from the right pages', async () => {
  const index = buildIndex(await sourceCorpus());
  const routes = (question, k) => search(index, question, k).map((hit) => hit.chunk.route);
  assert.ok(routes('What is your CAGE code?', 3).includes('/company/doing-business.html'));
  assert.equal(routes('What NAICS codes do you have?', 1)[0], '/company/doing-business.html');
  assert.ok(routes('What is your UEI?', 1).includes('/company/doing-business.html'));
  assert.ok(
    routes('Are you HUBZone certified?', 2).some((route) =>
      ['/company/doing-business.html', '/company/certifications.html'].includes(route)
    )
  );
  assert.equal(routes('Do you do teaming with primes?', 1)[0], '/company/partnerships.html');
  assert.deepEqual(routes('zzzz qqqq', 6), []);
});

test('the release corpus is written from the sitemap and fails on a missing route', async () => {
  const site = await mkdtemp(path.join(os.tmpdir(), 'concierge-site-'));
  try {
    await writeFile(
      path.join(site, 'sitemap.xml'),
      '<urlset><url><loc>https://ravonics.com/</loc></url><url><loc>https://ravonics.com/company/a.html</loc></url></urlset>'
    );
    await writeFile(path.join(site, 'index.html'), page('/', '<h1>Home</h1><p>Federal AI.</p>'));
    await mkdir(path.join(site, 'company'));
    await writeFile(path.join(site, 'company', 'a.html'), page('/company/a.html', '<h1>About</h1><p>Founded 2026.</p>'));

    const result = await writeConciergeCorpus(site);
    const body = await readFile(path.join(site, CONCIERGE_CORPUS_PATH));
    assert.equal(result.sha256, crypto.createHash('sha256').update(body).digest('hex'));
    assert.deepEqual(
      JSON.parse(body.toString()).chunks.map((chunk) => chunk.route),
      ['/', '/company/a.html']
    );

    await rm(path.join(site, 'company', 'a.html'));
    await assert.rejects(writeConciergeCorpus(site), /sitemap routes missing from the release: \/company\/a\.html/);
  } finally {
    await rm(site, { recursive: true, force: true });
  }
});
