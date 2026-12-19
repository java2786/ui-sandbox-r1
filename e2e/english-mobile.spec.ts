import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 375, height: 812 } });
for (const route of ['/english', '/english/lkg', '/english/ukg', '/english/class-1', '/english/class-2', '/english/class-3', '/english/class-4', '/english/class-5']) {
  test(`${route} displays accessible English content on mobile`, async ({ page }) => {
    await page.goto(route);
    await expect(page.getByRole('heading', { name: route === '/english' ? /English adventures/ : /ENGLISH PRACTICE|LKG|UKG|Class/ })).toBeVisible();
    if (route === '/english') await expect(page.getByRole('link', { name: /Practise LKG/ })).toBeVisible();
    else await expect(page.getByRole('button', { name: 'Check answer' })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.map(n => n.target) }))).toEqual([]);
  });
}
