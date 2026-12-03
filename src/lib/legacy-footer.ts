/**
 * Shared footer links for the legacy Designesia footers (Ravonics/Ravonics-Website#11, #20).
 *
 * The copy-only rule keeps the purchased template's HTML untouched, so the links are added at
 * build time, as inline text links after "Visual Sitemap" in the existing subfooter line: no new
 * element wraps them and no class, id or grid changes. The publication shell footer
 * (MagazineLayout.astro) links the same three trust pages.
 */
export const CAPABILITY_LINE_CARD_LINK = { href: '/line-card.html', label: 'Capability line card' };

export const TRUST_FOOTER_LINKS: ReadonlyArray<{ href: string; label: string }> = [
  { href: '/trust.html', label: 'Trust Center' },
  { href: '/security-policy.html', label: 'Security' },
  { href: '/accessibility-conformance.html', label: 'Accessibility' }
];

const SHARED_FOOTER_LINKS: ReadonlyArray<{ href: string; label: string }> = [
  CAPABILITY_LINE_CARD_LINK,
  ...TRUST_FOOTER_LINKS
];

const SUBFOOTER_SITEMAP_LINK =
  /(<div\s+class=["']subfooter["'][^>]*>[\s\S]*?<a\s+href=["']\/sitemap\/["']>Visual Sitemap<\/a>)/i;
const SUBFOOTER_BLOCK = /<div\s+class=["']subfooter["'][^>]*>[\s\S]*?<\/footer>/i;

function hasLink(markup: string, href: string): boolean {
  return markup.toLowerCase().includes(`href="${href}"`) || markup.toLowerCase().includes(`href='${href}'`);
}

/**
 * Append each shared footer link to the subfooter once. A page without the standard subfooter
 * line is returned unchanged, and a link the subfooter already carries is not added again.
 */
export function addTrustFooterLinks(document: string): string {
  const subfooter = document.match(SUBFOOTER_BLOCK)?.[0];
  if (!subfooter) return document;

  const missing = SHARED_FOOTER_LINKS.filter(({ href }) => !hasLink(subfooter, href));
  if (missing.length === 0) return document;

  const links = missing.map(({ href, label }) => ` | <a href="${href}">${label}</a>`).join('');
  return document.replace(SUBFOOTER_SITEMAP_LINK, (match) => `${match}${links}`);
}
