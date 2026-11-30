/**
 * schema.org vocabulary gate for the site's JSON-LD (Ravonics/Ravonics-Website#10).
 *
 * Checks what the schema.org validator and Google's Rich Results Test check
 * first: every @type is a schema.org type, and every property is defined for at
 * least one of the node's types or their supertypes (schema.org's own
 * "UNKNOWN_FIELD" warning). On top of that it checks the fields Google requires
 * for the two rich-result types the site emits, BreadcrumbList and FAQPage.
 *
 * The vocabulary is a pinned snapshot of a schema.org release, written by
 * scripts/schema-org-vocabulary.mjs, so the gate runs offline in CI.
 */
import { readFileSync } from 'node:fs';

export interface SchemaVocabulary {
  version: string;
  source: string;
  /** Type name to its direct supertypes. */
  types: Record<string, string[]>;
  /** Property name to the types it is defined on (schema:domainIncludes). */
  properties: Record<string, string[]>;
}

type JsonObject = Record<string, unknown>;

const SCHEMA_CONTEXTS = new Set([
  'https://schema.org',
  'https://schema.org/',
  'http://schema.org',
  'http://schema.org/'
]);
/** JSON-LD keywords that may appear on a node; they are not schema.org properties. */
const KEYWORDS = new Set(['@context', '@type', '@id', '@graph']);

const VOCABULARY_FILE = new URL('../data/schema-org-vocabulary.json', import.meta.url);

export function loadSchemaVocabulary(): SchemaVocabulary {
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(VOCABULARY_FILE, 'utf8'));
  } catch (error) {
    throw new Error(
      `Cannot read the schema.org vocabulary at ${VOCABULARY_FILE.pathname}: ${(error as Error).message}`
    );
  }
  const vocabulary = parsed as Partial<SchemaVocabulary>;
  if (typeof vocabulary.version !== 'string' || !vocabulary.types || !vocabulary.properties) {
    throw new Error(
      `${VOCABULARY_FILE.pathname} is not a schema.org vocabulary snapshot; regenerate it with npm run schema:vocabulary`
    );
  }
  return vocabulary as SchemaVocabulary;
}

function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const asList = (value: unknown): unknown[] => (Array.isArray(value) ? value : [value]);

/** A type name as written in the markup: "Organization" or "https://schema.org/Organization". */
function typeName(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  return value.replace(/^(https?:\/\/schema\.org\/|schema:)/, '');
}

export class SchemaValidator {
  private readonly ancestors = new Map<string, Set<string>>();
  private readonly vocabulary: SchemaVocabulary;

  constructor(vocabulary: SchemaVocabulary) {
    this.vocabulary = vocabulary;
  }

  get version(): string {
    return this.vocabulary.version;
  }

  /** The type and every supertype, following rdfs:subClassOf. */
  private lineage(type: string): Set<string> {
    const cached = this.ancestors.get(type);
    if (cached) return cached;
    const lineage = new Set<string>([type]);
    const pending = [...(this.vocabulary.types[type] ?? [])];
    while (pending.length > 0) {
      const next = pending.pop() as string;
      if (lineage.has(next)) continue;
      lineage.add(next);
      pending.push(...(this.vocabulary.types[next] ?? []));
    }
    this.ancestors.set(type, lineage);
    return lineage;
  }

  /**
   * Problems in one parsed JSON-LD block, each prefixed with its JSON path.
   * An empty list means the block is clean.
   */
  validate(block: unknown, label = '$'): string[] {
    const issues: string[] = [];
    const roots = Array.isArray(block)
      ? block.map((node, index) => [node, `${label}[${index}]`] as const)
      : [[block, label] as const];
    for (const [root, path] of roots) {
      if (!isObject(root)) {
        issues.push(`${path}: a JSON-LD block must be an object`);
        continue;
      }
      if (typeof root['@context'] !== 'string' || !SCHEMA_CONTEXTS.has(root['@context'])) {
        issues.push(
          `${path}: @context must be https://schema.org, found ${JSON.stringify(root['@context'])}`
        );
      }
      const graph = root['@graph'];
      if (Array.isArray(graph))
        graph.forEach((node, index) => this.node(node, `${path}.@graph[${index}]`, issues));
      else this.node(root, path, issues);
    }
    return issues;
  }

  private node(value: unknown, path: string, issues: string[]): void {
    if (Array.isArray(value)) {
      value.forEach((entry, index) => this.node(entry, `${path}[${index}]`, issues));
      return;
    }
    if (!isObject(value)) return;

    const declared = value['@type'];
    const types: string[] = [];
    if (declared !== undefined) {
      for (const raw of asList(declared)) {
        const name = typeName(raw);
        if (name && this.vocabulary.types[name]) types.push(name);
        else issues.push(`${path}: @type ${JSON.stringify(raw)} is not a schema.org ${this.version} type`);
      }
    }

    if (types.length > 0) {
      const lineage = new Set(types.flatMap((type) => [...this.lineage(type)]));
      for (const key of Object.keys(value)) {
        if (KEYWORDS.has(key)) continue;
        const domains = this.vocabulary.properties[key];
        if (!domains) issues.push(`${path}.${key}: not a schema.org ${this.version} property`);
        else if (!domains.some((domain) => lineage.has(domain)))
          issues.push(
            `${path}.${key}: not a property of ${types.join(' or ')} in schema.org ${this.version}`
          );
      }
      this.richResultRequirements(types, value, path, issues);
    }

    for (const [key, child] of Object.entries(value)) {
      if (key !== '@context') this.node(child, `${path}.${key}`, issues);
    }
  }

  /** Google's required fields for the rich-result types this site emits. */
  private richResultRequirements(types: string[], node: JsonObject, path: string, issues: string[]): void {
    const text = (value: unknown) => typeof value === 'string' && value.trim().length > 0;
    if (types.includes('BreadcrumbList')) {
      const items = asList(node.itemListElement).filter(isObject);
      if (items.length === 0) issues.push(`${path}: BreadcrumbList needs itemListElement entries`);
      items.forEach((item, index) => {
        const at = `${path}.itemListElement[${index}]`;
        if (item['@type'] !== 'ListItem') issues.push(`${at}: breadcrumb entries must be ListItem`);
        if (item.position !== index + 1) issues.push(`${at}: position must be ${index + 1}`);
        if (!text(item.name)) issues.push(`${at}: name is required`);
        const last = index === items.length - 1;
        if (!last && !text(item.item) && !(isObject(item.item) && text(item.item['@id'])))
          issues.push(`${at}: item (URL) is required on every entry but the last`);
      });
    }
    if (types.includes('FAQPage')) {
      const questions = asList(node.mainEntity).filter(isObject);
      if (questions.length === 0) issues.push(`${path}: FAQPage needs mainEntity questions`);
      questions.forEach((question, index) => {
        const at = `${path}.mainEntity[${index}]`;
        if (question['@type'] !== 'Question') issues.push(`${at}: FAQ entries must be Question`);
        if (!text(question.name)) issues.push(`${at}: name (the question) is required`);
        const answer = question.acceptedAnswer;
        if (!isObject(answer) || answer['@type'] !== 'Answer' || !text(answer.text))
          issues.push(`${at}: acceptedAnswer must be an Answer with text`);
      });
    }
  }
}

const JSON_LD_PATTERN = /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;

/** Every JSON-LD block in an HTML document, parsed; a block that is not JSON is a problem. */
export function jsonLdBlocks(markup: string): unknown[] {
  return [...markup.matchAll(JSON_LD_PATTERN)].map((match, index) => {
    try {
      return JSON.parse(match[1]);
    } catch (error) {
      throw new Error(`JSON-LD block ${index + 1} is not valid JSON: ${(error as Error).message}`);
    }
  });
}
