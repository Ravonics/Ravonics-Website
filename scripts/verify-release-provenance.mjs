#!/usr/bin/env node

import fs from 'node:fs/promises';
import path from 'node:path';
import { ROOT } from './site-routes.mjs';
import crypto from 'node:crypto';
import { artifactDigest, currentSourceCommit, RELEASE_MANIFEST_PATH } from './release-provenance.mjs';
import { CONCIERGE_CORPUS_PATH } from './build-concierge-corpus.mjs';

const target = path.resolve(process.argv[2] || path.join(ROOT, 'build', 'site'));
const manifestFile = path.join(target, RELEASE_MANIFEST_PATH);
const packageJson = JSON.parse(await fs.readFile(path.join(ROOT, 'package.json'), 'utf8'));
const manifest = JSON.parse(await fs.readFile(manifestFile, 'utf8'));
const expectedSource = process.env.RAVONICS_EXPECTED_SOURCE?.trim() || currentSourceCommit(ROOT);
const actualDigest = await artifactDigest(target);

if (manifest.schemaVersion !== 1) {
  throw new Error(`Unsupported release manifest schema: ${manifest.schemaVersion}`);
}
if (manifest.siteVersion !== packageJson.version) {
  throw new Error(
    `Release version mismatch: expected ${packageJson.version}, received ${manifest.siteVersion}`
  );
}
if (expectedSource !== 'unknown' && manifest.sourceCommit !== expectedSource) {
  throw new Error(`Release source mismatch: expected ${expectedSource}, received ${manifest.sourceCommit}`);
}
if (!/^[a-f0-9]{64}$/.test(manifest.artifactSha256) || manifest.artifactSha256 !== actualDigest) {
  throw new Error(
    `Release artifact digest mismatch: expected ${manifest.artifactSha256}, computed ${actualDigest}`
  );
}

// The concierge answers only from the corpus whose digest the release records.
const corpusBody = await fs.readFile(path.join(target, CONCIERGE_CORPUS_PATH)).catch((error) => {
  throw new Error(`Release has no concierge corpus at ${CONCIERGE_CORPUS_PATH}: ${error.message}`);
});
const corpusDigest = crypto.createHash('sha256').update(corpusBody).digest('hex');
if (manifest.conciergeCorpusSha256 !== corpusDigest) {
  throw new Error(
    `Concierge corpus digest mismatch: manifest ${manifest.conciergeCorpusSha256}, computed ${corpusDigest}`
  );
}

console.log(
  JSON.stringify(
    {
      ok: true,
      target,
      siteVersion: manifest.siteVersion,
      sourceCommit: manifest.sourceCommit,
      artifactSha256: actualDigest,
      conciergeCorpusSha256: corpusDigest
    },
    null,
    2
  )
);
