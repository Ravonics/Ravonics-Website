#!/usr/bin/env node
/**
 * Structured-data gate for the built site (Ravonics/Ravonics-Website#10).
 *
 * Validates every JSON-LD block in every HTML file of the artifact against the
 * pinned schema.org vocabulary (src/lib/schema-validation.ts). Run by site:build
 * on the exact artifact that is published; fails on a parse error, an unknown
 * type or property, a property used outside its type, a value outside its range,
 * or a missing Google-required breadcrumb or FAQ field.
 *
 * Usage: node scripts/validate-structured-data.mjs [build/site]
 */

import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { createSchemaValidator, jsonLdBlocks } from '../src/lib/schema-validation.ts';

const ROOT = path.resolve(new URL('..', import.meta.url).pathname);
const target = path.resolve(process.argv[2] ?? path.join(ROOT, 'build/site'));
const vocabularyFile = path.join(ROOT, 'src/data/schema-vocabulary.json');

async function htmlFiles(directory) {
  let entries;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch (error) {
    throw new Error(`cannot read ${directory}: ${error.message}`);
  }
  const files = [];
  for (const entry of entries) {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await htmlFiles(absolute)));
    else if (entry.isFile() && entry.name.endsWith('.html')) files.push(absolute);
  }
  return files;
}

let vocabulary;
try {
  vocabulary = JSON.parse(await readFile(vocabularyFile, 'utf8'));
} catch (error) {
  throw new Error(`cannot load the schema.org vocabulary ${vocabularyFile}: ${error.message}`);
}
const validator = createSchemaValidator(vocabulary);

const files = (await htmlFiles(target)).sort();
const problems = [];
const typeCounts = new Map();
let blockCount = 0;
let pagesWithJsonLd = 0;

for (const file of files) {
  const relative = path.relative(target, file);
  const blocks = jsonLdBlocks(await readFile(file, 'utf8'));
  if (blocks.length > 0) pagesWithJsonLd += 1;
  for (const block of blocks) {
    blockCount += 1;
    if (block.error) {
      problems.push(`${relative} block ${block.index}: invalid JSON: ${block.error}`);
      continue;
    }
    for (const type of validator.typesIn(block.value)) typeCounts.set(type, (typeCounts.get(type) ?? 0) + 1);
    for (const finding of validator.validateDocument(block.value))
      problems.push(`${relative} block ${block.index} ${finding.path}: ${finding.message}`);
  }
}

const types = [...typeCounts]
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([type, count]) => `${type} ${count}`)
  .join(', ');
console.log(
  `structured data: ${files.length} HTML files, ${pagesWithJsonLd} with JSON-LD, ${blockCount} blocks, schema.org ${vocabulary.version}`
);
console.log(`types: ${types}`);

if (blockCount === 0) problems.push(`${target}: no JSON-LD found; is this the built site?`);
if (problems.length > 0) {
  console.error(`\n${problems.length} structured-data problem(s):`);
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}
console.log('structured data: clean');
