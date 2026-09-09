import { expect, test } from '@playwright/test';
import { RECORD_PAGES } from '../src/data/record-pages';
import { collectLiveRoutes } from '../scripts/site-routes.mjs';

const reportPages = RECORD_PAGES.filter((recordPage) => recordPage.slug !== 'screens');

// These phrases were generated as prompts, workflows, or generic editorial
// scaffolding. A factual report can explain a decision without asking the
// visitor to complete a worksheet or read a theory exercise.
const fillerPatterns: RegExp[] = [
  /\b(?:reader )?worksheet\b/i,
  /\bcopy this route\b/i,
  /\bexport as text\b/i,
  /\bthe useful question is not\b/i,
  /\bfour questions?\b/i,
  /\b(?:question|counterpoint|evidence) prompt(?:s)?\b/i,
  /\binspect the tension\b/i,
  /\bmake the system inspectable\b/i,
  /\buse this route when\b/i,
  /\bcontinue the route\b/i,
  /\bread the evidence trail\b/i,
  /\bchoose a reader path\b/i,
  /\brole filter\b/i,
  /\bcampaign brief\b/i,
  /\bclaim or question\b/i,
  /\brecheck before filing\b/i
];

const editableNoteSelectors = ['textarea', '[contenteditable="true"]'].join(', ');
const allowedReportFormSelectors = 'form[data-explorer-controls], form[data-metrics-controls]';

test.describe('Record Room factual report contract', () => {
  test('report pages are self-contained static information with no note-taking controls or filler copy', async ({
    browser
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    const externalRequests: string[] = [];
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (url.origin !== 'http://127.0.0.1:8789') externalRequests.push(request.url());
    });

    for (const recordPage of reportPages) {
      const response = await page.goto(recordPage.route, { waitUntil: 'domcontentloaded' });
      expect(response?.status(), `${recordPage.route} direct response`).toBe(200);
      await expect(page.locator('body')).not.toContainText('Loading latest capture metadata');
      const article = page.locator(
        `.record-editorial[data-record-slug="${recordPage.slug}"] .record-editorial-page`
      );
      await expect(article, `${recordPage.route} article`).toBeVisible();
      await expect(article.locator('h1'), `${recordPage.route} h1`).toHaveCount(1);
      if (recordPage.initialView === 'editorial') {
        await expect(page.locator('.sidebar-edge')).toBeHidden();
        await expect(page.locator('.preview-edge')).toBeHidden();
      }

      const text = (await article.innerText()).replace(/\s+/g, ' ').trim();
      expect(text.length, `${recordPage.route} substantive copy`).toBeGreaterThan(500);
      for (const pattern of fillerPatterns) {
        expect(text, `${recordPage.route} contains disallowed filler: ${pattern}`).not.toMatch(pattern);
      }
      await expect(
        article.locator(editableNoteSelectors),
        `${recordPage.route} note-taking controls`
      ).toHaveCount(0);
      const formCount = await article.locator('form').count();
      const allowedFormCount = await article.locator(allowedReportFormSelectors).count();
      expect(formCount, `${recordPage.route} contains an unapproved form`).toBe(allowedFormCount);

      const shortSections = await article.locator('section').evaluateAll((sections) =>
        sections
          .map((section) => ({
            heading: section.querySelector('h2,h3')?.textContent?.trim() || '',
            text: section.textContent?.trim() || ''
          }))
          .filter((section) => section.text.length > 0 && section.text.length < 40)
          .map((section) => section.heading || section.text)
      );
      expect(shortSections, `${recordPage.route} nearly empty sections`).toEqual([]);
    }

    expect(externalRequests, 'static report pages must not require external network access').toEqual([]);
    await context.close();
  });

  test('the company record states identity, founder attribution, and its evidence limits', async ({
    page
  }) => {
    await page.goto('/record/', { waitUntil: 'domcontentloaded' });
    const facts = await page.locator('.record-editorial-page').innerText();
    expect(facts).toContain('Ravonics LLC');
    expect(facts).toContain('YCBDVKN1A9G7');
    expect(facts).toContain('20DS8');
    expect(facts).toMatch(/Ravenswood,?\s+West Virginia|Ravenswood,?\s+WV/i);
    expect(facts).toMatch(/2026/);
    expect(facts).toMatch(/no\s+(?:corporate\s+)?past[- ]performance/i);

    await page.goto('/record/leadership/', { waitUntil: 'domcontentloaded' });
    const leadership = await page.locator('.record-editorial-page').innerText();
    expect(leadership).toContain('Sean Hackney');
    expect(leadership).toMatch(/founder/i);
    expect(leadership).toContain('Ravonics');

    const allReportText = `${facts} ${leadership}`;
    expect(allReportText).toMatch(
      /(?:no\s+(?:public\s+)?financial(?:s| statements?| information)?|financial(?:s| statements?| information)?\s+(?:are|is)\s+(?:not\s+)?(?:published|available|reported))/i
    );
    expect(allReportText).not.toMatch(
      /Ravonics\s+(?:has|holds|completed|delivered|won|received)\s+(?:an?\s+)?(?:contract|award|CPARS|past performance|revenue)/i
    );
  });

  test('facts and leadership expose dated source-backed evidence', async ({ page }) => {
    await page.goto('/record/', { waitUntil: 'domcontentloaded' });
    const facts = page.locator('.record-editorial-page');
    await expect(facts).toContainText('Organization 613119');
    await expect(facts).toContainText('record reviewed 9 September 2026');
    await expect(facts).toContainText('SBA profile last updated 1 September 2026');
    await expect(facts).toContainText('program entrance date shown as 22 June 2026');
    await expect(facts).toContainText('Published acquisition classifications');
    await expect(facts).toContainText('541715 is not shown as SBA-registered');
    await expect(facts).toContainText('Droid Ops Inc');
    await expect(facts).toContainText('150+ NIST 800-53 controls');
    await expect(
      facts.locator('a[href="https://search.certifications.sba.gov/profile/YCBDVKN1A9G7/20DS8"]')
    ).not.toHaveCount(0);

    await page.goto('/record/leadership/', { waitUntil: 'domcontentloaded' });
    const leadership = page.locator('.record-editorial-page');
    await expect(leadership).toContainText('Research biographies supplied by Ravonics.');
    await expect(leadership).toContainText('Ravonics as a federal IT contributor');
    await expect(leadership.locator('a[href="https://instarlab.org/research/consortium/"]')).not.toHaveCount(
      0
    );
    await expect(leadership).toContainText('Dream Limited');
    await expect(leadership).toContainText('Droid Ops Inc');
    await expect(leadership).toContainText('Viper Dynamics');
    await expect(leadership).toContainText('INSTAR Lab Inc');
  });

  test('site-route metadata stays in parity with the Record Room registry', async () => {
    const registered = RECORD_PAGES.map((recordPage) => ({
      route: recordPage.route,
      title: `${recordPage.title} | Ravonics Record Room`,
      description: recordPage.description
    })).sort((left, right) => left.route.localeCompare(right.route));
    const live = collectLiveRoutes()
      .filter((route) => route.route.startsWith('/record/'))
      .map((route) => ({ route: route.route, title: route.title, description: route.description }))
      .sort((left, right) => left.route.localeCompare(right.route));
    expect(live).toEqual(registered);
  });

  test('marketing metadata inventory renders the three source HTML records', async ({ page }) => {
    const expected = collectLiveRoutes()
      .filter((route) => ['/', '/capabilities/ai.html', '/company/doing-business.html'].includes(route.route))
      .sort((left, right) => left.route.localeCompare(right.route));
    expect(expected).toHaveLength(3);

    await page.goto('/record/marketing/', { waitUntil: 'domcontentloaded' });
    const rows = page.locator('.record-marketing__metadata-table tbody tr');
    await expect(rows).toHaveCount(expected.length);
    const rendered = await rows.evaluateAll((elements) =>
      elements.map((row) => [
        row.querySelector('th')?.textContent?.trim() || '',
        ...Array.from(row.querySelectorAll('td')).map((cell) => cell.textContent?.trim() || '')
      ])
    );
    expect(rendered).toEqual(
      expected.map((route) => [route.route, route.source, route.title, route.description, route.canonical])
    );
  });

  test('the report keeps substantive text available with scripts and external services unavailable', async ({
    browser
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: true });
    const page = await context.newPage();
    await page.route('https://**/*', (route) => route.abort());
    await page.goto('/record/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.record-editorial-page h1')).toBeVisible();
    await expect(page.locator('.record-editorial-page')).toContainText('Ravonics');
    await expect(
      page.locator('.record-editorial-page').locator('textarea, [contenteditable="true"]')
    ).toHaveCount(0);
    await context.close();
  });
});
