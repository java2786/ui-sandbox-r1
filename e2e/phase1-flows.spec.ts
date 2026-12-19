import { expect, test } from '@playwright/test';
import type { DragSortQuestion, EnglishCurriculum, QuestionPack } from '../src/app/core/content.models';

test('Home opens the Maths hub and a MathQuest retry can be completed', async ({ page }) => {
  await page.goto('/');
  await page.locator('.game-card').filter({ hasText: 'Word Problem Quest' }).click();
  await expect(page).toHaveURL(/\/math$/);
  await page.getByRole('link', { name: 'Practise LKG' }).click();
  await expect(page).toHaveURL(/\/math-quest\?grade=LKG$/);
  await expect(page.getByRole('heading', { name: /Word Problem Quest/ })).toBeVisible();

  await page.getByLabel('Your answer').fill('0');
  await page.getByRole('button', { name: 'Check answer' }).click();
  const feedback = page.locator('app-retry-feedback');
  await expect(feedback).toContainText('Good try');
  await expect(feedback.locator('.solution')).toHaveCount(0);
  await feedback.getByRole('button', { name: 'Show answer' }).click();
  const revealed = await feedback.locator('.solution').innerText();
  const answer = revealed.match(/Answer:\s*(\d+)/)?.[1];
  expect(answer, `Expected a numeric solution in: ${revealed}`).toBeTruthy();
  await page.getByLabel('Your answer').fill(answer!);
  await page.getByRole('button', { name: 'Check answer' }).click();
  await expect(feedback).toContainText('Wonderful work');
  await expect(feedback).toContainText('+0 stars (answer shown)');
});

test('Home class selection carries into the Maths hub and practice URL', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Class 3' }).click();
  await page.locator('.game-card').filter({ hasText: 'Word Problem Quest' }).click();
  await expect(page).toHaveURL(/\/math$/);
  await expect(page.getByText('My class: Class 3')).toBeVisible();
  await page.getByRole('link', { name: 'Practise Class 3' }).click();
  await expect(page).toHaveURL(/\/math-quest\?grade=Class%203$/);
  await expect(page.locator('.heading .eyebrow')).toContainText('MATH ADVENTURE · Class 3');
});

test('Sudoku can be completed with the Hint control', async ({ page }) => {
  await page.goto('/logic');
  await page.getByRole('link', { name: 'Practise LKG' }).click();
  await expect(page).toHaveURL(/\/sudoku\?grade=LKG$/);
  const board = page.getByRole('group', { name: /Sudoku board$/ });
  await expect(board).toBeVisible();
  const boardCellCount = await board.getByRole('button').count();
  const status = page.locator('.message');
  for (let attempt = 0; attempt < boardCellCount; attempt++) {
    if ((await status.innerText()).startsWith('Wonderful!')) break;
    await page.getByRole('button', { name: /Hint/ }).click();
  }
  await expect(status).toContainText('Wonderful! You solved the puzzle');
  await expect(status).toContainText('stars');
});

test('Science lets a learner correct a sort and finish the round', async ({ page }) => {
  await page.goto('/science');
  const sciencePackResponse = page.waitForResponse(response => new URL(response.url()).pathname === '/assets/content/phase1-science.json' && response.ok());
  await page.getByRole('link', { name: 'Practise LKG' }).click();
  await expect(page).toHaveURL(/\/science-lab\?grade=LKG$/);
  const loadedPack = await (await sciencePackResponse).json() as QuestionPack;
  const round = loadedPack.questions.find((question): question is DragSortQuestion => question.id === 'living' && question.type === 'drag-sort');
  expect(round).toBeDefined();
  if (!round) throw new Error('Missing Living or Non-Living round in the Science content pack.');
  await expect(page.getByRole('heading', { name: round.title })).toBeVisible();

  for (let card = 0; card < 8; card++) {
    const feedback = page.locator('app-retry-feedback');
    await expect(page.locator('.item-card h3')).toHaveText(round.items[card].name);
    const cardName = await page.locator('.item-card h3').innerText();
    const item = round.items.find(candidate => candidate.name === cardName);
    expect(item, `Expected ${cardName} in the Living round content`).toBeDefined();
    if (!item) throw new Error(`Missing category for ${cardName}.`);
    const correctCategory = item.category;
    const wrongCategory = round.categories.find(category => category !== correctCategory);
    expect(wrongCategory, `Expected a wrong category for ${cardName}`).toBeDefined();
    if (!wrongCategory) throw new Error(`No alternative category for ${cardName}.`);
//    console.info(`[Science E2E] card=${JSON.stringify(cardName)} correctCategory=${JSON.stringify(correctCategory)} wrongCategory=${JSON.stringify(wrongCategory)}`);

    await page.getByRole('button', { name: wrongCategory, exact: true }).click();
    await expect(feedback, `Expected ${JSON.stringify(wrongCategory)} to be incorrect for ${JSON.stringify(cardName)} (correct: ${JSON.stringify(correctCategory)}).`).toContainText('Good try');
    await feedback.getByRole('button', { name: 'Show answer' }).click();
    await expect(feedback.locator('.solution')).toContainText(`Answer: ${correctCategory}`);
    await page.getByRole('button', { name: correctCategory, exact: true }).click();
    await expect(feedback).toContainText('Great sorting');
    await expect(feedback.getByRole('button', { name: /Next card|Finish round/ })).toBeVisible();
    await feedback.getByRole('button', { name: /Next card|Finish round/ }).click();
    if (card < round.items.length - 1) await expect(page.locator('.item-card h3')).toHaveText(round.items[card + 1].name);
  }
  await expect(page.getByRole('heading', { name: 'Round complete!' })).toBeVisible();
});

test('English sample activities support retry, reveal, sorting, and tile building', async ({ page }) => {
  await page.goto('/english');
  const englishPackResponse = page.waitForResponse(response => new URL(response.url()).pathname === '/assets/content/english-curriculum.json' && response.ok());
  await page.getByRole('link', { name: 'Practise LKG' }).click();
  await expect(page).toHaveURL(/\/english\/lkg$/);
  const curriculum = await (await englishPackResponse).json() as EnglishCurriculum;
  const band = curriculum.grades.find(candidate => candidate.grade === 'LKG');
  expect(band).toBeDefined();
  if (!band) throw new Error('Missing LKG activities in the English curriculum.');
  const multipleChoice = band.activities.find(activity => activity.id === 'choose');
  const sorting = band.activities.find(activity => activity.id === 'sort');
  const tileBuild = band.activities.find(activity => activity.id === 'build');
  expect(multipleChoice?.type).toBe('mcq'); expect(sorting?.type).toBe('sort'); expect(tileBuild?.type).toBe('tile-build');
  if (multipleChoice?.type !== 'mcq' || sorting?.type !== 'sort' || tileBuild?.type !== 'tile-build') throw new Error('The LKG curriculum is missing a sample activity type.');
  await expect(page.getByRole('heading', { name: multipleChoice.prompt })).toBeVisible();

  const wrongLetter = multipleChoice.options.find(option => option !== multipleChoice.answer);
  expect(wrongLetter).toBeDefined();
  await page.getByRole('button', { name: wrongLetter!, exact: true }).click();
  await page.getByRole('button', { name: 'Check answer' }).click();
  const feedback = page.locator('app-retry-feedback');
  await expect(feedback).toContainText('Good try');
  await expect(feedback).not.toContainText(`Answer: ${multipleChoice.answer}`);
  await feedback.getByRole('button', { name: 'Show answer' }).click();
  await expect(feedback).toContainText(`Answer: ${multipleChoice.answer}`);
  await page.getByRole('button', { name: multipleChoice.answer, exact: true }).click();
  await page.getByRole('button', { name: 'Check answer' }).click();
  await expect(feedback).toContainText('+0 stars (answer shown)');
  await page.getByRole('button', { name: 'Next activity' }).click();

  const wrongCategory = sorting.categories.find(category => category !== sorting.answer);
  expect(wrongCategory).toBeDefined();
  const categoryButtons = page.getByRole('group', { name: 'Choose a category' }).getByRole('button');
  await categoryButtons.filter({ hasText: wrongCategory! }).click();
  await page.getByRole('button', { name: 'Check answer' }).click();
  await expect(feedback).toContainText('Good try');
  await feedback.getByRole('button', { name: 'Show answer' }).click();
  await expect(feedback).toContainText(`Answer: ${sorting.answer}`);
  await categoryButtons.filter({ hasText: sorting.answer }).click();
  await page.getByRole('button', { name: 'Check answer' }).click();
  await page.getByRole('button', { name: 'Next activity' }).click();
  const usedTileIndices = new Set<number>();
  for (const tile of tileBuild.answer) {
    const tileIndex = tileBuild.tiles.findIndex((candidate, index) => candidate === tile && !usedTileIndices.has(index));
    expect(tileIndex).toBeGreaterThanOrEqual(0);
    usedTileIndices.add(tileIndex);
    await page.getByRole('button', { name: `Add tile ${tileBuild.tiles[tileIndex]}, option ${tileIndex + 1}`, exact: true }).click();
  }
  await page.getByRole('button', { name: 'Check answer' }).click();
  await page.getByRole('button', { name: 'Finish practice' }).click();
  await expect(page.getByText('You finished the sample activities for LKG.')).toBeVisible();
});

test('Parents navigation opens analytics and returns to adventures', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Parents', exact: true }).click();
  await expect(page).toHaveURL(/\/parents$/);
  await expect(page.getByRole('heading', { name: 'Learning at a glance' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to adventures' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { name: 'Choose an adventure' })).toBeVisible();
});

test('Header reset confirms and clears persisted stars', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('kids-learn-play-progress', JSON.stringify({ stars: 37, streak: 2, selectedGrade: 'Class 2' })));
  await page.goto('/');
  await expect(page.locator('.progress')).toContainText('37');
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Reset progress' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('.progress')).toContainText('0');
  await expect(page.getByText('For LKG')).toBeVisible();
});
