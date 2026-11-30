'use strict';

/**
 * Unit tests for the proxy's pure logic (no network, no Azure runtime).
 * Run: node --test  (from the proxy/ directory)
 *
 * These cover the spam heuristic and the sliding-window rate limiter. The HTTP
 * handler, Turnstile verification, and Logic App forwarding are exercised by the
 * live integration test described in README.md (they require network + secrets).
 */

const { test } = require('node:test');
const assert = require('node:assert');

// Load the proxy with a deliberately empty, non-network test configuration.
// This keeps handler tests independent of any developer or CI secrets.
const CONFIG_ENV_KEYS = [
  'LOGICAPP_URL_CONSULTATION',
  'LOGICAPP_URL_CAPABILITY',
  'TURNSTILE_SECRET',
  'TURNSTILE_REQUIRED',
  'MAX_BODY_BYTES',
  'RATE_LIMIT_MAX',
  'RATE_LIMIT_WINDOW_MS',
  'ALLOWED_ORIGINS',
  'SERVICE_VERSION',
  'SERVICE_COMMIT'
];
const originalEnvironment = new Map();
for (const key of CONFIG_ENV_KEYS) {
  originalEnvironment.set(key, process.env[key]);
  delete process.env[key];
}

let proxy;
try {
  // Loading index.js registers Azure routes via app.http(); that is a no-op
  // outside the Functions host, so it is safe here.
  proxy = require('../src/index.js');
} finally {
  for (const key of CONFIG_ENV_KEYS) {
    const value = originalEnvironment.get(key);
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }
}

const { handleLead, looksLikeSpam, checkRateLimit, verifyTurnstile, readAttribution, buildForwardedPayload } = proxy;

function testContext() {
  return { warn() {}, error() {} };
}

test('looksLikeSpam: clean B2B message passes', function () {
  const payload = {
    description: 'We have an upcoming RFP for AI/ML decision support and want to discuss capabilities.'
  };
  assert.strictEqual(looksLikeSpam(payload), null);
});

test('looksLikeSpam: one link is fine', function () {
  const payload = { notes: 'See our solicitation at https://sam.gov/opp/12345 for details.' };
  assert.strictEqual(looksLikeSpam(payload), null);
});

test('looksLikeSpam: five or more links is rejected', function () {
  const payload = {
    message: 'http://a.com http://b.com http://c.com http://d.com http://e.com'
  };
  assert.strictEqual(looksLikeSpam(payload), 'too_many_links');
});

test('looksLikeSpam: BBCode markup is rejected', function () {
  const payload = { description: 'Great deals [url=http://spam.example]click here[/url]' };
  assert.strictEqual(looksLikeSpam(payload), 'forum_spam_markup');
});

test('looksLikeSpam: empty text is neutral', function () {
  assert.strictEqual(looksLikeSpam({}), null);
});

test('checkRateLimit: allows up to the limit then blocks', function () {
  // Use a unique IP so test ordering cannot interfere with shared state.
  const ip = 'test-ip-' + Math.random();
  const now = Date.now();
  // Default RATE_LIMIT_MAX is 5.
  for (let i = 0; i < 5; i++) {
    const r = checkRateLimit(ip, now);
    assert.strictEqual(r.allowed, true, 'request ' + (i + 1) + ' should be allowed');
  }
  const blocked = checkRateLimit(ip, now);
  assert.strictEqual(blocked.allowed, false, 'sixth request should be blocked');
  assert.ok(blocked.retryAfterSec >= 1, 'retryAfterSec should be set');
});

test('checkRateLimit: window slides so old hits expire', function () {
  const ip = 'test-ip-slide-' + Math.random();
  const t0 = 1000000;
  for (let i = 0; i < 5; i++) {
    assert.strictEqual(checkRateLimit(ip, t0).allowed, true);
  }
  assert.strictEqual(checkRateLimit(ip, t0).allowed, false);
  // Far in the future, the window has fully slid past the old hits.
  const later = t0 + 61000; // > default 60s window
  assert.strictEqual(checkRateLimit(ip, later).allowed, true);
});

test('handleLead: allows CORS preflight without network access', async function () {
  const request = new Request('https://example.test/api/lead/contact', {
    method: 'OPTIONS',
    headers: {
      origin: 'https://ravonics.com',
      'access-control-request-method': 'POST',
      'access-control-request-headers': 'content-type'
    }
  });
  const result = await handleLead('contact', request, testContext());

  assert.strictEqual(result.status, 204);
  assert.strictEqual(result.headers['Access-Control-Allow-Origin'], 'https://ravonics.com');
  assert.strictEqual(result.headers['Access-Control-Allow-Methods'], 'POST, OPTIONS');
  assert.strictEqual(result.headers['Cache-Control'], 'no-store');
  assert.strictEqual(result.headers['X-Content-Type-Options'], 'nosniff');
});

test('handleLead: preserves a safe correlation ID in the response', async function () {
  const request = new Request('https://example.test/api/lead/contact', {
    method: 'OPTIONS',
    headers: {
      origin: 'https://ravonics.com',
      'x-correlation-id': 'journey-check-123'
    }
  });
  const result = await handleLead('contact', request, testContext());

  assert.strictEqual(result.headers['X-Correlation-ID'], 'journey-check-123');
});

test('handleLead: rejects malformed JSON before configuration or network access', async function () {
  const request = new Request('https://example.test/api/lead/contact', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{'
  });
  const result = await handleLead('contact', request, testContext());

  assert.strictEqual(result.status, 400);
  assert.strictEqual(result.jsonBody.error, 'invalid_json');
});

test('handleLead: rejects untrusted browser origins before parsing or forwarding', async function () {
  const request = new Request('https://example.test/api/lead/contact', {
    method: 'POST',
    headers: {
      origin: 'https://example.invalid',
      'content-type': 'application/json'
    },
    body: '{'
  });
  const result = await handleLead('contact', request, testContext());

  assert.strictEqual(result.status, 403);
  assert.strictEqual(result.jsonBody.error, 'origin_not_allowed');
  assert.strictEqual(result.headers['Access-Control-Allow-Origin'], undefined);
});

test('handleLead: rejects unknown body form without network access', async function () {
  const request = new Request('https://example.test/api/lead', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ form: 'not-a-form' })
  });
  const result = await handleLead(null, request, testContext());

  assert.strictEqual(result.status, 400);
  assert.strictEqual(result.jsonBody.error, 'unknown_form');
});

test('handleLead: reports missing upstream configuration without forwarding', async function () {
  const request = new Request('https://example.test/api/lead/contact', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ description: 'A normal B2B inquiry.' })
  });
  const result = await handleLead('contact', request, testContext());

  assert.strictEqual(result.status, 500);
  assert.strictEqual(result.jsonBody.error, 'not_configured');
});

test('verifyTurnstile: missing secret fails closed without network access', async function () {
  const messages = [];
  const result = await verifyTurnstile('test-token', 'unknown', {
    warn(message) {
      messages.push(message);
    },
    error(message) {
      messages.push(message);
    }
  });

  assert.deepStrictEqual(result, { ok: false, reason: 'captcha_misconfigured' });
  assert.strictEqual(messages.length, 1);
});

test('readAttribution: reads only the allowlisted campaign keys', function () {
  const attribution = readAttribution(
    'https://example.test/api/lead/contact?utm_source=linkedin&utm_medium=social&utm_campaign=sbir-26' +
      '&utm_term=autonomy&utm_content=post-a&landing_path=%2Finsights.html&referrer_host=www.linkedin.com' +
      '&lead_source=spoofed&gclid=abc'
  );
  assert.deepStrictEqual(attribution, {
    utm_source: 'linkedin',
    utm_medium: 'social',
    utm_campaign: 'sbir-26',
    utm_term: 'autonomy',
    utm_content: 'post-a',
    landing_path: '/insights.html',
    referrer_host: 'www.linkedin.com'
  });
});

test('readAttribution: strips markup and control characters and caps length', function () {
  const long = 'x'.repeat(250);
  const attribution = readAttribution(
    'https://example.test/api/lead/contact?utm_source=%3Cscript%3Eads%3C%2Fscript%3E%0A&utm_campaign=' + long + '&utm_medium=%20%20'
  );
  assert.strictEqual(attribution.utm_source, 'scriptads/script');
  assert.strictEqual(attribution.utm_campaign.length, 100);
  assert.strictEqual('utm_medium' in attribution, false);
});

test('readAttribution: an unparseable URL yields no attribution', function () {
  assert.deepStrictEqual(readAttribution('not a url'), {});
  assert.deepStrictEqual(readAttribution(undefined), {});
});

test('buildForwardedPayload: strips plumbing and client attribution, adds server attribution', function () {
  const forwarded = buildForwardedPayload(
    {
      form: 'contact',
      firstname: 'Test',
      cf_turnstile_token: 'token',
      company_website: '',
      lead_source: 'spoofed',
      utm_source: 'spoofed-in-body'
    },
    'contact',
    { utm_source: 'newsletter', landing_path: '/contact.html' },
    Date.UTC(2026, 10, 30, 12, 0, 0),
    '203.0.113.9'
  );
  assert.deepStrictEqual(forwarded, {
    firstname: 'Test',
    lead_source: 'contact',
    utm_source: 'newsletter',
    landing_path: '/contact.html',
    proxy_form: 'contact',
    proxy_source: 'lead-proxy',
    proxy_received_utc: '2026-11-30T12:00:00.000Z',
    proxy_client_ip: '203.0.113.9'
  });
});

test('build info from the package wins over stale app settings', () => {
  const info = proxy.resolveBuildInfo(
    { commit: 'abc1234def', version: '2026.11.29' },
    { SERVICE_COMMIT: 'old0000', SERVICE_VERSION: '2026.01.01' },
    '2026.08.22'
  );
  assert.deepStrictEqual(info, { commit: 'abc1234def', version: '2026.11.29' });
});

test('build info falls back to app settings, then the package version', () => {
  assert.deepStrictEqual(proxy.resolveBuildInfo(null, { SERVICE_COMMIT: 'feed123' }, '2026.08.22'), {
    commit: 'feed123',
    version: '2026.08.22'
  });
  assert.deepStrictEqual(proxy.resolveBuildInfo(null, {}, undefined), { commit: 'unknown', version: 'dev' });
});

test('build info ignores malformed values', () => {
  const info = proxy.resolveBuildInfo({ commit: '<script>', version: 42 }, {}, '2026.08.22');
  assert.deepStrictEqual(info, { commit: 'unknown', version: '2026.08.22' });
});

test('a missing build-info.json reads as none', () => {
  assert.strictEqual(proxy.loadBuildInfoFile('/nonexistent/build-info.json'), null);
});
