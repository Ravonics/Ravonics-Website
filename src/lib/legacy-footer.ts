/**
 * Federal-buyer trust links for the legacy Designesia footers (Ravonics/Ravonics-Website#11).
 *
 * The copy-only rule keeps the purchased template's HTML untouched, so the links are added at
 * build time, as inline text links after "Visual Sitemap" in the existing subfooter line: no new
 * element wraps them and no class, id or grid changes. The publication shell footer
 * (MagazineLayout.astro) links the same three pages.
 */
export const TRUST_FOOTER_LINKS: ReadonlyArray<{ href: string; label: string }> = [
  { href: '/trust.html', label: 'Trust Center' },
  { href: '/security-policy.html', label: 'Security' },
  { href: '/accessibility-conformance.html', label: 'Accessibility' }
];

const SUBFOOTER_SITEMAP_LINK =
  /(<div\s+class=["']subfooter["'][^>]*>[\s\S]*?<a\s+href=["']\/sitemap\/["']>Visual Sitemap<\/a>)/i;
const SUBFOOTER_BLOCK = /<div\s+class=["']subfooter["'][^>]*>[\s\S]*?<\/footer>/i;

/**
 * Append the trust links to the subfooter once. A page without the standard subfooter line is
 * returned unchanged, and a page whose subfooter already links /trust.html is not touched again.
 */
export function addTrustFooterLinks(document: string): string {
  const subfooter = document.match(SUBFOOTER_BLOCK)?.[0];
  if (!subfooter || /href=["']\/trust\.html["']/i.test(subfooter)) return document;

  const links = TRUST_FOOTER_LINKS.map(({ href, label }) => ` | <a href="${href}">${label}</a>`).join('');
  return document.replace(SUBFOOTER_SITEMAP_LINK, (match) => `${match}${links}`);
}
