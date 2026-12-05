import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { collectLiveRoutes } from '../scripts/site-routes.mjs';
import { loadSchemaVocabulary, SchemaValidator } from '../src/lib/schema-vocabulary';

const routes = collectLiveRoutes();
const schemaValidator = new SchemaValidator(loadSchemaVocabulary());

// Known colour-contrast debt on pages that are live today. Fixing it changes
// how the live site looks, so it needs an owner design decision and is tracked
// in Ravonics/Ravonics-Website#14. Only the colour-contrast rule is
// tolerated, and only on these routes; every other rule still blocks.
const KNOWN_CONTRAST_DEBT = new Set([
  '/company/about.html',
  '/reports/acquisition-evidence-for-mission-technology.html',
  '/reports/ai-risk-in-mission-decision-systems.html',
  '/reports/digital-engineering-and-mission-twins.html',
  '/reports/jadc2-interoperability-by-design.html',
  '/reports/post-quantum-migration-field-guide.html',
  '/reports/responsible-autonomy-and-human-authority.html',
  '/reports/tactical-edge-ai-evaluation.html',
  '/reports/zero-trust-and-cui-boundaries.html'
]);

// Template pages that scroll sideways at 320 CSS pixels (WCAG 1.4.10), measured
// in CI on 2026-11-22. The overflow comes from the purchased template's own CSS:
// Bootstrap `row gx-5` gutters wider than the 320px container padding, owl
// carousel stages, per-letter animated headings, and fixed-width gallery and
// testimonial columns. Fixing it is a template CSS change, which the copy-only
// rule reserves for the owner (Ravonics/Ravonics-Website#11). Every other route,
// including every publication page, must reflow.
const KNOWN_REFLOW_DEBT = new Set([
  '/',
  '/booking.html',
  '/capabilities/ai.html',
  '/capabilities/autonomous-systems.html',
  '/capabilities/computer-vision.html',
  '/capabilities/computing.html',
  '/capabilities/cryptography.html',
  '/capabilities/integration.html',
  '/capabilities/intelligence.html',
  '/capabilities/quantum.html',
  '/capabilities/robotics.html',
  '/capabilities/tactical-comms.html',
  '/company/about.html',
  '/company/certifications.html',
  '/industries/defense.html',
  '/industries/federal.html',
  '/industries/intelligence.html',
  '/industries/research.html',
  '/insights/ai-ethics-defense.html',
  '/insights/autonomous-swarm.html',
  '/insights/blog-single.html',
  '/insights/cmmc-first-award.html',
  '/insights/digital-twin-multidomain.html',
  '/insights/edge-ai-hardware-evaluation.html',
  '/insights/edge-computing-tactical.html',
  '/insights/federal-cloud-fedramp.html',
  '/insights/gallery.html',
  '/insights/hyperspectral-sensor-fusion.html',
  '/insights/jadc2-integration.html',
  '/insights/jadc2-interoperability-perspective.html',
  '/insights/post-quantum-cryptography.html',
  '/insights/pqc-federal-architecture.html',
  '/insights/quantum-defense-optimization.html',
  '/insights/quantum-threat-pqc-migration.html',
  '/insights/swarm-coordination-concepts.html',
  '/insights/tactical-edge-ai.html',
  '/insights/testimonials.html',
  '/insights/zero-trust-federal.html',
  '/insights/zero-trust-mandates-perspective.html',
  '/solutions/ai-platforms.html',
  '/solutions/cloud-native.html',
  '/solutions/cloud.html',
  '/solutions/digital-transformation.html',
  '/solutions/hud-systems.html',
  '/solutions/jadc2.html',
  '/solutions/zero-trust.html'
]);

test.describe('published route contract', () => {
  for (const route of routes) {
    test(route.route, async ({ page }) => {
      // Record Room overlay pages ship verbatim and are large (/record/nav/ is
      // 1.6 MB, ~11k elements); a full axe pass on them can exceed the 60 s
      // default on the shared MR runners. Give only those routes 3x the budget.
      test.slow(route.overlay === true, 'large verbatim Record Room overlay page');
      // Accessibility assertions should inspect the settled document, not a
      // partially transparent animation frame from the legacy theme.
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const response = await page.goto(route.route, { waitUntil: 'load' });
      expect(response?.status(), `${route.route} response`).toBe(200);
      await expect(page).toHaveTitle(/\S+/);
      await expect(page.locator('main')).toHaveCount(1);
      await expect(page.locator('h1')).toHaveCount(1);

      const brokenImages = await page.locator('img').evaluateAll((images) =>
        (images as HTMLImageElement[])
          .filter((image) => {
            const source =
              image.currentSrc || image.getAttribute('src') || image.getAttribute('data-src') || '';
            return Boolean(source.trim()) && image.complete && image.naturalWidth === 0;
          })
          .map((image) => image.getAttribute('src') || image.getAttribute('data-src') || 'unknown')
      );
      expect(brokenImages, `${route.route} broken images`).toEqual([]);

      const hasHorizontalOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1
      );
      expect(hasHorizontalOverflow, `${route.route} horizontal overflow`).toBe(false);

      if (route.overlay !== true) {
        // Structured data (#10): every block parses and validates against the
        // schema.org vocabulary (src/lib/schema-vocabulary.ts), the Organization
        // entity is on every route, and every route below the home page has a
        // BreadcrumbList.
        const schemaBlocks = await page
          .locator('script[type="application/ld+json"]')
          .evaluateAll((scripts) => scripts.map((script): unknown => JSON.parse(script.textContent || '')));
        expect(
          schemaBlocks.flatMap((block, index) => schemaValidator.validate(block, `block ${index + 1}`)),
          `${route.route} JSON-LD against schema.org ${schemaValidator.version}`
        ).toEqual([]);
        const schemaTypes = schemaBlocks.flatMap((parsed) => {
          const nodes = Array.isArray(parsed) ? parsed : [parsed];
          return nodes.flatMap((node) => {
            const entry = node as { '@type'?: unknown; '@graph'?: unknown };
            const graph = Array.isArray(entry['@graph'])
              ? (entry['@graph'] as Array<{ '@type'?: unknown }>)
              : [entry];
            return graph.flatMap((item) => (Array.isArray(item['@type']) ? item['@type'] : [item['@type']]));
          });
        });
        expect(schemaTypes, `${route.route} Organization JSON-LD`).toContain('Organization');
        if (route.route !== '/') {
          expect(schemaTypes, `${route.route} BreadcrumbList JSON-LD`).toContain('BreadcrumbList');
        }
      }

      const axeResults = await new AxeBuilder({ page }).analyze();
      const blockingViolations = axeResults.violations.filter(
        (violation) =>
          (violation.impact === 'critical' ||
            violation.impact === 'serious' ||
            violation.impact === 'moderate') &&
          !(KNOWN_CONTRAST_DEBT.has(route.route) && violation.id === 'color-contrast')
      );
      expect(blockingViolations, `${route.route} critical/serious/moderate accessibility violations`).toEqual(
        []
      );

      // WCAG 1.4.10 Reflow: at 320 CSS pixels the page must not scroll sideways.
      // Inner scroll regions (data tables) are allowed; the page itself is not.
      // Polled, because the publication canvas re-lays out after its resize handler.
      if (!KNOWN_REFLOW_DEBT.has(route.route)) {
        await page.setViewportSize({ width: 320, height: 640 });
        await expect
          .poll(
            () =>
              page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth)),
            { message: `${route.route} page width at a 320px viewport`, timeout: 5_000 }
          )
          .toBeLessThanOrEqual(321);
      }
    });
  }

  test('feeds and sitemap are published', async ({ request }) => {
    for (const resource of ['/rss.xml', '/sitemap.xml']) {
      const response = await request.get(resource);
      expect(response.status(), resource).toBe(200);
    }
  });

  test('publication mega menu is keyboard accessible', async ({ page }) => {
    await page.goto('/insights.html', { waitUntil: 'domcontentloaded' });

    const menus = page.locator('details.rv-mega[data-mega-menu]');
    await expect(menus).toHaveCount(2);
    const publication = page.locator('details.rv-mega[data-mega-menu="publication"]');
    await publication.locator('summary').focus();
    await page.keyboard.press('Enter');
    await expect(publication).toHaveAttribute('open', '');
    await expect(publication.getByRole('link', { name: /Publication index/ })).toBeVisible();
    await publication.locator('summary').click();
    await expect(publication).not.toHaveAttribute('open', '');
  });

  test('publication shell stays compact and renders its visual surface', async ({ page }) => {
    for (const viewport of [
      { width: 390, height: 844 },
      { width: 993, height: 900 },
      { width: 1440, height: 900 }
    ]) {
      await page.setViewportSize(viewport);
      await page.goto('/insights.html', { waitUntil: 'load' });

      const geometry = await page.locator('.rv-site-header').evaluate((header) => {
        const rect = header.getBoundingClientRect();
        return {
          headerHeight: rect.height,
          heroTitle: document.querySelector('.hero-title')?.getBoundingClientRect().height ?? 0,
          surface: document.querySelector('#magazine-surface')?.getBoundingClientRect().height ?? 0
        };
      });

      expect(geometry.headerHeight, `header height at ${viewport.width}px`).toBeGreaterThan(0);
      expect(geometry.headerHeight, `header height at ${viewport.width}px`).toBeLessThan(
        viewport.height * 0.2
      );
      expect(geometry.heroTitle, `hero title at ${viewport.width}px`).toBeGreaterThan(0);
      expect(geometry.surface, `visual surface at ${viewport.width}px`).toBeGreaterThan(0);
    }

    const stickyState = await page.locator('.rv-site-header').evaluate(async (header) => {
      document.documentElement.style.scrollBehavior = 'auto';
      window.scrollTo(0, 640);
      await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));
      const rect = header.getBoundingClientRect();
      return { top: rect.top, scrolled: header.classList.contains('is-scrolled') };
    });
    expect(stickyState.top, 'header remains pinned after scrolling').toBeGreaterThanOrEqual(-1);
    expect(stickyState.scrolled, 'header exposes its scrolled state').toBe(true);
  });

  test('responsive publication navigation remains usable across breakpoints', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/insights.html', { waitUntil: 'load' });

    const header = page.locator('.rv-site-header');
    const menus = page.locator('details.rv-mega[data-mega-menu]');
    await expect(header).toBeVisible();
    await expect(menus).toHaveCount(2);
    await page.locator('.rv-menu-toggle').click();
    await expect(page.locator('.rv-primary-navigation')).toBeVisible();
    await page.locator('details.rv-mega[data-mega-menu="publication"] summary').click();
    await expect(page.locator('details.rv-mega[data-mega-menu="publication"]')).toHaveAttribute('open', '');

    await page.setViewportSize({ width: 993, height: 900 });
    await expect(header).toBeVisible();
    await expect(page.locator('.workspace')).toBeVisible();
  });

  test('homepage preserves the Ravonics composition and exposes the publication library', async ({
    page,
    browser
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'load' });

    await expect(page.locator('.magazine-shell')).toHaveCount(0);
    await expect(page.locator('.rv-site-header .rv-primary-navigation')).toBeVisible();
    await expect(page.locator('main .swiper')).toBeVisible();
    await expect(page.locator('a[href="/insights.html"]')).toHaveCount(2);
    await expect(page.locator('a[href="/topics.html"]')).toHaveCount(1);
    await expect(page.locator('a[href="/reports.html"]')).toHaveCount(1);
    await expect(page.locator('a[href="/methodology.html"]')).toHaveCount(1);
    await expect(page.locator('details.rv-mega[data-mega-menu="mission"]')).toHaveCount(1);
    await expect(page.locator('details.rv-mega[data-mega-menu="publication"]')).toHaveCount(1);

    const missionMenu = page.locator('details.rv-mega[data-mega-menu="mission"]');
    await missionMenu.locator('summary').click();
    await expect(missionMenu).toHaveAttribute('open', '');
    await expect(missionMenu.getByRole('link', { name: /Advanced Artificial Intelligence/ })).toBeVisible();
    const publicationMenu = page.locator('details.rv-mega[data-mega-menu="publication"]');
    await publicationMenu.locator('summary').click();
    await expect(publicationMenu).toHaveAttribute('open', '');
    await expect(missionMenu).not.toHaveAttribute('open', '');
    await expect(publicationMenu.getByRole('link', { name: /The Mission Technology Atlas/ })).toBeVisible();

    const heroWidth = await page
      .locator('main > section')
      .first()
      .evaluate((hero) => Math.round(hero.getBoundingClientRect().width));
    expect(heroWidth).toBeGreaterThan(1300);

    await page.setViewportSize({ width: 390, height: 844 });
    const menuButton = page.locator('.rv-menu-toggle');
    await expect(menuButton).toBeVisible();
    await menuButton.click();
    await expect(menuButton).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('.rv-site-header .rv-primary-navigation')).toBeVisible();
    await expect(page.locator('details.rv-mega[data-mega-menu="publication"] summary')).toBeVisible();

    const noJavaScript = await browser.newContext({
      javaScriptEnabled: false,
      viewport: { width: 390, height: 844 }
    });
    const staticHomepage = await noJavaScript.newPage();
    await staticHomepage.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(staticHomepage.locator('#de-loader')).toBeHidden();
    await expect(staticHomepage.locator('h1')).toBeVisible();
    await expect(
      staticHomepage.getByRole('heading', {
        name: 'Proven Technology Partner for Mission-Critical Systems'
      })
    ).toBeVisible();
    await noJavaScript.close();
  });

  test('conversion forms expose a no-JavaScript contact path', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    for (const route of ['/contact.html', '/booking.html', '/company/doing-business.html']) {
      const page = await context.newPage();
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('.no-js-fallback')).toBeVisible();
      await expect(page.locator('.no-js-fallback a[href^="mailto:"]')).toHaveCount(1);
      await page.close();
    }
    await context.close();
  });
});

// Keyboard evidence for the accessibility conformance report
// (src/data/accessibility-conformance.ts, Ravonics/Ravonics-Website#11): on the
// routes a buyer uses to reach us, Tab must reach every visible control (2.1.1),
// focus must leave the page after the last one (2.1.2, no trap), and each
// focused control must look different from its resting state (2.4.7).
//
// Focus visible is partial today: the template stylesheet (css/style.css) sets
// `a { outline: none }` on every page, so most links and some buttons show no focus
// change; the header, mega menus and form text fields do. Restoring it is a CSS change the
// copy-only rule reserves for the owner (Ravonics/Ravonics-Website#11), so the
// count measured on 2026-11-22 is a ceiling: it may only go down. The four legacy-footer
// routes carry +3 since 2026-12-02 for the Trust Center, Security and Accessibility footer
// links (src/lib/legacy-footer.ts), which inherit the same template outline rule. The
// Capability line card footer link (Ravonics/Ravonics-Website#20) adds +1 on the same routes
// that carry the legacy subfooter (/, /contact.html, /booking.html, /company/doing-business.html);
// '/' also shows its skip link on some runs (+1 more).
const KEYBOARD_ROUTES: Record<string, number> = {
  '/': 48,
  '/contact.html': 36,
  '/booking.html': 28,
  '/company/doing-business.html': 31,
  '/insights.html': 34,
  '/trust.html': 20,
  '/accessibility-conformance.html': 18
};
const FOCUSABLE =
  'a[href], area[href], button, input, select, textarea, summary, iframe, [tabindex], [contenteditable="true"]';

interface FocusStep {
  kind: 'document' | 'control' | 'other';
  index?: number;
  label: string;
  indicated?: boolean;
}

test.describe('keyboard operation', () => {
  for (const [route, focusDebt] of Object.entries(KEYBOARD_ROUTES)) {
    test(route, async ({ page }) => {
      test.slow(true, 'walks every control with the keyboard');
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(route, { waitUntil: 'load' });
      // Settle every state change at once so the focused style is read in full.
      await page.addStyleTag({
        content: '*, *::before, *::after { transition: none !important; animation: none !important; }'
      });

      const controls = await page.evaluate((selector) => {
        const describe = (element: HTMLElement): string => {
          const text = (element.getAttribute('aria-label') || element.textContent || '')
            .replace(/\s+/g, ' ')
            .trim();
          const id = element.id ? `#${element.id}` : '';
          return `${element.tagName.toLowerCase()}${id} "${text.slice(0, 40)}"`;
        };
        const focusStyle = (element: Element): string => {
          const own = getComputedStyle(element);
          const parts = [
            'outline-style',
            'outline-width',
            'outline-color',
            'box-shadow',
            'background-color',
            'color',
            'border-top-color',
            'border-bottom-color',
            'text-decoration-line'
          ].map((property) => own.getPropertyValue(property));
          for (const pseudo of ['::before', '::after']) {
            const generated = getComputedStyle(element, pseudo);
            parts.push(
              ...['content', 'background-color', 'opacity', 'transform', 'width', 'border-bottom-color'].map(
                (property) => generated.getPropertyValue(property)
              )
            );
          }
          return parts.join('|');
        };
        const radioGroups = new Set<string>();
        const candidates = [...document.querySelectorAll<HTMLElement>(selector)].filter((element) => {
          if (element.tabIndex < 0 || element.matches(':disabled') || element.closest('[inert]'))
            return false;
          if (element instanceof HTMLInputElement && element.type === 'hidden') return false;
          if (
            !element.checkVisibility({ visibilityProperty: true }) ||
            element.getClientRects().length === 0
          ) {
            return false;
          }
          // Tab stops once per radio group.
          if (element instanceof HTMLInputElement && element.type === 'radio' && element.name) {
            if (radioGroups.has(element.name)) return false;
            radioGroups.add(element.name);
          }
          return true;
        });
        candidates.forEach((element, index) => {
          element.dataset.kbdIndex = String(index);
          element.dataset.kbdRest = focusStyle(element);
        });
        (window as unknown as { rvFocusStyle: (element: Element) => string }).rvFocusStyle = focusStyle;
        (window as unknown as { rvDescribe: (element: HTMLElement) => string }).rvDescribe = describe;
        return candidates.map(describe);
      }, FOCUSABLE);

      const visited = new Set<number>();
      const unindicated: string[] = [];
      let leftPage = false;
      for (let step = 0; step < controls.length * 2 + 20; step += 1) {
        await page.keyboard.press('Tab');
        const focus: FocusStep = await page.evaluate(() => {
          const active = document.activeElement as HTMLElement | null;
          if (!active || active === document.body || active === document.documentElement) {
            return { kind: 'document', label: 'document' };
          }
          const helpers = window as unknown as {
            rvFocusStyle: (element: Element) => string;
            rvDescribe: (element: HTMLElement) => string;
          };
          const label = helpers.rvDescribe(active);
          if (active.dataset.kbdIndex === undefined) return { kind: 'other', label };
          return {
            kind: 'control',
            index: Number(active.dataset.kbdIndex),
            label,
            indicated: helpers.rvFocusStyle(active) !== active.dataset.kbdRest
          };
        });
        if (focus.kind === 'document') {
          if (visited.size > 0) {
            leftPage = true;
            break;
          }
          continue;
        }
        if (focus.kind !== 'control' || focus.index === undefined || visited.has(focus.index)) continue;
        visited.add(focus.index);
        if (!focus.indicated) unindicated.push(focus.label);
      }
      const unreached = controls.flatMap((label, index) => (visited.has(index) ? [] : [label]));

      expect(leftPage, `${route}: focus leaves the page after the last control`).toBe(true);
      expect(unreached, `${route}: controls Tab never reaches`).toEqual([]);
      expect(
        unindicated.length,
        `${route}: controls with no visible focus indicator (ceiling ${focusDebt}): ${unindicated.join(', ')}`
      ).toBeLessThanOrEqual(focusDebt);
    });
  }
});
