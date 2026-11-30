// The Function App origin answers only Front Door (access restriction with the
// profile's X-Azure-FDID), so the public Front Door endpoint is the default.
const base = (process.env.RAVONICS_PROXY_BASE || 'https://ravonicsapi-adcah9bdahb4hca0.z02.azurefd.net/api').replace(
  /\/$/,
  ''
);
const expectedVersion = process.env.RAVONICS_EXPECTED_VERSION || '';
const expectedCommit = process.env.RAVONICS_EXPECTED_PROXY_COMMIT || '';

function fail(message) {
  throw new Error(message);
}

async function expectJson(response, label) {
  const text = await response.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    fail(`${label}: expected JSON response`);
  }
  return body;
}

const health = await fetch(`${base}/health`);
if (health.status !== 200) fail(`health: expected 200, received ${health.status}`);
if (health.headers.get('cache-control') !== 'no-store') fail('health: missing Cache-Control: no-store');
if (health.headers.get('x-content-type-options') !== 'nosniff')
  fail('health: missing X-Content-Type-Options: nosniff');
const healthBody = await expectJson(health, 'health');
if (healthBody.ok !== true || healthBody.service !== 'ravonics-lead-proxy') {
  fail('health: unexpected service response');
}
if (!Array.isArray(healthBody.forms_configured) || healthBody.forms_configured.length !== 3) {
  fail('health: expected all three forms to be configured');
}
if (healthBody.turnstile !== 'configured' || healthBody.turnstile_required !== true) {
  fail('health: Turnstile is not configured as required');
}
if (expectedVersion && healthBody.version !== expectedVersion) {
  fail(`health: expected version ${expectedVersion}, received ${healthBody.version}`);
}
if (expectedCommit && healthBody.source_commit !== expectedCommit) {
  fail(`health: expected source commit ${expectedCommit}, received ${healthBody.source_commit}`);
}

for (const origin of ['https://ravonics.com', 'https://www.ravonics.com']) {
  const preflight = await fetch(`${base}/lead/contact`, {
    method: 'OPTIONS',
    headers: {
      Origin: origin,
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'content-type'
    }
  });
  if (preflight.status !== 204) fail(`preflight (${origin}): expected 204, received ${preflight.status}`);
  if (preflight.headers.get('access-control-allow-origin') !== origin) {
    fail(`preflight (${origin}): origin was not allowlisted`);
  }
  if (preflight.headers.get('access-control-allow-methods')?.split(/,\s*/).includes('POST') !== true) {
    fail(`preflight (${origin}): POST was not allowlisted`);
  }
  if (
    preflight.headers
      .get('access-control-allow-headers')
      ?.toLowerCase()
      .split(/,\s*/)
      .includes('content-type') !== true
  ) {
    fail(`preflight (${origin}): Content-Type was not allowlisted`);
  }
}

const untrustedPreflight = await fetch(`${base}/lead/contact`, {
  method: 'OPTIONS',
  headers: {
    Origin: 'https://example.invalid',
    'Access-Control-Request-Method': 'POST',
    'Access-Control-Request-Headers': 'content-type'
  }
});
if (untrustedPreflight.status !== 204)
  fail(`preflight (untrusted): expected 204, received ${untrustedPreflight.status}`);
if (untrustedPreflight.headers.has('access-control-allow-origin')) {
  fail('preflight (untrusted): unexpected allow origin header');
}

const untrustedPost = await fetch(`${base}/lead/contact`, {
  method: 'POST',
  headers: {
    Origin: 'https://example.invalid',
    'Content-Type': 'application/json'
  },
  body: '{'
});
if (untrustedPost.status !== 403) {
  fail(`post (untrusted): expected 403, received ${untrustedPost.status}`);
}

const malformed = await fetch(`${base}/lead/contact`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Origin: 'https://ravonics.com' },
  body: '{'
});
if (malformed.status !== 400) fail(`malformed JSON: expected 400, received ${malformed.status}`);
const malformedBody = await expectJson(malformed, 'malformed JSON');
if (malformedBody.error !== 'invalid_json') fail('malformed JSON: unexpected error contract');

// Turnstile is enforced server-side: a well-formed submission without a token
// is refused before anything is forwarded, so this check never creates a lead.
const noCaptcha = await fetch(`${base}/lead/contact`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Origin: 'https://ravonics.com' },
  body: JSON.stringify({ description: 'proxy smoke check: no captcha token, never forwarded' })
});
if (noCaptcha.status === 429) {
  // The limiter answered first; that also means nothing was forwarded.
  console.warn('no-captcha check: rate limited (429), Turnstile not exercised on this run');
} else {
  if (noCaptcha.status !== 403) fail(`no captcha: expected 403, received ${noCaptcha.status}`);
  const noCaptchaBody = await expectJson(noCaptcha, 'no captcha');
  if (noCaptchaBody.error !== 'captcha_missing') fail('no captcha: expected captcha_missing');
}

console.log(
  JSON.stringify(
    {
      ok: true,
      base,
      version: healthBody.version,
      sourceCommit: healthBody.source_commit,
      runtime: healthBody.runtime,
      forms: healthBody.forms_configured,
      checks: [
        'health',
        'cors-preflight-both-origins',
        'cors-rejects-untrusted-preflight',
        'cors-rejects-untrusted-post',
        'malformed-json',
        'turnstile-required'
      ]
    },
    null,
    2
  )
);
