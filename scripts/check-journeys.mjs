#!/usr/bin/env node
// check-journeys.mjs — build-time twin of the sitemap viewer's runtime
// validateJourneys() (dist/sitemap/index.html, __JOURNEYS_START__ block).
//
// WHAT: validates dist/sitemap/journeys.json against dist/sitemap/graph.json:
//   every journey step must resolve to a graph node file, rationale lines must
//   match steps one-to-one, and the terminal flag/note shape must hold.
//   Unknown steps and src/ build-source steps FAIL the check (exit 1) so CI
//   catches what the viewer would otherwise silently hide from its selects.
//
// WHEN TO RUN: after `npm run sitemap:graph` rebuilds graph.json (a regen that
//   rewires links can orphan journey steps), and alongside `npm run
//   routes:check`. Chained in `test:all` directly after routes:check, so the
//   ledger check and the journeys overlay check stay green together.
//
// METHOD (zero-dep, in the style of scripts/site-quality.mjs): node set is the
//   graph.json `file` keys (manifest pages plus captured:false Astro-route
//   leaves such as insights/flagships/*). Directory routes, externals, and
//   assets can never be node files, so any step that is not a node file is
//   reported as unknown. Mirrors the viewer contract exactly: >= 2 steps per
//   journey, rationale length === steps length, terminal boolean, non-empty
//   terminalNote, unique persona/journey tags.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GRAPH = path.join(ROOT, 'dist', 'sitemap', 'graph.json');
const JOURNEYS = path.join(ROOT, 'dist', 'sitemap', 'journeys.json');

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    return { __readError: `${file}: ${error.message}` };
  }
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

const errors = [];

const graph = readJson(GRAPH);
if (graph.__readError) {
  errors.push(graph.__readError);
}
const nodes = Array.isArray(graph.nodes) ? graph.nodes : null;
if (!nodes) {
  errors.push(`${GRAPH}: expected a nodes array`);
}
const known = new Set((nodes || []).map((node) => node && node.file).filter(Boolean));

const data = readJson(JOURNEYS);
if (data.__readError) {
  errors.push(data.__readError);
}
const personas = data.personas;
if (!Array.isArray(personas) || personas.length === 0) {
  errors.push(`${JOURNEYS}: expected a non-empty personas array`);
}

let journeyCount = 0;
let stepCount = 0;
if (Array.isArray(personas)) {
  const seen = new Set();
  for (const persona of personas) {
    const personaId = persona && persona.id;
    if (!isNonEmptyString(personaId)) errors.push('persona: missing id');
    if (!isNonEmptyString(persona && persona.label)) errors.push(`${personaId || 'persona'}: missing label`);
    if (!isNonEmptyString(persona && persona.goal)) errors.push(`${personaId || 'persona'}: missing goal`);
    const journeys = persona && persona.journeys;
    if (!Array.isArray(journeys) || journeys.length === 0) {
      errors.push(`${personaId || 'persona'}: expected a non-empty journeys array`);
      continue;
    }
    for (const journey of journeys) {
      const tag = `${personaId}/${journey && journey.id}`;
      if (seen.has(tag)) errors.push(`${tag}: duplicate journey id`);
      seen.add(tag);
      if (!isNonEmptyString(journey && journey.id)) errors.push(`${tag}: missing journey id`);
      if (!isNonEmptyString(journey && journey.title)) errors.push(`${tag}: missing title`);
      const steps = journey && journey.steps;
      if (!Array.isArray(steps)) {
        errors.push(`${tag}: steps is not an array`);
        continue;
      }
      journeyCount += 1;
      stepCount += steps.length;
      if (steps.length < 2) errors.push(`${tag}: fewer than 2 steps`);
      for (const step of steps) {
        if (!isNonEmptyString(step)) {
          errors.push(`${tag}: empty step entry`);
          continue;
        }
        if (String(step).startsWith('src/')) errors.push(`${tag}: src build source step ${step}`);
        else if (!known.has(step)) errors.push(`${tag}: unknown step file ${step}`);
      }
      const rationale = journey && journey.rationale;
      if (!Array.isArray(rationale) || rationale.length !== steps.length) {
        errors.push(
          `${tag}: rationale lines ${Array.isArray(rationale) ? rationale.length : 'n/a'} do not match steps ${steps.length}`
        );
      } else {
        rationale.forEach((line, index) => {
          if (!isNonEmptyString(line)) errors.push(`${tag}: rationale line ${index + 1} is empty`);
        });
      }
      if (typeof (journey && journey.terminal) !== 'boolean')
        errors.push(`${tag}: terminal flag is not boolean`);
      if (!isNonEmptyString(journey && journey.terminalNote)) errors.push(`${tag}: missing terminal note`);
    }
  }
}

if (errors.length) {
  for (const error of errors) console.error(`journeys:check: ${error}`);
  console.error(
    `journeys:check FAILED: ${errors.length} problem${errors.length === 1 ? '' : 's'} in ${JOURNEYS}`
  );
  process.exit(1);
}

console.log(
  `journeys:check OK: ${journeyCount} journeys, ${stepCount} steps across ${(personas || []).length} personas resolve to ${known.size} graph nodes.`
);
