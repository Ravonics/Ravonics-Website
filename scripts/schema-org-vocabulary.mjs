/**
 * Writes src/data/schema-org-vocabulary.json, the schema.org vocabulary the
 * structured-data gate checks every JSON-LD block against
 * (src/lib/schema-vocabulary.ts, Ravonics/Ravonics-Website#10).
 *
 * The release is pinned so the gate is reproducible offline in CI. To move to a
 * newer schema.org release, change SCHEMA_ORG_VERSION, run
 * `npm run schema:vocabulary`, and commit the regenerated file.
 */
import { writeFile } from 'node:fs/promises';

export const SCHEMA_ORG_VERSION = '30.1';
const SOURCE = `https://raw.githubusercontent.com/schemaorg/schemaorg/main/data/releases/${SCHEMA_ORG_VERSION}/schemaorg-current-https.jsonld`;
const OUTPUT = new URL('../src/data/schema-org-vocabulary.json', import.meta.url);

/**
 * Domains validator.schema.org accepts beyond the release's domainIncludes, so
 * the gate warns exactly where the official validator does. Each entry is
 * evidence, not preference: probed on 2026-11-30 with Organization, Person,
 * WebPage and Service nodes, validator.schema.org gave no warning for
 * additionalProperty on any of them (it does warn, UNKNOWN_FIELD, for
 * validFrom or issuedBy on Service).
 */
const VALIDATOR_DOMAIN_EXTENSIONS = { additionalProperty: ['Thing'] };

const asList = (value) => (value === undefined ? [] : Array.isArray(value) ? value : [value]);
const schemaName = (id) =>
  typeof id === 'string' && id.startsWith('schema:') ? id.slice('schema:'.length) : null;
const names = (value) =>
  asList(value)
    .map((entry) => schemaName(entry?.['@id']))
    .filter(Boolean)
    .sort();

async function fetchRelease() {
  let response;
  try {
    response = await fetch(SOURCE);
  } catch (error) {
    throw new Error(
      `Could not reach the schema.org ${SCHEMA_ORG_VERSION} release at ${SOURCE}: ${error.message}`
    );
  }
  if (!response.ok)
    throw new Error(`schema.org release ${SCHEMA_ORG_VERSION}: HTTP ${response.status} from ${SOURCE}`);
  const release = await response.json();
  if (!Array.isArray(release?.['@graph']))
    throw new Error(`schema.org release ${SCHEMA_ORG_VERSION} has no @graph`);
  return release['@graph'];
}

const graph = await fetchRelease();
const types = {};
const properties = {};
for (const node of graph) {
  const name = schemaName(node['@id']);
  if (!name) continue;
  const kinds = asList(node['@type']);
  if (kinds.includes('rdfs:Class')) types[name] = names(node['rdfs:subClassOf']);
  if (kinds.includes('rdf:Property')) properties[name] = names(node['schema:domainIncludes']);
}
for (const [property, domains] of Object.entries(VALIDATOR_DOMAIN_EXTENSIONS)) {
  if (!properties[property])
    throw new Error(`schema.org release ${SCHEMA_ORG_VERSION} no longer defines ${property}`);
  properties[property] = [...new Set([...properties[property], ...domains])].sort();
}
if (!types.Thing || !types.Organization || !properties.name) {
  throw new Error(
    `schema.org release ${SCHEMA_ORG_VERSION} is missing core terms (Thing, Organization, name)`
  );
}

const sorted = (record) => Object.fromEntries(Object.entries(record).sort(([a], [b]) => a.localeCompare(b)));
const vocabulary = {
  version: SCHEMA_ORG_VERSION,
  source: SOURCE,
  types: sorted(types),
  properties: sorted(properties)
};
await writeFile(OUTPUT, `${JSON.stringify(vocabulary, null, 0).replace(/\],"/g, '],\n"')}\n`);
console.log(
  `schema.org ${SCHEMA_ORG_VERSION}: ${Object.keys(types).length} types, ${Object.keys(properties).length} properties`
);
