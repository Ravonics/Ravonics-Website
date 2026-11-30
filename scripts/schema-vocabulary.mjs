#!/usr/bin/env node
/**
 * Pins the schema.org vocabulary the structured-data gate validates against
 * (Ravonics/Ravonics-Website#10).
 *
 * Downloads one schema.org release, checks its SHA-256, and writes the compact
 * class and property map in src/data/schema-vocabulary.json: every class with its
 * parent classes, every property with its domain and range. Only the schema.org
 * terms are kept. The gate never touches the network; updating the vocabulary is
 * a reviewed change to this pin.
 *
 * Usage: node scripts/schema-vocabulary.mjs --version 30.1 --sha256 <hex>
 */

import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';

const OUTPUT = new URL('../src/data/schema-vocabulary.json', import.meta.url);
const PREFIX = 'schema:';

function argument(name) {
  const index = process.argv.indexOf(`--${name}`);
  const value = index === -1 ? undefined : process.argv[index + 1];
  if (!value) throw new Error(`missing --${name}`);
  return value;
}

function ids(value) {
  return (Array.isArray(value) ? value : value ? [value] : [])
    .map((entry) => entry['@id'])
    .filter((id) => typeof id === 'string' && id.startsWith(PREFIX))
    .map((id) => id.slice(PREFIX.length))
    .sort();
}

function types(node) {
  const type = node['@type'];
  return Array.isArray(type) ? type : [type];
}

const version = argument('version');
const expectedSha256 = argument('sha256');
const source = `https://schema.org/version/${version}/schemaorg-current-https.jsonld`;

const response = await fetch(source);
if (!response.ok) throw new Error(`${source}: HTTP ${response.status}`);
const body = Buffer.from(await response.arrayBuffer());
const sha256 = createHash('sha256').update(body).digest('hex');
if (sha256 !== expectedSha256) throw new Error(`${source}: sha256 ${sha256}, expected ${expectedSha256}`);

let graph;
try {
  graph = JSON.parse(body.toString('utf8'))['@graph'];
} catch (error) {
  throw new Error(`${source}: not JSON: ${error.message}`);
}
if (!Array.isArray(graph)) throw new Error(`${source}: no @graph`);

const classes = {};
const properties = {};
for (const node of graph) {
  const id = node['@id'];
  if (typeof id !== 'string' || !id.startsWith(PREFIX)) continue;
  const name = id.slice(PREFIX.length);
  const nodeTypes = types(node);
  if (nodeTypes.includes('rdfs:Class') || nodeTypes.includes('schema:DataType')) {
    classes[name] = ids(node['rdfs:subClassOf']);
  } else if (nodeTypes.includes('rdf:Property')) {
    properties[name] = {
      domain: ids(node['schema:domainIncludes']),
      range: ids(node['schema:rangeIncludes'])
    };
  }
}

const sorted = (record) => Object.fromEntries(Object.entries(record).sort(([a], [b]) => a.localeCompare(b)));
const lines = (record) =>
  Object.entries(sorted(record))
    .map(([key, value]) => `    ${JSON.stringify(key)}: ${JSON.stringify(value)}`)
    .join(',\n');

await writeFile(
  OUTPUT,
  [
    '{',
    `  "source": ${JSON.stringify(source)},`,
    `  "version": ${JSON.stringify(version)},`,
    `  "sha256": ${JSON.stringify(sha256)},`,
    '  "classes": {',
    lines(classes),
    '  },',
    '  "properties": {',
    lines(properties),
    '  }',
    '}',
    ''
  ].join('\n')
);
console.log(
  `schema.org ${version}: ${Object.keys(classes).length} classes, ${Object.keys(properties).length} properties`
);
