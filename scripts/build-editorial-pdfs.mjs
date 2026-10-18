#!/usr/bin/env node

import fs from 'node:fs/promises';
import { createReadStream, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import http from 'node:http';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';

const ROOT = process.cwd();
const output = path.resolve(process.argv[2] || path.join(ROOT, 'build/site'));
const corpus = JSON.parse(await fs.readFile(path.join(ROOT, 'src/data/editorial-corpus.json'), 'utf8'));

const MIME_TYPES = {
  '.avif': 'image/avif',
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2'
};

async function startStaticServer(root) {
  const server = http.createServer(async (request, response) => {
    try {
      const requestUrl = new URL(request.url || '/', 'http://127.0.0.1');
      const pathname = decodeURIComponent(requestUrl.pathname);
      const rootPath = path.resolve(root);
      let filePath = path.resolve(rootPath, `.${pathname}`);
      if (filePath === rootPath || filePath.endsWith(path.sep)) filePath = path.join(filePath, 'index.html');
      if (!filePath.startsWith(`${rootPath}${path.sep}`)) {
        response.writeHead(403);
        response.end('Forbidden');
        return;
      }
      const stat = await fs.stat(filePath);
      if (!stat.isFile()) throw new Error('Not a file');
      response.writeHead(200, {
        'Cache-Control': 'no-store',
        'Content-Type': MIME_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream'
      });
      createReadStream(filePath).pipe(response);
    } catch {
      response.writeHead(404);
      response.end('Not found');
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  return { server, origin: `http://127.0.0.1:${address.port}` };
}

function runPdf(url, target) {
  return new Promise((resolve, reject) => {
    const child = spawn(
      process.env.CHROME_BIN || 'google-chrome',
      [
        '--headless',
        '--disable-gpu',
        '--no-sandbox',
        '--disable-dev-shm-usage',
        '--no-first-run',
        '--disable-background-networking',
        '--disable-component-update',
        '--disable-sync',
        '--no-pdf-header-footer',
        `--print-to-pdf=${target}`,
        url
      ],
      { stdio: 'inherit' }
    );
    // A browser that prints but never exits must fail the build, not hang it.
    const timer = setTimeout(() => child.kill('SIGKILL'), 120_000);
    child.once('error', (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.once('close', (status) => {
      clearTimeout(timer);
      if (status === 0) resolve();
      else reject(new Error(`Could not render ${url} to PDF.`));
    });
  });
}

function pageCount(file) {
  const result = spawnSync('pdfinfo', [file], { encoding: 'utf8' });
  const pages = result.stdout?.match(/^Pages:\s+(\d+)/m)?.[1];
  if (pages) return Number.parseInt(pages, 10);
  // poppler is not installed (CI runs unprivileged in the Playwright image):
  // count page objects in the PDF itself.
  const raw = readFileSync(file).toString('latin1');
  const count = (raw.match(/\/Type\s*\/Page(?![a-zA-Z])/g) || []).length;
  return count || null;
}

function runTool(command, args) {
  const result = spawnSync(command, args, { stdio: 'ignore' });
  if (result.error || result.status !== 0)
    throw new Error(`${command} failed while recording editorial evidence.`);
}

function normalized(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

async function recordEvidence(brief, target, pages) {
  const reviewRoot = path.join(ROOT, '.astro-magazine', 'reviews', 'pdf', brief.id);
  const pagesDirectory = path.join(reviewRoot, 'pages');
  const textPath = path.join(reviewRoot, 'text.txt');
  const parityPath = path.join(reviewRoot, 'content-parity.json');
  const accessibilityPath = path.join(reviewRoot, 'accessibility.json');
  const contactSheetPath = path.join(reviewRoot, 'contact-sheet.png');
  await fs.rm(reviewRoot, { recursive: true, force: true });
  await fs.mkdir(pagesDirectory, { recursive: true });

  runTool('pdftotext', [target, textPath]);
  runTool('pdftoppm', [
    '-png',
    '-r',
    '72',
    '-f',
    '1',
    '-l',
    String(pages),
    target,
    path.join(pagesDirectory, 'page')
  ]);
  const renderedPages = (await fs.readdir(pagesDirectory)).filter((file) => file.endsWith('.png')).sort();
  runTool('montage', [
    ...renderedPages.map((file) => path.join(pagesDirectory, file)),
    '-tile',
    '6x',
    '-geometry',
    '320x240+6+6',
    contactSheetPath
  ]);

  const extractedText = await fs.readFile(textPath, 'utf8');
  const compactText = normalized(extractedText);
  const missingJobMarkers = brief.pages
    .filter((page) => !compactText.includes(normalized(page.job).slice(0, 64)))
    .map((page) => page.page);
  const parity = {
    expected_pages: brief.target_physical_pages,
    verified_pages: pages,
    extracted_characters: extractedText.length,
    expected_title_present: compactText.includes(normalized(brief.title)),
    missing_job_markers: missingJobMarkers,
    status: pages === brief.target_physical_pages && missingJobMarkers.length === 0 ? 'pass' : 'warn'
  };
  const accessibility = {
    html_edition: 'canonical accessible representative',
    pdf_tagged_structure: 'not verified',
    text_extraction: 'pass',
    warning: 'Tagged-PDF specialist review remains required before claiming PDF accessibility conformance.',
    status: 'warn'
  };
  await fs.writeFile(parityPath, `${JSON.stringify(parity, null, 2)}\n`);
  await fs.writeFile(accessibilityPath, `${JSON.stringify(accessibility, null, 2)}\n`);

  const pdfSha256 = createHash('sha256')
    .update(await fs.readFile(target))
    .digest('hex');
  const recordPath = path.join(ROOT, '.astro-magazine', 'briefs', `${brief.id}.json`);
  const record = JSON.parse(await fs.readFile(recordPath, 'utf8'));
  record.artifact_evidence = {
    ...record.artifact_evidence,
    build_identity: `pdf-${pdfSha256.slice(0, 16)}`,
    pdf_sha256: pdfSha256,
    verified_page_count: pages,
    rendered_pages_directory: path.relative(ROOT, pagesDirectory).split(path.sep).join('/'),
    rendered_page_count: renderedPages.length,
    contact_sheet_path: path.relative(ROOT, contactSheetPath).split(path.sep).join('/'),
    text_extraction_path: path.relative(ROOT, textPath).split(path.sep).join('/'),
    text_extraction_status: 'pass',
    accessibility_report_path: path.relative(ROOT, accessibilityPath).split(path.sep).join('/'),
    accessibility_status: 'warn',
    content_parity_report_path: path.relative(ROOT, parityPath).split(path.sep).join('/'),
    content_parity_status: parity.status,
    reviewed_at: new Date().toISOString(),
    reviewers: ['Ravonics Build Verifier', 'Ravonics Research Desk']
  };
  record.gates = {
    ...record.gates,
    pdf_page_count: pages === brief.target_physical_pages ? 'pass' : 'warn',
    pdf_visual_inspection: 'warn',
    pdf_text_extraction: 'pass',
    pdf_accessibility: 'warn',
    content_parity: parity.status
  };
  await fs.writeFile(recordPath, `${JSON.stringify(record, null, 2)}\n`);
}

const { server, origin } = await startStaticServer(output);
try {
  for (const brief of corpus.briefs || []) {
    const candidates = [
      path.join(output, 'reports', `${brief.slug}.html`),
      path.join(output, 'reports', brief.slug, 'index.html')
    ];
    const source = (
      await Promise.all(
        candidates.map(async (candidate) => {
          try {
            await fs.access(candidate);
            return candidate;
          } catch {
            return null;
          }
        })
      )
    ).find(Boolean);
    if (!source) throw new Error(`Missing built HTML edition for ${brief.id}.`);
    const target = path.join(output, brief.download_path.replace(/^\//, ''));
    await fs.mkdir(path.dirname(target), { recursive: true });
    const route = `/${path.relative(output, source).split(path.sep).join('/')}`;
    await runPdf(`${origin}${route}`, target);
    const pages = pageCount(target);
    if (pages !== 36) throw new Error(`${brief.id} PDF has ${pages || 0} pages; expected 36.`);
    // Review evidence (text extraction, page rasters, contact sheet) needs
    // poppler and ImageMagick and only rewrites local .astro-magazine files, so
    // CI, which has neither, sets RAVONICS_SKIP_PDF_EVIDENCE=1. The page-count
    // gate above still applies.
    if (process.env.RAVONICS_SKIP_PDF_EVIDENCE !== '1') await recordEvidence(brief, target, pages);
    console.log(`${brief.id}: ${pages} pages -> ${path.relative(ROOT, target)}`);
  }
} finally {
  await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
}
