import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { collectLiveRoutes } from '../scripts/site-routes.mjs';
import { parsePastPerformance } from '../src/lib/past-performance.ts';
import { jsonLdBlocks, loadSchemaVocabulary, SchemaValidator } from '../src/lib/schema-vocabulary.ts';
import { completeServiceSchemas } from '../src/lib/service-schema.ts';
import { breadcrumbSchema, organizationSchema, sitewideSchemaMarkup } from '../src/lib/structured-data.ts';

// Ravonics/Ravonics-Website#10: the JSON-LD the site publishes must validate
// against schema.org, the way validator.schema.org and Google's Rich Results
// Test read it. The Playwright route contract runs the same validator on every
// built route; this suite covers the vocabulary rules and the legacy template
// pages as the build renders them.

const root = new URL('../', import.meta.url);
const vocabulary = loadSchemaVocabulary();
const validator = new SchemaValidator(vocabulary);
const context = { '@context': 'https://schema.org' };

test('the vocabulary snapshot is a pinned schema.org release with its core terms', () => {
  assert.match(vocabulary.version, /^\d+\.\d+$/);
  assert.ok(vocabulary.source.includes(`/releases/${vocabulary.version}/`));
  for (const type of [
    'Thing',
    'Organization',
    'Service',
    'BreadcrumbList',
    'FAQPage',
    'Certification',
    'Report'
  ])
    assert.ok(vocabulary.types[type], `${type} is a schema.org type`);
});

test('a property outside every type of the node is reported, as validator.schema.org does', () => {
  // The exact warning validator.schema.org gave on the live site (2026-11-30).
  const credential = {
    ...context,
    '@type': 'Organization',
    name: 'Ravonics LLC',
    hasCredential: { '@type': 'EducationalOccupationalCredential', validFrom: '2026-06-22' }
  };
  assert.deepEqual(validator.validate(credential), [
    '$.hasCredential.validFrom: not a property of EducationalOccupationalCredential in schema.org ' +
      vocabulary.version
  ]);
  assert.deepEqual(validator.validate({ ...context, '@type': 'Service', name: 'x', issuedBy: 'y' }), [
    `$.issuedBy: not a property of Service in schema.org ${vocabulary.version}`
  ]);
});

test('unknown types, unknown properties and a missing context are reported', () => {
  assert.deepEqual(validator.validate({ ...context, '@type': 'Widget', name: 'x' }), [
    `$: @type "Widget" is not a schema.org ${vocabulary.version} type`
  ]);
  assert.deepEqual(validator.validate({ ...context, '@type': 'Service', fooBar: 'y' }), [
    `$.fooBar: not a schema.org ${vocabulary.version} property`
  ]);
  assert.deepEqual(validator.validate({ '@type': 'Thing', name: 'x' }), [
    '$: @context must be https://schema.org, found undefined'
  ]);
});

test('inherited properties, multiple types, full type URLs and @graph are accepted', () => {
  assert.deepEqual(
    validator.validate({
      ...context,
      '@type': 'GovernmentOrganization',
      name: 'SBA',
      url: 'https://sba.gov'
    }),
    []
  );
  assert.deepEqual(
    validator.validate({ ...context, '@type': ['Service', 'https://schema.org/Product'], sku: 'x' }),
    []
  );
  assert.deepEqual(
    validator.validate({
      ...context,
      '@graph': [
        { '@type': 'Organization', name: 'x' },
        { '@type': 'WebSite', url: 'y' }
      ]
    }),
    []
  );
  // validator.schema.org accepts additionalProperty on every type (probe recorded
  // in scripts/schema-org-vocabulary.mjs); the Service pages rely on it for NAICS.
  assert.deepEqual(
    validator.validate({
      ...context,
      '@type': 'Service',
      additionalProperty: { '@type': 'PropertyValue', propertyID: 'NAICS', value: '541512' }
    }),
    []
  );
});

test("Google's required breadcrumb and FAQ fields are enforced", () => {
  assert.deepEqual(
    validator.validate({
      ...context,
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home' },
        { '@type': 'ListItem', position: 3, item: 'https://ravonics.com/x.html' }
      ]
    }),
    [
      '$.itemListElement[0]: item (URL) is required on every entry but the last',
      '$.itemListElement[1]: position must be 2',
      '$.itemListElement[1]: name is required'
    ]
  );
  assert.deepEqual(
    validator.validate({ ...context, '@type': 'FAQPage', mainEntity: [{ '@type': 'Question', name: 'Q?' }] }),
    ['$.mainEntity[0]: acceptedAnswer must be an Answer with text']
  );
});

test('the sitewide Organization and BreadcrumbList validate clean', () => {
  assert.deepEqual(validator.validate(organizationSchema), []);
  assert.deepEqual(validator.validate(breadcrumbSchema('/reports/x.html', 'Report title | Ravonics')), []);
});

test('every legacy page, as the build renders its JSON-LD, validates clean', async () => {
  const record = parsePastPerformance(
    JSON.parse(await readFile(new URL('src/data/past-performance.json', root), 'utf8'))
  );
  const pages = collectLiveRoutes().filter((route) => route.html);
  assert.ok(pages.length > 40, `found ${pages.length} legacy pages`);
  const issues = pages.flatMap((page) => {
    const html = completeServiceSchemas(page.html, page.route, record);
    const markup = `${html}\n${sitewideSchemaMarkup(page.route, page.title, html)}`;
    return jsonLdBlocks(markup).flatMap((block, index) =>
      validator.validate(block, `${page.route} block ${index + 1}`)
    );
  });
  assert.deepEqual(issues, []);
});
