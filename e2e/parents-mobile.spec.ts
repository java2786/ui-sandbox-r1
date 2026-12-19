import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 375, height: 812 } });
test('parents page and header fit and are accessible on mobile', async ({ page }) => {
  await page.goto('/parents');
  await expect(page.getByRole('heading', { name: 'Learning at a glance' })).toBeVisible();
  await expect(page.getByText('Complete an activity to see the breakdown.')).toBeVisible();
  await expect(page.getByText('Play a few activities to see learning patterns here.')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await expect(page.getByRole('link', { name: 'Parents', exact: true })).toBeVisible();
});

test('populated parent charts remain accessible on mobile', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('kids-learn-play-progress', JSON.stringify({ stars: 16, modules: { 'math-quest': { attempts: 3, completed: 2, firstTry: 1, secondTry: 1, multiTry: 0, revealedCompletions: 0, answerReveals: 0, starsEarned: 16 } } }));
  });
  await page.goto('/parents');
  await expect(page.getByRole('img', { name: /Completed activities by attempt tier/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
