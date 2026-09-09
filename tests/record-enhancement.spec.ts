import { expect, test } from '@playwright/test';
import { RECORD_PAGES } from '../src/data/record-pages';
import { readFileSync } from 'node:fs';
import { validateSavedAwardSnapshot, type SavedAwardSnapshot } from '../src/lib/record-awards';

const savedAwardSnapshot = JSON.parse(
  readFileSync(new URL('../src/data/record-awards.json', import.meta.url), 'utf8')
) as SavedAwardSnapshot;

const awardApi = 'https://api.usaspending.gov/api/v2/search/spending_by_award/';
const ravonicsAward = {
  'Award ID': 'SYNTHETIC-RAVONICS-001',
  'Recipient Name': 'Ravonics LLC',
  'Recipient UEI': 'YCBDVKN1A9G7',
  'Award Amount': 125000,
  'Awarding Agency': 'Synthetic Agency',
  'Start Date': '2026-01-15',
  Description: 'Bounded test response'
};

const corsHeaders = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'POST, OPTIONS',
  'access-control-allow-headers': 'Content-Type, Accept'
};

async function fulfillAwardResponse(
  route: import('@playwright/test').Route,
  results: unknown[],
  hasNext = false
) {
  if (route.request().method() === 'OPTIONS') {
    await route.fulfill({ status: 204, headers: corsHeaders, body: '' });
    return;
  }
  await route.fulfill({
    status: 200,
    contentType: 'application/json',
    headers: corsHeaders,
    body: JSON.stringify({
      spending_level: 'awards',
      limit: 10,
      results,
      page_metadata: { page: 1, hasNext }
    })
  });
}

test.describe('Record Room presentation and accessibility contracts', () => {
  test('the Screens route keeps real archive captures and every route keeps accessible native navigation', async ({
    page
  }) => {
    test.setTimeout(120_000);

    for (const recordPage of RECORD_PAGES) {
      await page.goto(recordPage.route, { waitUntil: 'domcontentloaded' });
      await expect(page.locator(`body[data-record-page="${recordPage.slug}"]`)).toHaveCount(1);

      if (recordPage.slug === 'screens') {
        const captures = page.locator('[data-compare-image]');
        await expect(captures).toHaveCount(2);
        for (const capture of await captures.all()) {
          await capture.scrollIntoViewIfNeeded();
          await expect(capture).toBeVisible();
          await expect(capture).toHaveAttribute('src', /^\/record\/(?:shots|thumbs)\//);
          await expect(capture).not.toHaveAttribute('alt', '');
          await expect
            .poll(() => capture.evaluate((image: HTMLImageElement) => image.naturalWidth))
            .toBeGreaterThan(0);
        }
      }
      await expect(page.locator('nav.record-tabs a[aria-current="page"]')).toHaveAttribute(
        'href',
        recordPage.route
      );
    }
  });

  test('grouped navigation supports mouse, keyboard focus, Escape, and sibling close', async ({ page }) => {
    await page.goto('/record/', { waitUntil: 'domcontentloaded' });
    const start = page.locator('#record-tab-start');
    const trust = page.locator('#record-tab-trust');

    await start.click();
    await expect(start).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#record-menu-start')).toBeVisible();

    await trust.click();
    await expect(start).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#record-menu-start')).toBeHidden();
    await expect(trust).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#record-menu-trust')).toBeVisible();

    await start.click();
    await start.focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('#record-menu-start')).toBeVisible();
    await expect(page.locator('#record-menu-start a').first()).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(start).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('#record-menu-start a').first()).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(start).toBeFocused();
    await expect(start).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#record-menu-start')).toBeHidden();
  });

  test('native navigation remains useful on a narrow no-JavaScript page', async ({ browser }) => {
    const context = await browser.newContext({
      javaScriptEnabled: false,
      viewport: { width: 390, height: 844 }
    });
    const page = await context.newPage();
    await page.goto('/record/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('nav.record-tab-groups')).toBeHidden();
    await expect(page.locator('nav.record-tabs')).toBeVisible();
    await expect(page.locator('.record-editorial-page h1')).toBeVisible();
    await expect(page.locator('.record-editorial-page a')).not.toHaveCount(0);
    const width = await page.evaluate(() => ({
      document: document.documentElement.scrollWidth,
      viewport: innerWidth
    }));
    expect(width.document).toBeLessThanOrEqual(width.viewport + 1);
    await context.close();
  });

  test('the Metrics secondary view renders page-metric content after its lazy load', async ({ page }) => {
    const runtimeErrors: string[] = [];
    page.on('pageerror', (error) => runtimeErrors.push(error.message));
    await page.goto('/record/metrics/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#metrics-toggle')).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#metrics-body .mkt-kpis')).toBeVisible();
    await expect(page.locator('#metrics-body .mkt-kpi-num').first()).not.toHaveText('…');
    await expect(page.locator('#metrics-body')).not.toContainText('Could not load page metrics');
    await expect(page.locator('#metrics-body .met-table')).toBeVisible();
    expect(runtimeErrors, 'Metrics runtime errors').toEqual([]);
  });
});

test.describe('Record Room optional USAspending connector', () => {
  test('validates future saved rows in their normalized static shape', () => {
    const normalizedRow = {
      awardId: 'SAVED-001',
      recipientName: 'Ravonics LLC',
      recipientUei: 'YCBDVKN1A9G7',
      awardAmount: -7500,
      awardingAgency: 'A federal agency',
      startDate: '2026-01-15',
      description: 'A saved deobligation row'
    };
    const normalized = validateSavedAwardSnapshot({
      ...savedAwardSnapshot,
      result: { ...savedAwardSnapshot.result, records: [normalizedRow] }
    });
    expect(normalized.result.records).toEqual([normalizedRow]);
    expect(() =>
      validateSavedAwardSnapshot({
        ...savedAwardSnapshot,
        query: { ...savedAwardSnapshot.query, limit: 100 },
        result: { ...savedAwardSnapshot.result, limit: 100 }
      })
    ).toThrow();
    expect(() =>
      validateSavedAwardSnapshot({
        ...savedAwardSnapshot,
        result: { ...savedAwardSnapshot.result, records: Array.from({ length: 11 }, () => normalizedRow) }
      })
    ).toThrow(/row limit/);
  });

  test('does not request on load and sends the bounded exact-UEI query only after Refresh', async ({
    page
  }) => {
    let postCount = 0;
    let payload: Record<string, unknown> | undefined;
    await page.route(awardApi, async (route) => {
      if (route.request().method() === 'POST') {
        postCount += 1;
        payload = route.request().postDataJSON() as Record<string, unknown>;
      }
      await fulfillAwardResponse(route, [ravonicsAward]);
    });

    await page.goto('/record/federal/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('[data-award-live-status]')).toContainText('No live request');
    expect(postCount).toBe(0);

    await page.locator('[data-award-refresh]').click();
    await expect(page.locator('[data-award-live-status]')).toContainText(
      '1 exact-UEI-matched prime award row'
    );
    expect(postCount).toBe(1);
    expect(payload).toMatchObject({
      spending_level: 'awards',
      subawards: false,
      limit: 10,
      page: 1,
      fields: [
        'Award ID',
        'Recipient Name',
        'Recipient UEI',
        'Award Amount',
        'Awarding Agency',
        'Start Date',
        'Description'
      ],
      filters: {
        award_type_codes: ['A', 'B', 'C', 'D'],
        recipient_search_text: ['YCBDVKN1A9G7']
      }
    });
  });

  test('keeps the dated award finding readable and removes the live button without JavaScript', async ({
    browser
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto('/record/federal/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('[data-award-snapshot-finding]')).toContainText('September 9, 2026');
    await expect(page.locator('[data-award-saved-empty]')).toHaveText('Saved table: no rows returned.');
    await expect(page.locator('[data-award-live-panel]')).toBeHidden();
    await context.close();
  });

  test('renders an empty live page as unknown rather than a fabricated zero', async ({ page }) => {
    await page.route(awardApi, (route) => fulfillAwardResponse(route, []));
    await page.goto('/record/federal/', { waitUntil: 'domcontentloaded' });
    const savedFinding = await page.locator('[data-award-snapshot-finding]').innerText();
    await page.locator('[data-award-refresh]').click();
    await expect(page.locator('[data-award-live-status]')).toContainText('not proof of zero awards');
    await expect(page.locator('[data-award-snapshot-finding]')).toHaveText(savedFinding);
    await expect(page.locator('[data-award-live-results]')).toBeHidden();
  });

  test('keeps valid rows while labeling malformed rows and additional pages as incomplete', async ({
    page
  }) => {
    const malformed = { ...ravonicsAward, 'Award ID': '' };
    await page.route(awardApi, (route) => fulfillAwardResponse(route, [ravonicsAward, malformed], true));
    await page.goto('/record/federal/', { waitUntil: 'domcontentloaded' });
    await page.locator('[data-award-refresh]').click();
    await expect(page.locator('[data-award-live-status]')).toContainText('Partial live result');
    await expect(page.locator('[data-award-live-status]')).toContainText('Additional pages are available');
    await expect(page.locator('[data-award-live-results] tbody tr')).toHaveCount(1);
    await expect(page.locator('[data-award-live-results]')).toContainText('SYNTHETIC-RAVONICS-001');
  });

  test('accepts a negative deobligation amount as a valid federal award value', async ({ page }) => {
    await page.route(awardApi, (route) =>
      fulfillAwardResponse(route, [{ ...ravonicsAward, 'Award Amount': -7500 }])
    );
    await page.goto('/record/federal/', { waitUntil: 'domcontentloaded' });
    await page.locator('[data-award-refresh]').click();
    await expect(page.locator('[data-award-live-status]')).toContainText(
      '1 exact-UEI-matched prime award row'
    );
    await expect(page.locator('[data-award-live-results]')).toContainText('-$7,500');
  });

  test('rejects missing requested fields and responses outside the bounded first page', async ({ page }) => {
    const missingField: Record<string, unknown> = { ...ravonicsAward };
    delete missingField.Description;
    await page.route(awardApi, (route) => fulfillAwardResponse(route, [missingField]));
    await page.goto('/record/federal/', { waitUntil: 'domcontentloaded' });
    await page.locator('[data-award-refresh]').click();
    await expect(page.locator('[data-award-live-status]')).toContainText('failed validation');

    await page.unroute(awardApi);
    await page.route(awardApi, async (route) => {
      if (route.request().method() === 'OPTIONS') {
        await fulfillAwardResponse(route, []);
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: corsHeaders,
        body: JSON.stringify({
          spending_level: 'awards',
          limit: 10,
          results: [],
          page_metadata: { page: 2, hasNext: false }
        })
      });
    });
    await page.locator('[data-award-refresh]').click();
    await expect(page.locator('[data-award-live-status]')).toContainText('failed validation');

    await page.unroute(awardApi);
    await page.route(awardApi, (route) =>
      fulfillAwardResponse(
        route,
        Array.from({ length: 11 }, () => ravonicsAward)
      )
    );
    await page.locator('[data-award-refresh]').click();
    await expect(page.locator('[data-award-live-status]')).toContainText('failed validation');

    await page.unroute(awardApi);
    await page.route(awardApi, async (route) => {
      if (route.request().method() === 'OPTIONS') {
        await fulfillAwardResponse(route, []);
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: corsHeaders,
        body: JSON.stringify({
          spending_level: 'awards',
          limit: 100,
          results: Array.from({ length: 100 }, () => ravonicsAward),
          page_metadata: { page: 1, hasNext: false }
        })
      });
    });
    await page.locator('[data-award-refresh]').click();
    await expect(page.locator('[data-award-live-status]')).toContainText('failed validation');
  });

  test('rejects mismatched recipients without rendering their data', async ({ page }) => {
    const mismatched = {
      ...ravonicsAward,
      'Recipient UEI': 'OTHER-UEI-0001',
      Description: '<img src=x onerror=alert(1)>'
    };
    await page.route(awardApi, (route) => fulfillAwardResponse(route, [mismatched]));
    await page.goto('/record/federal/', { waitUntil: 'domcontentloaded' });
    await page.locator('[data-award-refresh]').click();
    await expect(page.locator('[data-award-live-status]')).toContainText(
      'did not match the Ravonics UEI exactly'
    );
    await expect(page.locator('[data-award-live-results]')).toBeHidden();
    await expect(page.locator('[data-award-live-results] img')).toHaveCount(0);
  });

  test('renders untrusted fields as text and preserves the saved finding on malformed and failed refreshes', async ({
    page
  }) => {
    const xss = { ...ravonicsAward, Description: '<img src=x onerror=window.bad=1>plain text' };
    await page.route(awardApi, (route) => fulfillAwardResponse(route, [xss]));
    await page.goto('/record/federal/', { waitUntil: 'domcontentloaded' });
    const savedFinding = await page.locator('[data-award-snapshot-finding]').innerText();
    await page.locator('[data-award-refresh]').click();
    await expect(page.locator('[data-award-live-results]')).toContainText('plain text');
    await expect(page.locator('[data-award-live-results] img')).toHaveCount(0);
    await expect(page.locator('[data-award-snapshot-finding]')).toHaveText(savedFinding);

    await page.unroute(awardApi);
    await page.route(awardApi, (route) => route.abort());
    await page.locator('[data-award-refresh]').click();
    await expect(page.locator('[data-award-live-status]')).toContainText('Live result unavailable');
    await expect(page.locator('[data-award-snapshot-finding]')).toHaveText(savedFinding);
  });

  test('reports an aborted request as a timeout or error while leaving the saved result visible', async ({
    page
  }) => {
    await page.route(awardApi, (route) => route.abort());
    await page.goto('/record/federal/', { waitUntil: 'domcontentloaded' });
    const savedFinding = await page.locator('[data-award-snapshot-finding]').innerText();
    await page.locator('[data-award-refresh]').click();
    await expect(page.locator('[data-award-live-status]')).toContainText('Live result unavailable');
    await expect(page.locator('[data-award-snapshot-finding]')).toHaveText(savedFinding);
  });
});
