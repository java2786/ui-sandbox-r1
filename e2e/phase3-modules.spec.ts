import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import type { FractionsPack, WordBuilderPack } from '../src/app/core/content.models';

test.use({ viewport: { width: 375, height: 812 } });

async function loadPack<T>(page: Page, name: string): Promise<T> {
  const response = await page.request.get(`/assets/content/${name}.json`);
  expect(response.ok(), `${name} content should be available`).toBeTruthy();
  return await response.json() as T;
}

async function clickAvailableTile(page: Page, tile: string): Promise<void> {
  const buttons = await page.getByRole('button', { name: /^Add tile / }).all();
  for (const button of buttons) {
    const label = await button.getAttribute('aria-label');
    if (label?.startsWith(`Add tile ${tile}, option `) && await button.isEnabled()) {
      await button.click();
      return;
    }
  }
  throw new Error(`No available tile button found for ${tile}`);
}

async function buildWordAnswer(page: Page, tiles: readonly string[]): Promise<void> {
  for (const tile of tiles) await clickAvailableTile(page, tile);
}

async function expectNoAxeViolations(page: Page, route: string): Promise<void> {
  const results = await new AxeBuilder({ page }).analyze();
  const details = results.violations.map(violation => ({ id: violation.id, impact: violation.impact, selectors: violation.nodes.map(node => node.target) }));
  if (details.length) console.error(`AXE violations on ${route}:\n${JSON.stringify(details, null, 2)}`);
  expect(results.violations, `AXE violations on ${route}: ${JSON.stringify(details, null, 2)}`).toEqual([]);
}

test('Word Builder deep link keeps reveals at zero stars, resets by card and grade, and records Parents telemetry', async ({ page }) => {
  const pack = await loadPack<WordBuilderPack>(page, 'phase3-word-builder');
  const round = pack.grades.find(candidate => candidate.grade === 'UKG');
  if (!round) throw new Error('Word Builder UKG round is required');
  const challenge = round.challenges[0];
  const distractor = challenge.tiles.find(tile => !challenge.answer.includes(tile));
  if (!distractor) throw new Error('Word Builder challenge should have a distractor tile');

  await page.goto('/word-builder?grade=UKG');
  await expect(page).toHaveURL(/\/word-builder\?grade=UKG$/);
  await expect(page.getByRole('heading', { name: 'CVC Word Workshop' })).toBeVisible();
  await clickAvailableTile(page, distractor);
  await page.getByRole('button', { name: 'Check answer' }).click();
  await expect(page.getByText('Good try! Let’s think about it.')).toBeVisible();
  await expect(page.getByText(/^Answer:/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Show answer' }).click();
  await expect(page.getByText(`Answer: ${challenge.answer.join(challenge.separator)}.`)).toBeVisible();
  await page.getByRole('button', { name: 'Clear answer' }).click();
  await buildWordAnswer(page, challenge.answer);
  await page.getByRole('button', { name: 'Check answer' }).click();
  await expect(page.getByText('+0 stars (answer shown)', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: /Next challenge/ }).click();
  await expect(page.getByText('CHALLENGE 2 OF 5')).toBeVisible();
  await expect(page.getByText(/^Answer:/)).toHaveCount(0);

  const nextGradeRound = pack.grades.find(candidate => candidate.grade === 'Class 2');
  if (!nextGradeRound) throw new Error('Word Builder Class 2 round is required');
  await page.goto('/word-builder?grade=Class%202');
  await expect(page).toHaveURL(/\/word-builder\?grade=Class%202$/);
  await expect(page.getByRole('heading', { name: nextGradeRound.title })).toBeVisible();
  await expect(page.getByText(/^Answer:/)).toHaveCount(0);

  await page.goto('/parents');
  const activity = page.getByRole('listitem').filter({ hasText: 'Word & Spelling Builder' });
  await expect(activity).toContainText('ukg-cat');
  await expect(activity).toContainText('answer shown');
});

test('Fractions deep link keeps reveals at zero stars, resets by challenge and grade, and records Parents telemetry', async ({ page }) => {
  const pack = await loadPack<FractionsPack>(page, 'phase3-fractions');
  const round = pack.grades.find(candidate => candidate.grade === 'LKG');
  if (!round) throw new Error('Fractions LKG round is required');
  const challenge = round.challenges[0];
  if (typeof challenge.answer !== 'number') throw new Error('LKG fraction challenge should use a numeric part answer');

  await page.goto('/fractions?grade=LKG');
  await expect(page).toHaveURL(/\/fractions\?grade=LKG$/);
  await expect(page.getByRole('heading', { name: 'Fractions' })).toBeVisible();
  await page.getByRole('button', { name: 'Part 1 of 2' }).click();
  await page.getByRole('button', { name: 'Check answer' }).click();
  await expect(page.getByText('Good try! Let’s think about it.')).toBeVisible();
  await expect(page.getByText(/^Answer:/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Show answer' }).click();
  await expect(page.getByText(`Answer: ${challenge.answer}/${challenge.visuals[0].denominator}.`)).toBeVisible();
  for (let part = 1; part < challenge.answer; part += 1) await page.getByRole('button', { name: `Part ${part + 1} of ${challenge.visuals[0].denominator}` }).click();
  await page.getByRole('button', { name: 'Check answer' }).click();
  await expect(page.getByText('+0 stars (answer shown)', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: /Next challenge/ }).click();
  await expect(page.getByText('CHALLENGE 2 OF 5')).toBeVisible();
  await expect(page.getByText(/^Answer:/)).toHaveCount(0);

  const class3 = pack.grades.find(candidate => candidate.grade === 'Class 3');
  if (!class3) throw new Error('Fractions Class 3 round is required');
  await page.goto('/fractions?grade=Class%203');
  await expect(page).toHaveURL(/\/fractions\?grade=Class%203$/);
  await expect(page.getByText(class3.challenges[0].prompt)).toBeVisible();
  await expect(page.getByText(/^Answer:/)).toHaveCount(0);

  await page.goto('/parents');
  const activity = page.getByRole('listitem').filter({ hasText: 'Fractions' });
  await expect(activity).toContainText(challenge.id);
  await expect(activity).toContainText('answer shown');
});

test('Rewards reflects saved mastery and badge thresholds and links from Home', async ({ page }) => {
  await page.addInitScript(() => {
    const empty = { attempts: 0, completed: 0, firstTry: 0, secondTry: 0, multiTry: 0, revealedCompletions: 0, answerReveals: 0, starsEarned: 0 };
    const modules = Object.fromEntries(['math-quest', 'science-lab', 'sudoku', 'english', 'shopkeeper', 'clock-master', 'pattern-train', 'word-builder', 'fractions'].map(key => [key, { ...empty }])) as Record<string, typeof empty>;
    modules['fractions'] = { ...empty, attempts: 5, completed: 5, firstTry: 5, starsEarned: 50 };
    localStorage.setItem('kids-learn-play-progress', JSON.stringify({ selectedGrade: 'Class 2', stars: 50, streak: 0, firstTryCount: 5, secondTryCount: 0, multiTryCount: 0, revealedAnswerCount: 0, modules, completedBadges: [], gameBestScores: {}, activityLog: [{ gameKey: 'fractions', grade: 'Class 2', topic: 'class2-two-fourths', attempts: 1, answerRevealed: false, starsEarned: 10 }] }));
  });
  await page.goto('/');
  await page.getByRole('link', { name: /Rewards & Badges/ }).click();
  await expect(page).toHaveURL(/\/rewards$/);
  await expect(page.getByRole('heading', { name: 'Rewards & Badges' })).toBeVisible();
  await expect(page.getByRole('progressbar', { name: 'Fractions mastery' })).toHaveAttribute('aria-valuenow', '100');
  await expect(page.getByRole('article', { name: 'Fraction Explorer, earned' })).toBeVisible();
  await expect(page.getByRole('article', { name: '50-Star Explorer, earned' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Practise next: class2-two-fourths/ })).toBeVisible();
});

test('Phase 3 routes fit 375px and pass AXE accessibility checks', async ({ page }) => {
  const routes: ReadonlyArray<{ path: string; heading: string }> = [
    { path: '/word-builder?grade=UKG', heading: 'Word Builder' },
    { path: '/fractions?grade=Class%203', heading: 'Fractions' },
    { path: '/rewards', heading: 'Rewards & Badges' },
  ];
  for (const route of routes) {
    await page.goto(route.path);
    await expect(page.getByRole('heading', { name: route.heading, exact: true })).toBeVisible();
    const dimensions = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, viewportWidth: window.innerWidth }));
    expect(dimensions.scrollWidth, `Horizontal overflow on ${route.path}: ${JSON.stringify(dimensions)}`).toBeLessThanOrEqual(dimensions.viewportWidth);
    await expectNoAxeViolations(page, route.path);
  }
});
