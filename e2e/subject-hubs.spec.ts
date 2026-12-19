import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 375, height: 812 } });

const hubCases = [
  ['English', '/english', '/english/lkg'],
  ['Maths', '/math', '/math-quest?grade=LKG'],
  ['Logic', '/logic', '/sudoku?grade=LKG'],
  ['Science', '/science', '/science-lab?grade=LKG'],
] as const;

for (const [subject, route, destination] of hubCases) {
  test(`${subject} hub defaults to My class and launches one class CTA`, async ({ page }) => {
    await page.goto(route);
    await expect(page.getByText('My class: LKG')).toBeVisible();
    const practise = page.getByRole('link', { name: 'Practise LKG' });
    const card = page.locator('.band').filter({ has: practise });
    await expect(card).toBeVisible();
    await expect(card.getByRole('link')).toHaveCount(1);
    await expect(practise).toBeVisible();
    await expect(card.locator('.band-content p a')).toHaveCount(0);
    const dimensions = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(dimensions, `${subject} hub overflows at 375px`).toBeLessThanOrEqual(0);
    await practise.click();
    await page.waitForURL(url => `${url.pathname}${url.search}` === destination);
    const landed = new URL(page.url());
    expect(landed.searchParams.get('topic')).toBeNull();
  });
}
