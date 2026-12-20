import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 375, height: 812 } });

const readySelectors: Record<string, string> = {
  '/': '#games-title', '/math': '.heading h1', '/logic': '.heading h1', '/science': '.heading h1',
  '/math-quest': '.quest-card h2', '/sudoku': '.board[role="group"]', '/science-lab': '.item-card h3',
  '/shopkeeper': '.challenge h3', '/clock-master': '.challenge h3', '/pattern-train': '.challenge h3',
};

for (const route of Object.keys(readySelectors)) {
  test(`${route} fits a mobile viewport and has no accessibility violations`, async ({ page }) => {
    await page.goto(route, { waitUntil: 'load' });
    await expect(page.locator(readySelectors[route])).toBeVisible();

    const dimensions = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      viewportWidth: window.innerWidth,
    }));
    expect(dimensions.scrollWidth, `Horizontal overflow on ${route}: ${JSON.stringify(dimensions)}`)
      .toBeLessThanOrEqual(dimensions.viewportWidth);

    const results = await new AxeBuilder({ page }).analyze();
    const details = results.violations.map(violation => ({
      id: violation.id,
      impact: violation.impact,
      selectors: violation.nodes.map(node => node.target),
    }));
    if (details.length) console.error(`Accessibility violations on ${route}:\n${JSON.stringify(details, null, 2)}`);
    expect(results.violations, `Accessibility violations on ${route}: ${JSON.stringify(details, null, 2)}`).toEqual([]);
  });
}
