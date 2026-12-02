import pastPerformanceData from '../data/past-performance.json';
import { addTrustFooterLinks } from './legacy-footer';
import { parsePastPerformance } from './past-performance';
import { completeServiceSchemas } from './service-schema';
import { createSiteHeaderMarkup } from './site-header-markup';
import { sitewideSchemaMarkup } from './structured-data';

// Parsed once per build; an invalid record fails the build with every problem listed.
const pastPerformance = parsePastPerformance(pastPerformanceData);

const HEADER_PATTERN = /<header\b[\s\S]*?<\/header>/i;
const SITE_HEADER_STYLESHEET_PATTERN = /\s*<link\b[^>]+href=["'][^"']*site-header\.css[^"']*["'][^>]*>/gi;
const SITE_HEADER_SCRIPT_PATTERN =
  /\s*<script\b[^>]+src=["'][^"']*site-header\.js[^"']*["'][^>]*>\s*<\/script>/gi;

/**
 * Keep the original Designesia document/body/hero/content/footer intact while
 * upgrading the one cross-site navigation surface. This is deliberately a
 * build-time transform: legacy routes do not flash the old menu before the
 * mega menu is ready, and Astro remains the route/build orchestrator.
 */
export function renderLegacyDocument(document: string, route: string): string {
  let output = addTrustFooterLinks(completeServiceSchemas(document, route, pastPerformance))
    .replace(HEADER_PATTERN, createSiteHeaderMarkup(route))
    .replace(SITE_HEADER_STYLESHEET_PATTERN, '')
    .replace(SITE_HEADER_SCRIPT_PATTERN, '')
    .replace(/<body\b([^>]*)>/i, '<body$1 data-rv-legacy-shell>');

  if (!/<header\b/i.test(output)) {
    output = output.replace(/(<div\s+id=["']wrapper["'][^>]*>)/i, `${createSiteHeaderMarkup(route)}$1`);
  }

  const title = document.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() ?? '';
  const schemaMarkup = sitewideSchemaMarkup(route, title, document);
  output = output.replace(
    /<\/head>/i,
    () =>
      `    <link rel="stylesheet" href="/css/site-header.css">\n${schemaMarkup ? `    ${schemaMarkup}\n` : ''}  </head>`
  );
  output = output.replace(/<\/body>/i, '    <script src="/js/site-header.js" defer></script>\n  </body>');

  return output;
}
