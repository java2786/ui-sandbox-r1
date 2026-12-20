import { expect, test } from '@playwright/test';
import type { ClockMasterPack, PatternTrainPack, ShopkeeperPack } from '../src/app/core/content.models';

async function loadPack<T>(page: import('@playwright/test').Page, name: string): Promise<T> {
  const response = await page.request.get(`/assets/content/${name}.json`);
  expect(response.ok(), `Expected ${name} content pack to load`).toBeTruthy();
  return await response.json() as T;
}

test('Phase 2 adventures are reachable from Home and their subject hubs', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link').filter({ hasText: 'Shopkeeper Cash' }).click();
  await expect(page).toHaveURL(/\/shopkeeper\?grade=LKG$/);
  await expect(page.getByRole('heading', { name: /run the shop/ })).toBeVisible();

  await page.goto('/math');
  const shopkeeperLink = page.getByRole('link', { name: 'Try Shopkeeper Cash' });
  const clockLink = page.getByRole('link', { name: 'Try Clock & Time Master' });
  await expect(shopkeeperLink).toHaveAttribute('href', '/shopkeeper?grade=LKG');
  await expect(clockLink).toHaveAttribute('href', '/clock-master?grade=LKG');
  await shopkeeperLink.click();
  await expect(page).toHaveURL(/\/shopkeeper\?grade=LKG$/);

  await page.goto('/math');
  await page.getByRole('link', { name: /Clock & Time Master/ }).click();
  await expect(page).toHaveURL(/\/clock-master\?grade=LKG$/);
  await expect(page.getByRole('heading', { name: 'Clock & Time Master' })).toBeVisible();

  await page.goto('/logic');
  await page.getByRole('link', { name: /Pattern & Logic Train/ }).click();
  await expect(page).toHaveURL(/\/pattern-train\?grade=LKG$/);
  await expect(page.getByRole('heading', { name: 'Pattern & Logic Train' })).toBeVisible();
});

test('Shopkeeper deep link reveals for zero stars, resets between challenges and grade changes, and logs to Parents', async ({ page }) => {
  const pack = await loadPack<ShopkeeperPack>(page, 'phase2-shopkeeper');
  const task = pack.grades.find(round => round.grade === 'LKG')!.challenges[0];
  const bill = Math.round(task.items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0) * (100 - (task.discountPercent ?? 0)) / 100);
  const target = task.mode === 'change' ? (task.tendered ?? 0) - bill : bill;
  await page.goto('/shopkeeper?grade=LKG');
  await expect(page).toHaveURL(/\/shopkeeper\?grade=LKG$/);
  await expect(page.getByText(task.prompt)).toBeVisible();

  const feedback = page.locator('app-retry-feedback');
  await page.getByRole('button', { name: 'Check payment' }).click();
  await expect(feedback).toContainText('Good try');
  await expect(feedback.locator('.solution')).toHaveCount(0);
  await feedback.getByRole('button', { name: 'Show answer' }).click();
  await expect(feedback.locator('.solution')).toBeVisible();
  let remaining = target;
  for (const denomination of [...pack.denominations].sort((a, b) => b - a)) {
    const count = Math.floor(remaining / denomination);
    for (let index = 0; index < count; index++) {
      await page.getByRole('button', { name: `${denomination} ${denomination < 10 ? 'coin' : 'note'}`, exact: true }).click();
    }
    remaining -= count * denomination;
  }
  await expect(page.locator('.tray-heading')).toContainText(`₹${target}`);
  await page.getByRole('button', { name: 'Check payment' }).click();
  await expect(feedback).toContainText('+0 stars (answer shown)');
  await page.getByRole('button', { name: 'Next challenge' }).click();
  await expect(page.getByText('CHALLENGE 2 OF')).toBeVisible();
  await expect(feedback.locator('.solution')).toHaveCount(0);
  await expect(feedback).not.toContainText('Nice work!');

  await page.goto('/shopkeeper?grade=UKG');
  await expect(page.locator('.heading .eyebrow')).toContainText('UKG');
  await expect(page.locator('app-retry-feedback .solution')).toHaveCount(0);
  await page.goto('/parents');
  await expect(page.getByRole('heading', { name: 'Recent learning activity' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Recent learning activity' }).locator('..')).toContainText('Shopkeeper Cash');
  await expect(page.getByRole('heading', { name: 'Recent learning activity' }).locator('..')).toContainText('answer shown');
});

test('Clock deep link reveals for zero stars, resets on the next scene and grade, and logs to Parents', async ({ page }) => {
  const pack = await loadPack<ClockMasterPack>(page, 'phase2-clock-master');
  const task = pack.grades.find(round => round.grade === 'LKG')!.challenges[0];
  if (!task.scene) throw new Error('LKG clock fixture must be a scene-sort challenge.');
  await page.goto('/clock-master?grade=LKG');
  await expect(page).toHaveURL(/\/clock-master\?grade=LKG$/);
  await expect(page.getByText(task.prompt)).toBeVisible();

  const feedback = page.locator('app-retry-feedback');
  const wrong = ['Morning', 'Afternoon', 'Evening', 'Night'].find(value => value !== task.scene?.timeOfDay)!;
  await page.getByRole('button', { name: wrong, exact: true }).click();
  await page.getByRole('button', { name: 'Check time' }).click();
  await expect(feedback).toContainText('Good try');
  await expect(feedback).not.toContainText(`Answer: ${task.scene.timeOfDay}`);
  await feedback.getByRole('button', { name: 'Show answer' }).click();
  await expect(feedback).toContainText(`Answer: ${task.scene.timeOfDay}`);
  await page.getByRole('button', { name: task.scene.timeOfDay, exact: true }).click();
  await page.getByRole('button', { name: 'Check time' }).click();
  await expect(feedback).toContainText('+0 stars (answer shown)');
  await page.getByRole('button', { name: 'Next challenge' }).click();
  await expect(page.getByText('CHALLENGE 2 OF')).toBeVisible();
  await expect(feedback.locator('.solution')).toHaveCount(0);
  await expect(feedback).not.toContainText('That’s right!');

  await page.goto('/clock-master?grade=UKG');
  await expect(page.locator('.heading .eyebrow')).toContainText('UKG');
  await expect(page.locator('app-retry-feedback .solution')).toHaveCount(0);
  await page.goto('/parents');
  await expect(page.getByRole('heading', { name: 'Recent learning activity' }).locator('..')).toContainText('Clock & Time Master');
  await expect(page.getByRole('heading', { name: 'Recent learning activity' }).locator('..')).toContainText('answer shown');
});

test('Pattern Train deep link reveals for zero stars, resets on the next carriage and grade, and logs to Parents', async ({ page }) => {
  const pack = await loadPack<PatternTrainPack>(page, 'phase2-pattern-train');
  const task = pack.grades.find(round => round.grade === 'LKG')!.challenges[0];
  const wrong = task.choices.find(value => value !== task.answer)!;
  await page.goto('/pattern-train?grade=LKG');
  await expect(page).toHaveURL(/\/pattern-train\?grade=LKG$/);
  await expect(page.getByText(task.prompt)).toBeVisible();

  const feedback = page.locator('app-retry-feedback');
  await page.getByRole('button', { name: wrong, exact: true }).click();
  await page.getByRole('button', { name: 'Check pattern' }).click();
  await expect(feedback).toContainText('Good try');
  await expect(feedback).not.toContainText(`Answer: ${task.answer}`);
  await feedback.getByRole('button', { name: 'Show answer' }).click();
  await expect(feedback).toContainText(`Answer: ${task.answer}`);
  await page.getByRole('button', { name: task.answer, exact: true }).click();
  await page.getByRole('button', { name: 'Check pattern' }).click();
  await expect(feedback).toContainText('+0 stars (answer shown)');
  await page.getByRole('button', { name: 'Next challenge' }).click();
  await expect(page.getByText('CHALLENGE 2 OF')).toBeVisible();
  await expect(feedback.locator('.solution')).toHaveCount(0);
  await expect(feedback).not.toContainText('Pattern complete!');

  await page.goto('/pattern-train?grade=UKG');
  await expect(page.locator('.heading .eyebrow')).toContainText('UKG');
  await expect(page.locator('app-retry-feedback .solution')).toHaveCount(0);
  await page.goto('/parents');
  await expect(page.getByRole('heading', { name: 'Recent learning activity' }).locator('..')).toContainText('Pattern & Logic Train');
  await expect(page.getByRole('heading', { name: 'Recent learning activity' }).locator('..')).toContainText('answer shown');
});
