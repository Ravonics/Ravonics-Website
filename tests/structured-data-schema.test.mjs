import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { collectLiveRoutes } from '../scripts/site-routes.mjs';
import { parsePastPerformance } from '../src/lib/past-performance.ts';
import { createSchemaValidator, jsonLdBlocks } from '../src/lib/schema-validation.ts';
import { completeServiceSchemas } from '../src/lib/service-schema.ts';
import { breadcrumbSchema, organizationSchema, sitewideSchemaMarkup } from '../src/lib/structured-data.ts';

const root = new URL('../', import.meta.url);
const vocabulary = JSON.parse(await readFile(new URL('src/data/schema-vocabulary.json', root), 'utf8'));
const record = parsePastPerformance(
  JSON.parse(await readFile(new URL('src/data/past-performance.json', root), 'utf8'))
);
const { validateDocument } = createSchemaValidator(vocabulary);
const CONTEXT = 'https://schema.org';

const messages = (value) => validateDocument(value).map((finding) => `${finding.path}: ${finding.message}`);

test('the pinned vocabulary is a schema.org release with the types this site uses', () => {
  assert.match(
    vocabulary.source,
    /^https:\/\/schema\.org\/version\/[\d.]+\/schemaorg-current-https\.jsonld$/
  );
  assert.match(vocabulary.sha256, /^[0-9a-f]{64}$/);
  for (const type of [
    'Organization',
    'Service',
    'BreadcrumbList',
    'FAQPage',
    'Report',
    'Certification',
    'Text'
  ])
    assert.ok(vocabulary.classes[type], `${type} is in the vocabulary`);
  assert.deepEqual(vocabulary.properties.hasCertification.range, ['Certification']);
});

test('the gate rejects unknown types, unknown properties, wrong domains and wrong ranges', () => {
  assert.deepEqual(messages({ '@context': CONTEXT, '@type': 'Organisation', name: 'x' }), [
    '$: "Organisation" is not a schema.org type'
  ]);
  assert.deepEqual(messages({ '@context': CONTEXT, '@type': 'Organization', fooBar: 'x' }), [
    '$.fooBar: "fooBar" is not a schema.org property'
  ]);
  assert.match(
    messages({
      '@context': CONTEXT,
      '@type': 'Organization',
      hasCredential: { '@type': 'EducationalOccupationalCredential', validFrom: '2026-06-22' }
    }).join('\n'),
    /\$\.hasCredential\.validFrom: "validFrom" is not a property of EducationalOccupationalCredential/
  );
  assert.match(
    messages({
      '@context': CONTEXT,
      '@type': 'Service',
      provider: { '@type': 'PostalAddress', streetAddress: '313 Walnut St' }
    }).join('\n'),
    /PostalAddress is not a valid value of "provider"/
  );
  assert.deepEqual(messages({ '@type': 'Organization', name: 'x' }), [
    '$: @context must be https://schema.org'
  ]);
  assert.deepEqual(
    messages({ '@context': CONTEXT, '@type': 'Organization', address: { streetAddress: 'x' } }),
    ['$.address: node has properties but no @type']
  );
});

test('the gate accepts subclasses in ranges and additionalProperty on any type, as validator.schema.org does', () => {
  assert.deepEqual(
    messages({
      '@context': CONTEXT,
      '@type': 'Service',
      provider: {
        '@type': 'Organization',
        '@id': 'https://ravonics.com/#organization',
        name: 'Ravonics LLC'
      },
      audience: { '@type': 'Audience', audienceType: 'U.S. federal agencies' },
      additionalProperty: [{ '@type': 'PropertyValue', propertyID: 'NAICS', value: '541512' }],
      areaServed: { '@type': 'Country', name: 'United States' }
    }),
    []
  );
  assert.deepEqual(
    messages({
      '@context': CONTEXT,
      '@graph': [{ '@type': 'WebPage', publisher: { '@type': 'GovernmentOrganization', name: 'SBA' } }]
    }),
    []
  );
});

test('the gate applies Google breadcrumb and FAQ requirements', () => {
  assert.deepEqual(
    messages({
      '@context': CONTEXT,
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home' },
        { '@type': 'ListItem', position: 3, name: 'Page', item: 'https://ravonics.com/page.html' }
      ]
    }),
    [
      '$.itemListElement[0]: breadcrumb entry needs an absolute item URL',
      '$.itemListElement[1]: position must be 2, found 3'
    ]
  );
  assert.deepEqual(
    messages({
      '@context': CONTEXT,
      '@type': 'FAQPage',
      mainEntity: [{ '@type': 'Question', name: 'Who?', acceptedAnswer: { '@type': 'Answer' } }]
    }),
    ['$.mainEntity[0]: Question needs an acceptedAnswer with text']
  );
});

test('the sitewide Organization and breadcrumbs validate clean', () => {
  assert.deepEqual(messages(organizationSchema), []);
  assert.ok(organizationSchema.hasCertification, 'Organization carries the held SBA HUBZone certification');
  assert.equal(organizationSchema.hasCertification.validThrough, undefined, 'no end date is published');
  assert.deepEqual(messages(breadcrumbSchema('/reports/example.html', 'Example | Ravonics')), []);
});

test('every legacy page head, as the build assembles it, has valid JSON-LD', () => {
  const pages = collectLiveRoutes().filter((page) => !page.editorial);
  assert.ok(pages.length > 40, `found ${pages.length} legacy pages`);
  const problems = [];
  for (const page of pages) {
    const markup = `${completeServiceSchemas(page.html, page.route, record)}\n${sitewideSchemaMarkup(page.route, page.title, page.html)}`;
    const blocks = jsonLdBlocks(markup);
    if (blocks.length === 0) problems.push(`${page.route}: no JSON-LD`);
    for (const block of blocks) {
      if (block.error) problems.push(`${page.route} block ${block.index}: ${block.error}`);
      else
        for (const finding of validateDocument(block.value))
          problems.push(`${page.route} block ${block.index} ${finding.path}: ${finding.message}`);
    }
  }
  assert.deepEqual(problems, []);
});
