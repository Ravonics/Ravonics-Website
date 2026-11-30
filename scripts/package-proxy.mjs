#!/usr/bin/env node
/**
 * Package proxy/ as the Azure Functions deployment zip (ADR 0002, proxy:package).
 *
 *   node scripts/package-proxy.mjs <out-dir>
 *
 * Copies host.json, package.json, package-lock.json and src/ into a clean
 * staging directory, installs production dependencies there with `npm ci
 * --omit=dev`, and writes <out-dir>/ravonics-lead-proxy.zip plus
 * <out-dir>/proxy.env (PROXY_VERSION=<package version>, a GitLab dotenv
 * report). The zip carries build-info.json ({commit, version}; commit from
 * CI_COMMIT_SHA, "local" outside CI), which /health reports, so the deployed
 * package proves its own commit. Tests, local settings and the README never
 * enter the zip.
 *
 * The zip is written here rather than with zip(1) because the CI image has no
 * zip binary and no package manager. Entries are sorted and carry a fixed
 * timestamp, so the same tree always yields the same bytes.
 */
import { execFileSync } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PROXY = path.join(ROOT, 'proxy');
const INCLUDE = ['host.json', 'package.json', 'package-lock.json', 'src'];
const ZIP_NAME = 'ravonics-lead-proxy.zip';
// 1980-01-01 00:00 in MS-DOS date/time format: the earliest a zip can hold.
const DOS_TIME = 0;
const DOS_DATE = (0 << 9) | (1 << 5) | 1;

async function collectFiles(dir, prefix = '') {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectFiles(abs, rel)));
    } else if (entry.isFile()) {
      files.push({ rel, abs });
    } else if (entry.isSymbolicLink()) {
      throw new Error(`refusing to package a symbolic link: ${rel}`);
    }
  }
  return files;
}

function buildZip(entries) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const { name, data } of entries) {
    const nameBytes = Buffer.from(name, 'utf8');
    const compressed = zlib.deflateRawSync(data, { level: 9 });
    const crc = zlib.crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4); // version needed
    local.writeUInt16LE(0x0800, 6); // UTF-8 names
    local.writeUInt16LE(8, 8); // deflate
    local.writeUInt16LE(DOS_TIME, 10);
    local.writeUInt16LE(DOS_DATE, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(compressed.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBytes.length, 26);
    local.writeUInt16LE(0, 28);
    locals.push(local, nameBytes, compressed);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE((3 << 8) | 20, 4); // made by Unix, spec 2.0
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt16LE(DOS_TIME, 12);
    central.writeUInt16LE(DOS_DATE, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(compressed.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBytes.length, 28);
    central.writeUInt16LE(0, 30); // extra
    central.writeUInt16LE(0, 32); // comment
    central.writeUInt16LE(0, 34); // disk
    central.writeUInt16LE(0, 36); // internal attributes
    central.writeUInt32LE((0o100644 << 16) >>> 0, 38); // regular file, rw-r--r--
    central.writeUInt32LE(offset, 42);
    centrals.push(central, nameBytes);

    offset += local.length + nameBytes.length + compressed.length;
  }
  if (entries.length > 0xffff || offset > 0xffffffff) {
    throw new Error('package exceeds the classic zip limits; refusing to write a ZIP64 archive');
  }
  const centralSize = centrals.reduce((sum, b) => sum + b.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralSize, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, ...centrals, end]);
}

async function main() {
  const outDir = process.argv[2];
  if (!outDir) {
    console.error('usage: node scripts/package-proxy.mjs <out-dir>');
    process.exit(2);
  }
  const stage = await fs.mkdtemp(path.join(os.tmpdir(), 'ravonics-proxy-'));
  try {
    for (const item of INCLUDE) {
      await fs.cp(path.join(PROXY, item), path.join(stage, item), { recursive: true });
    }
    const { version } = JSON.parse(await fs.readFile(path.join(PROXY, 'package.json'), 'utf8'));
    if (!/^[0-9A-Za-z.+-]{1,64}$/.test(String(version || ''))) {
      throw new Error(`proxy/package.json has no usable version: ${version}`);
    }
    const ciCommit = process.env.CI_COMMIT_SHA || '';
    if (ciCommit && !/^[0-9a-f]{7,64}$/.test(ciCommit)) {
      throw new Error(`CI_COMMIT_SHA is not a commit id: ${ciCommit}`);
    }
    await fs.writeFile(
      path.join(stage, 'build-info.json'),
      `${JSON.stringify({ commit: ciCommit || 'local', version })}\n`
    );
    execFileSync('npm', ['ci', '--omit=dev', '--ignore-scripts', '--no-audit', '--no-fund'], {
      cwd: stage,
      stdio: 'inherit'
    });
    const files = (await collectFiles(stage)).sort((a, b) => (a.rel < b.rel ? -1 : a.rel > b.rel ? 1 : 0));
    const entries = [];
    for (const f of files) {
      entries.push({ name: f.rel, data: await fs.readFile(f.abs) });
    }
    if (!entries.some((e) => e.name === 'host.json') || !entries.some((e) => e.name === 'src/index.js')) {
      throw new Error('package is missing host.json or src/index.js');
    }
    if (!entries.some((e) => e.name.startsWith('node_modules/@azure/functions/'))) {
      throw new Error('package is missing the @azure/functions runtime dependency');
    }
    if (!entries.some((e) => e.name === 'build-info.json')) {
      throw new Error('package is missing build-info.json');
    }
    const zip = buildZip(entries);
    await fs.mkdir(outDir, { recursive: true });
    await fs.writeFile(path.join(outDir, ZIP_NAME), zip);
    await fs.writeFile(path.join(outDir, 'proxy.env'), `PROXY_VERSION=${version}\n`);
    console.log(
      `Wrote ${path.join(outDir, ZIP_NAME)}: ${entries.length} files, ${zip.length} bytes, version ${version}`
    );
  } finally {
    await fs.rm(stage, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(`package-proxy: ${err && err.message ? err.message : String(err)}`);
  process.exit(1);
});
