/**
 * Structured-data gate (Ravonics/Ravonics-Website#10).
 *
 * Checks JSON-LD against the pinned schema.org vocabulary
 * (src/data/schema-vocabulary.json, written by scripts/schema-vocabulary.mjs) the
 * way the schema.org validator does: every @type is a schema.org class, and every
 * property is defined for the node's type or one of its parents. Typed values must
 * fit the property's range. On top of that it applies Google's required fields for
 * the rich-result types this site uses (BreadcrumbList, FAQPage), so the gate holds
 * without the Google Rich Results Test, which needs a signed-in Google account.
 */

export interface SchemaVocabulary {
  version: string;
  classes: Record<string, string[]>;
  properties: Record<string, { domain: string[]; range: string[] }>;
}

export interface SchemaFinding {
  path: string;
  message: string;
}

export interface JsonLdBlock {
  index: number;
  value?: unknown;
  error?: string;
}

type JsonObject = Record<string, unknown>;

const SCHEMA_CONTEXTS = new Set([
  'https://schema.org',
  'https://schema.org/',
  'http://schema.org',
  'http://schema.org/'
]);
const KEYWORDS = new Set(['@context', '@type', '@id', '@graph', '@value', '@language']);
const TERM_PREFIXES = ['https://schema.org/', 'http://schema.org/', 'schema:'];
/**
 * Properties validator.schema.org accepts on any type, although the vocabulary
 * lists a narrower domain. Probed 2026-11-30: additionalProperty on a Service gave
 * no finding, while naics on a Service gave UNKNOWN_FIELD. The capability pages
 * carry their NAICS codes as Service additionalProperty values.
 */
const ANY_DOMAIN_PROPERTIES = new Set(['additionalProperty']);
const JSON_LD_SCRIPT = /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;

function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function list(value: unknown): unknown[] {
  return Array.isArray(value) ? value : value === undefined ? [] : [value];
}

function term(name: string): string {
  const prefix = TERM_PREFIXES.find((candidate) => name.startsWith(candidate));
  return prefix ? name.slice(prefix.length) : name;
}

/** Every JSON-LD script block in an HTML document, parsed, with the parse error of a broken one. */
export function jsonLdBlocks(markup: string): JsonLdBlock[] {
  return [...markup.matchAll(JSON_LD_SCRIPT)].map((match, index) => {
    try {
      return { index, value: JSON.parse(match[1]) as unknown };
    } catch (error) {
      return { index, error: (error as Error).message };
    }
  });
}

export function createSchemaValidator(vocabulary: SchemaVocabulary) {
  const lineage = new Map<string, Set<string>>();

  /** The class and all its schema.org ancestors. */
  function ancestors(type: string): Set<string> {
    const cached = lineage.get(type);
    if (cached) return cached;
    const result = new Set<string>([type]);
    lineage.set(type, result);
    for (const parent of vocabulary.classes[type] ?? [])
      for (const name of ancestors(parent)) result.add(name);
    return result;
  }

  function nodeTypes(node: JsonObject, path: string, findings: SchemaFinding[]): string[] {
    const types: string[] = [];
    for (const raw of list(node['@type'])) {
      if (typeof raw !== 'string') {
        findings.push({ path, message: '@type must be a string' });
        continue;
      }
      const type = term(raw);
      if (vocabulary.classes[type]) types.push(type);
      else findings.push({ path, message: `"${raw}" is not a schema.org type` });
    }
    return types;
  }

  function fitsRange(types: string[], range: string[]): boolean {
    return range.length === 0 || types.some((type) => range.some((allowed) => ancestors(type).has(allowed)));
  }

  function validateNode(node: JsonObject, path: string, findings: SchemaFinding[]): void {
    const properties = Object.keys(node).filter((key) => !key.startsWith('@'));
    for (const key of Object.keys(node))
      if (key.startsWith('@') && !KEYWORDS.has(key))
        findings.push({ path, message: `unsupported JSON-LD keyword "${key}"` });
    if ('@value' in node) return;
    if (node['@type'] === undefined) {
      if (properties.length > 0) findings.push({ path, message: 'node has properties but no @type' });
      return;
    }
    const types = nodeTypes(node, path, findings);
    const label = types.join(', ');
    if (types.includes('BreadcrumbList')) checkBreadcrumbs(node, path, findings);
    if (types.includes('FAQPage')) checkFaq(node, path, findings);

    for (const key of properties) {
      const name = term(key);
      const definition = vocabulary.properties[name];
      const propertyPath = `${path}.${key}`;
      if (!definition) {
        findings.push({ path: propertyPath, message: `"${key}" is not a schema.org property` });
        continue;
      }
      if (
        types.length > 0 &&
        definition.domain.length > 0 &&
        !ANY_DOMAIN_PROPERTIES.has(name) &&
        !fitsRange(types, definition.domain)
      ) {
        findings.push({
          path: propertyPath,
          message: `"${key}" is not a property of ${label} (schema.org domain: ${definition.domain.join(', ')})`
        });
      }
      list(node[key]).forEach((value, index) => {
        const valuePath = Array.isArray(node[key]) ? `${propertyPath}[${index}]` : propertyPath;
        if (!isObject(value)) return;
        if (value['@type'] !== undefined) {
          const valueTypes = list(value['@type'])
            .filter((type): type is string => typeof type === 'string')
            .map(term)
            .filter((type) => vocabulary.classes[type]);
          if (valueTypes.length > 0 && !fitsRange(valueTypes, definition.range)) {
            findings.push({
              path: valuePath,
              message: `${valueTypes.join(', ')} is not a valid value of "${key}" (schema.org range: ${definition.range.join(', ')})`
            });
          }
        }
        validateNode(value, valuePath, findings);
      });
    }
  }

  /** Google's required fields for breadcrumb rich results. */
  function checkBreadcrumbs(node: JsonObject, path: string, findings: SchemaFinding[]): void {
    const items = list(node.itemListElement);
    if (items.length === 0) findings.push({ path, message: 'BreadcrumbList needs itemListElement entries' });
    items.forEach((item, index) => {
      const itemPath = `${path}.itemListElement[${index}]`;
      if (!isObject(item)) {
        findings.push({ path: itemPath, message: 'breadcrumb entry must be a ListItem object' });
        return;
      }
      if (item.position !== index + 1)
        findings.push({
          path: itemPath,
          message: `position must be ${index + 1}, found ${String(item.position)}`
        });
      if (typeof item.name !== 'string' || item.name.trim() === '')
        findings.push({ path: itemPath, message: 'breadcrumb entry needs a name' });
      const last = index === items.length - 1;
      const target = isObject(item.item) ? item.item['@id'] : item.item;
      if (!last && (typeof target !== 'string' || !/^https?:\/\//.test(target)))
        findings.push({ path: itemPath, message: 'breadcrumb entry needs an absolute item URL' });
    });
  }

  /** Google's required fields for FAQ rich results. */
  function checkFaq(node: JsonObject, path: string, findings: SchemaFinding[]): void {
    const questions = list(node.mainEntity);
    if (questions.length === 0) findings.push({ path, message: 'FAQPage needs mainEntity questions' });
    questions.forEach((question, index) => {
      const questionPath = `${path}.mainEntity[${index}]`;
      if (!isObject(question) || term(String(question['@type'])) !== 'Question') {
        findings.push({ path: questionPath, message: 'FAQPage mainEntity entries must be Question objects' });
        return;
      }
      if (typeof question.name !== 'string' || question.name.trim() === '')
        findings.push({ path: questionPath, message: 'Question needs a name' });
      const answer = question.acceptedAnswer;
      if (!isObject(answer) || typeof answer.text !== 'string' || answer.text.trim() === '')
        findings.push({ path: questionPath, message: 'Question needs an acceptedAnswer with text' });
    });
  }

  /** Validate one parsed JSON-LD block: a node, an array of nodes, or a node with @graph. */
  function validateDocument(value: unknown, path = '$'): SchemaFinding[] {
    const findings: SchemaFinding[] = [];
    const roots = Array.isArray(value) ? value : [value];
    roots.forEach((root, index) => {
      const rootPath = Array.isArray(value) ? `${path}[${index}]` : path;
      if (!isObject(root)) {
        findings.push({ path: rootPath, message: 'JSON-LD block must hold objects' });
        return;
      }
      if (typeof root['@context'] !== 'string' || !SCHEMA_CONTEXTS.has(root['@context']))
        findings.push({ path: rootPath, message: '@context must be https://schema.org' });
      if (Array.isArray(root['@graph'])) {
        root['@graph'].forEach((entry, entryIndex) => {
          const entryPath = `${rootPath}.@graph[${entryIndex}]`;
          if (isObject(entry)) validateNode(entry, entryPath, findings);
          else findings.push({ path: entryPath, message: '@graph entries must be objects' });
        });
      } else {
        validateNode(root, rootPath, findings);
      }
    });
    return findings;
  }

  /** Every top-level and nested @type in a block, for reporting what a page declares. */
  function typesIn(value: unknown, into = new Set<string>()): Set<string> {
    if (Array.isArray(value)) value.forEach((entry) => typesIn(entry, into));
    else if (isObject(value)) {
      for (const type of list(value['@type'])) if (typeof type === 'string') into.add(term(type));
      for (const [key, entry] of Object.entries(value)) if (key !== '@type') typesIn(entry, into);
    }
    return into;
  }

  return { validateDocument, typesIn };
}
