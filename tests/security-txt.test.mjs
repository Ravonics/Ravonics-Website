import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const SECURITY_TXT = path.join(ROOT, '.well-known', 'security.txt');
const RENEWAL_WINDOW_DAYS = 60;

function parseFields(text) {
  const fields = [];
  for (const [index, rawLine] of text.split('\n').entries()) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const match = line.match(/^([A-Za-z-]+):\s*(\S.*)$/);
    assert.ok(match, `security.txt line ${index + 1} is not "Field: value": ${rawLine}`);
    fields.push({ name: match[1].toLowerCase(), value: match[2] });
  }
  return fields;
}

const text = fs.readFileSync(SECURITY_TXT, 'utf8');
const fields = parseFields(text);
const values = (name) => fields.filter((field) => field.name === name).map((field) => field.value);

test('security.txt carries the RFC 9116 required fields', () => {
  assert.ok(values('contact').length >= 1, 'Contact is required');
  for (const contact of values('contact')) {
    assert.match(contact, /^(mailto:|https:\/\/|tel:)/, `Contact must be a URI: ${contact}`);
  }
  assert.equal(values('expires').length, 1, 'Expires must appear exactly once');
});

test('security.txt Expires is a valid date with renewal headroom', () => {
  const [expires] = values('expires');
  assert.match(expires, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/, 'Expires must be RFC 3339 UTC');
  const remainingDays = (Date.parse(expires) - Date.now()) / 86_400_000;
  assert.ok(
    remainingDays > RENEWAL_WINDOW_DAYS,
    `security.txt Expires (${expires}) is within ${RENEWAL_WINDOW_DAYS} days: renew it`
  );
  assert.ok(remainingDays < 366, 'RFC 9116 recommends an Expires less than a year ahead');
});

test('security.txt points at the published canonical and policy routes', () => {
  assert.deepEqual(values('canonical'), ['https://ravonics.com/.well-known/security.txt']);
  assert.deepEqual(values('policy'), ['https://ravonics.com/security-policy.html']);
  assert.ok(
    fs.existsSync(path.join(ROOT, 'src', 'pages', 'security-policy.astro')),
    'the Policy URL must have a page source'
  );
  for (const field of fields) {
    assert.ok(
      [
        'contact',
        'expires',
        'encryption',
        'acknowledgments',
        'preferred-languages',
        'canonical',
        'policy',
        'hiring',
        'csaf'
      ].includes(field.name),
      `unknown security.txt field: ${field.name}`
    );
  }
});
