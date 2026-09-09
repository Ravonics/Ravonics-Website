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

  test('record viewer is published at /record/', async ({ page, request }) => {
    for (const resource of ['/record/']) {
      const response = await request.get(resource);
      expect(response.status(), resource).toBe(200);
    }

    await page.goto('/record/screens/', { waitUntil: 'load' });
    // Sidebar defaults collapsed (open only when localStorage says "open"),
    // which hides #gallery-search — expand via the always-visible toggle first.
    await page.locator('#sidebar-toggle').click();
    await expect(page.locator('#gallery-search')).toBeVisible();
    await expect(page.locator('#thumb-size')).toBeVisible();
    await expect(page.locator('#gallery-sort')).toBeVisible();
    await expect(page.locator('#keys-help')).toBeVisible();
    await expect(page.locator('.card').first()).toBeVisible();

    // Thumbnail-size slider changes the column count.
    await page.locator('#thumb-size').evaluate((element) => {
      const slider = element as HTMLInputElement;
      slider.value = '8';
      slider.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await expect(page.locator('#thumb-size-value')).toContainText('8 per row');
    expect(
      await page
        .locator('#grid')
        .evaluate((element) => (element as HTMLElement).style.getPropertyValue('--cols'))
    ).toBe('8');

    // Text search filters cards and reports a result count.
    await page.locator('#gallery-search').fill('capabilities/ai.html');
    await expect(page.locator('#result-count')).toContainText('3 of 58');
    await expect(page.locator('.card:not([hidden])')).toHaveCount(3);
    await page.keyboard.press('Escape');
    await expect(page.locator('#result-count')).toBeEmpty();

    // Sort control reorders cards; section grouping inserts headers.
    await page.locator('#gallery-sort').selectOption('section');
    await expect(page.locator('.section-head').first()).toBeVisible();
    await page.locator('#gallery-sort').selectOption('number');

    // URL-hash deep-linking selects the addressed card.
    await page.goto('/record/#page-02', { waitUntil: 'load' });
    await expect(page.locator('.card.is-selected').first()).toHaveId('page-02');

    // Fullscreen lightbox preview opens, steps, and dismisses.
    await page.locator('#page-02').focus();
    await page.keyboard.press('f');
    await expect(page.locator('#lightbox')).toBeVisible();
    await expect(page.locator('#lightbox-caption')).toContainText('Page 02');
    await page.locator('#lightbox-next').click();
    await expect(page.locator('#lightbox-caption')).toContainText('Page 03');
    await page.locator('#lightbox-prev').click();
    await expect(page.locator('#lightbox-caption')).toContainText('Page 02');
    await page.keyboard.press('Escape');
    await expect(page.locator('#lightbox')).toBeHidden();
  });

  test('legacy /sitemap/ stub redirects to /record/', async ({ request }) => {
    const response = await request.get('/sitemap/');
    expect(response.status(), '/sitemap/ stub').toBe(200);
    const body = await response.text();
    expect(body).toContain('rel="canonical" href="https://ravonics.com/record/"');
    // Instant redirect for browsers (meta refresh) and no-JS fallthrough
    // (human link), without leaving the test server.
    expect(body).toContain('url=https://ravonics.com/record/');
    expect(body).toContain('href="https://ravonics.com/record/"');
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
