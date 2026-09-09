import { expect, test, type Page } from '@playwright/test';
import { RECORD_PAGES } from '../src/data/record-pages';

const recordRoute = (slug: string) =>
  RECORD_PAGES.find((recordPage) => recordPage.slug === slug)?.route ?? `/record/${slug}/`;

async function expectNativeNavigation(page: Page, currentRoute: string) {
  const tabs = page.locator('nav.record-tabs');
  await expect(tabs, 'the static route navigation').toHaveCount(1);
  const actual = await tabs.locator('a').evaluateAll((links) =>
    links.map((link) => ({
      href: link.getAttribute('href'),
      label: link.textContent?.trim()
    }))
  );
  expect(actual).toEqual(
    RECORD_PAGES.map((recordPage) => ({ href: recordPage.route, label: recordPage.label }))
  );
  await expect(tabs.locator('a[aria-current="page"]')).toHaveCount(1);
  await expect(tabs.locator('a[aria-current="page"]')).toHaveAttribute('href', currentRoute);
}

test.describe('Record Room route and metadata contract', () => {
  test('every registered route serves one article h1, canonical metadata, and valid internal links', async ({
    page,
    request
  }) => {
    test.setTimeout(120_000);
    const internalLinks = new Set<string>();
    const titles = new Set<string>();
    const descriptions = new Set<string>();
    const runtimeErrors: string[] = [];
    page.on('pageerror', (error) => runtimeErrors.push(error.message));

    for (const recordPage of RECORD_PAGES) {
      const response = await page.goto(recordPage.route, { waitUntil: 'domcontentloaded' });
      expect(response?.status(), `${recordPage.route} direct response`).toBe(200);
      await expect(page.locator(`body[data-record-page="${recordPage.slug}"]`)).toHaveCount(1);
      await expect(page.locator(`.record-editorial[data-record-slug="${recordPage.slug}"]`)).toBeVisible();
      await expect(page.locator('.record-editorial-page h1')).toHaveCount(1);
      await expect(page.locator('.record-editorial-page h1')).toBeVisible();
      await expect(page.locator('meta[name="description"]')).toHaveAttribute(
        'content',
        recordPage.description
      );
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        `https://ravonics.com${recordPage.route}`
      );
      await expect(page).toHaveTitle(`${recordPage.title} | Ravonics Record Room`);
      await expectNativeNavigation(page, recordPage.route);

      for (const href of await page
        .locator('.record-editorial-page a[href]')
        .evaluateAll((links) =>
          links.map((link) => link.getAttribute('href') || '').filter((href) => href.startsWith('/'))
        )) {
        const url = new URL(href, page.url());
        internalLinks.add(`${url.pathname}${url.search}`);
      }
      titles.add(await page.title());
      descriptions.add((await page.locator('meta[name="description"]').getAttribute('content')) || '');
    }

    expect(runtimeErrors, 'Record runtime errors').toEqual([]);
    for (const href of internalLinks) expect((await request.get(href)).ok(), href).toBe(true);
    expect(titles.size, 'distinct route titles').toBe(RECORD_PAGES.length);
    expect(descriptions.size, 'distinct route descriptions').toBe(RECORD_PAGES.length);
  });

  test('the root route opens the factual company report and announces its current link', async ({ page }) => {
    await page.goto(recordRoute('facts'), { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toHaveAttribute('data-record-page', 'facts');
    await expect(page.locator('.record-editorial-page h1')).toBeVisible();
    await expect(page.locator('nav.record-tabs a[aria-current="page"]')).toHaveAttribute(
      'href',
      recordRoute('facts')
    );
  });

  test('native route links support keyboard activation, modified clicks, and history', async ({
    page,
    context
  }) => {
    await page.goto(recordRoute('facts'), { waitUntil: 'domcontentloaded' });
    const leadershipRoute = recordRoute('leadership');
    await page.locator('#record-tab-start').click();
    const leadershipLink = page.locator(`#record-menu-start a[href="${leadershipRoute}"]`);
    await leadershipLink.focus();
    await expect(leadershipLink).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(new RegExp(`${leadershipRoute.replaceAll('/', '\\/')}$`));
    await expect(page.locator('body')).toHaveAttribute('data-record-page', 'leadership');

    await page.goBack({ waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(new RegExp(`${recordRoute('facts').replaceAll('/', '\\/')}$`));
    await page.goForward({ waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(new RegExp(`${leadershipRoute.replaceAll('/', '\\/')}$`));

    await page.goto(recordRoute('facts'), { waitUntil: 'domcontentloaded' });
    await page.locator('#record-tab-trust').click();
    const popupPromise = context.waitForEvent('page');
    await page
      .locator(`#record-menu-trust a[href="${recordRoute('verify')}"]`)
      .click({ modifiers: ['Control'] });
    const popup = await popupPromise;
    await popup.waitForLoadState('domcontentloaded');
    expect(new URL(popup.url()).pathname).toBe(recordRoute('verify'));
    await popup.close();
  });
});

test.describe('Record Room static and responsive behavior', () => {
  test('all registered routes remain substantive and navigable with JavaScript disabled', async ({
    browser
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();

    for (const recordPage of RECORD_PAGES) {
      const response = await page.goto(recordPage.route, { waitUntil: 'domcontentloaded' });
      expect(response?.status(), `${recordPage.route} no-JS response`).toBe(200);
      await expect(page.locator(`.record-editorial[data-record-slug="${recordPage.slug}"]`)).toBeVisible();
      await expect(page.locator('.record-editorial-page h1')).toHaveCount(1);
      await expect(page.locator('.record-editorial-page h1')).toBeVisible();
      await expectNativeNavigation(page, recordPage.route);
      await expect(
        page.locator('.record-editorial-page a[href]'),
        `${recordPage.route} article links`
      ).not.toHaveCount(0);
    }

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(recordRoute('facts'), { waitUntil: 'domcontentloaded' });
    await page.locator(`nav.record-tabs a[href="${recordRoute('leadership')}"]`).click();
    await expect(page).toHaveURL(new RegExp(`${recordRoute('leadership').replaceAll('/', '\\/')}$`));
    await expect(page.locator('.record-editorial-page h1')).toBeVisible();
    await context.close();
  });

  test('the retained Screens archive supports search, sort, selection, and lightbox keyboard controls', async ({
    page
  }) => {
    const screensRoute = recordRoute('screens');
    await page.goto(screensRoute, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.card').first()).toBeVisible();

    await page.locator('#sidebar-toggle').click();
    await expect(page.locator('#gallery-search')).toBeVisible();
    await expect(page.locator('#thumb-size')).toBeVisible();
    await expect(page.locator('#gallery-sort')).toBeVisible();

    await page.locator('#gallery-search').fill('capabilities/ai.html');
    await expect(page.locator('.card:not([hidden])')).toHaveCount(3);
    await expect(page.locator('#result-count')).toContainText('3 of');
    await page.keyboard.press('Escape');
    await expect(page.locator('#result-count')).toBeEmpty();

    await page.locator('#gallery-sort').selectOption('section');
    await expect(page.locator('.section-head').first()).toBeVisible();
    await page.locator('#gallery-sort').selectOption('number');

    await page.locator('#preview-toggle').click();
    await expect(page.locator('#preview-toggle')).toHaveAttribute('aria-expanded', 'false');
    await page.locator('#preview-toggle').click();
    await expect(page.locator('#preview-toggle')).toHaveAttribute('aria-expanded', 'true');

    await page.goto(`${screensRoute}#page-02`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#page-02.is-selected')).toBeVisible();
    await page.locator('#page-02').focus();
    await page.keyboard.press('f');
    await expect(page.locator('#lightbox')).toBeVisible();
    await expect(page.locator('#lightbox-caption')).toContainText('Page 02');
    await page.locator('#lightbox-next').click();
    await expect(page.locator('#lightbox-caption')).toContainText('Page 03');
    await page.keyboard.press('Escape');
    await expect(page.locator('#lightbox')).toBeHidden();
  });

  for (const width of [320, 390])
    test(`Record Room routes do not overflow a ${width}px viewport`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });

      for (const recordPage of RECORD_PAGES) {
        await page.goto(recordPage.route, { waitUntil: 'domcontentloaded' });
        await expect(page.locator(`.record-editorial[data-record-slug="${recordPage.slug}"]`)).toBeVisible();
        if (recordPage.slug === 'screens') await expect(page.locator('.card').first()).toBeVisible();
        const overflow = await page.evaluate(() => ({
          documentWidth: document.documentElement.scrollWidth,
          viewportWidth: window.innerWidth
        }));
        expect(overflow.documentWidth, `${recordPage.route} document width`).toBeLessThanOrEqual(
          overflow.viewportWidth + 1
        );
      }
    });
});

test('retired hash views resolve to factual routes without exposing retired panes', async ({ page }) => {
  const retired = {
    gov: 'federal',
    downloads: 'files',
    marketing: 'marketing',
    journeys: 'journeys',
    ops: 'ops',
    facts: '',
    verify: 'verify',
    leadership: 'leadership',
    style: 'style'
  };
  for (const [view, slug] of Object.entries(retired)) {
    await page.goto(`/record/#view-${view}`);
    await expect(page).toHaveURL(`http://127.0.0.1:8789/record/${slug ? `${slug}/` : ''}`);
    await expect(page.locator('.record-editorial-page h1')).toBeVisible();
    await expect(
      page.locator(
        ['gov', 'marketing', 'journeys', 'ops', 'cmp', 'dow', 'style', 'ver', 'ldr']
          .flatMap((prefix) => [`#${prefix}-pane`, `#${prefix}-toggle`])
          .join(', ')
      )
    ).toHaveCount(0);
    await expect(page.locator('textarea, [contenteditable="true"]')).toHaveCount(0);
  }
});
