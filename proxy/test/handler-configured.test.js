'use strict';

/**
 * Handler tests with a configured upstream (a non-routable placeholder URL)
 * and Turnstile required but no secret. Every path asserted here returns
 * before any network call: the captcha check fails closed with
 * captcha_misconfigured, and that outcome must reach the structured log the
 * Ravonics-Infrastructure alert rules count. node --test runs each file in its
 * own process, so this configuration does not leak into logic.test.js.
 */

const { test } = require('node:test');
const assert = require('node:assert');

const KEYS = ['LOGICAPP_URL_CONSULTATION', 'LOGICAPP_URL_CAPABILITY', 'TURNSTILE_SECRET', 'TURNSTILE_REQUIRED'];
const saved = new Map(KEYS.map((k) => [k, process.env[k]]));
process.env.LOGICAPP_URL_CONSULTATION = 'https://logic-app.invalid/consultation';
process.env.LOGICAPP_URL_CAPABILITY = 'https://logic-app.invalid/capability';
delete process.env.TURNSTILE_SECRET;
process.env.TURNSTILE_REQUIRED = 'true';

let proxy;
try {
  proxy = require('../src/index.js');
} finally {
  for (const [k, v] of saved) {
    if (v === undefined) {
      delete process.env[k];
    } else {
      process.env[k] = v;
    }
  }
}

function capturingContext(events) {
  return {
    warn() {},
    error() {},
    log(message) {
      events.push(JSON.parse(message));
    }
  };
}

test('handleLead: a failed captcha is logged with its outcome and never forwarded', async function () {
  const events = [];
  const request = new Request('https://example.test/api/lead/contact?utm_source=test', {
    method: 'POST',
    headers: {
      origin: 'https://ravonics.com',
      'content-type': 'application/json',
      'x-forwarded-for': '198.51.100.7'
    },
    body: JSON.stringify({ description: 'A normal B2B inquiry.', cf_turnstile_token: 'token' })
  });
  const result = await proxy.handleLead('contact', request, capturingContext(events));

  assert.strictEqual(result.status, 503);
  assert.strictEqual(result.jsonBody.error, 'captcha_misconfigured');
  const completed = events.filter((e) => e.event === 'ravonics.lead.completed');
  assert.deepStrictEqual(
    completed.map((e) => e.outcome),
    ['captcha_misconfigured']
  );
});

test('handleLead: the in-function limiter answers 429 with Retry-After past its threshold', async function () {
  const events = [];
  const ip = '198.51.100.' + Math.floor(Math.random() * 200 + 20);
  let last;
  for (let i = 0; i < 6; i++) {
    const request = new Request('https://example.test/api/lead/contact', {
      method: 'POST',
      headers: { origin: 'https://ravonics.com', 'content-type': 'application/json', 'x-forwarded-for': ip },
      body: JSON.stringify({ description: 'A normal B2B inquiry.' })
    });
    last = await proxy.handleLead('contact', request, capturingContext(events));
  }
  assert.strictEqual(last.status, 429);
  assert.ok(Number(last.headers['Retry-After']) >= 1);
  assert.ok(events.some((e) => e.outcome === 'rate_limited'));
});
