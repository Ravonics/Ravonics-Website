import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { collectLiveRoutes } from '../scripts/site-routes.mjs';

const routes = collectLiveRoutes();

test.describe('published route contract', () => {
  for (const route of routes) {
    test(route.route, async ({ page }) => {
      // Accessibility assertions should inspect the settled document, not a
      // partially transparent animation frame from the legacy theme.
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const response = await page.goto(route.route, { waitUntil: 'domcontentloaded' });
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

      const axeResults = await new AxeBuilder({ page }).analyze();
      const blockingViolations = axeResults.violations.filter(
        (violation) =>
          violation.impact === 'critical' || violation.impact === 'serious' || violation.impact === 'moderate'
      );
      expect(blockingViolations, `${route.route} critical/serious/moderate accessibility violations`).toEqual(
        []
      );
    });
  }

  test('feeds and sitemap are published', async ({ request }) => {
    for (const resource of ['/rss.xml', '/sitemap.xml']) {
      const response = await request.get(resource);
      expect(response.status(), resource).toBe(200);
    }
  });

  test('publication mega menu is keyboard accessible', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    const menus = page.locator('details.section');
    await expect(menus).toHaveCount(9);
    const publication = menus.nth(8);
    await publication.locator('summary').focus();
    await page.keyboard.press('Enter');
    await expect(publication).toHaveAttribute('open', '');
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
      await page.goto('/', { waitUntil: 'load' });

      const geometry = await page.locator('.shell-header').evaluate((header) => {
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
  });

  test('responsive publication navigation remains usable across breakpoints', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/', { waitUntil: 'load' });

    const header = page.locator('.shell-header');
    const menus = page.locator('details.section');
    await expect(header).toBeVisible();
    await expect(menus).toHaveCount(9);
    await menus.nth(1).locator('summary').click();
    await expect(menus.nth(1)).toHaveAttribute('open', '');

    await page.setViewportSize({ width: 993, height: 900 });
    await expect(header).toBeVisible();
    await expect(page.locator('.workspace')).toBeVisible();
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
