import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { ContentService } from '../../core/content.service';
import { DragSortQuestion, isQuestionPack } from '../../core/content.models';
import { ProgressService } from '../../core/progress.service';
import scienceData from '../../../../public/assets/content/phase1-science.json';
import { ScienceLab } from './science-lab';
import { ScienceService } from './science.service';

if (!isQuestionPack(scienceData)) throw new Error('Invalid science content pack');
const scienceRounds = scienceData.questions.filter((question): question is DragSortQuestion => question.type === 'drag-sort');
function categoryForCard(root: HTMLElement, wrong = false): string {
  const name = root.querySelector('.item-card h3')?.textContent?.trim();
  const round = scienceRounds.find(candidate => candidate.items.some(item => item.name === name));
  const item = round?.items.find(candidate => candidate.name === name);
  if (!round || !item) throw new Error(`No science content category for ${name ?? 'current card'}`);
  return wrong ? round.categories.find(category => category !== item.category)! : item.category;
}
function chooseBucket(root: HTMLElement, category: string): void {
  const button = Array.from(root.querySelectorAll<HTMLButtonElement>('.buckets button')).find(candidate => candidate.textContent?.includes(category));
  if (!button) throw new Error(`No bucket button for ${category}`);
  button.click();
}

describe('ScienceLab', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [ScienceLab], providers: [provideRouter([]), { provide: ContentService, useValue: { loading: signal(new Set()), errors: signal({}), load: () => Promise.resolve({ questions: [] }) } }, { provide: ScienceService, useValue: {
      roundsForGrade: () => [{ id: 'test', title: 'Test', prompt: 'Pick one', grades: ['LKG'], categories: ['Living', 'Non-Living'], items: [{ name: 'Dog', icon: '🐕', category: 'Living', explanation: 'A dog grows.' }] }],
      matches: (item: { category: string }, category: string) => item.category === category,
    } }] });
  });
  afterEach(() => localStorage.clear());
  it('explains a mistake, permits a retry, and rewards a finished round once', async () => {
    const fixture = TestBed.createComponent(ScienceLab); await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    chooseBucket(element, categoryForCard(element, true)); await fixture.whenStable();
    expect(element.textContent).toContain('Good try');
    const retry = element.querySelector('app-retry-feedback')!;
    expect(retry.textContent).not.toContain('A dog grows.');
    expect(retry.textContent).not.toContain('Living');
    expect(retry.querySelector('.attempt-cue')?.textContent).toContain('Try #1');
    chooseBucket(element, categoryForCard(element, true)); await fixture.whenStable();
    expect(retry.querySelector('.attempt-cue')?.textContent).toContain('Try #2');
    expect(retry.querySelector('.retry')?.classList.contains('pulse-even')).toBe(true);
    expect(retry.textContent).not.toContain('A dog grows.');
    const reveal = Array.from(retry.querySelectorAll('button')).find(button => button.textContent?.includes('Show answer'))!;
    reveal.click(); await fixture.whenStable();
    expect(retry.textContent).toContain('Answer: Living. A dog grows.');
    expect(TestBed.inject(ProgressService).revealedAnswerCount()).toBe(1);
    chooseBucket(element, categoryForCard(element, true)); await fixture.whenStable();
    expect(retry.querySelector('.attempt-cue')?.textContent).toContain('Try #3');
    expect(reveal.getAttribute('aria-expanded')).toBe('true');
    chooseBucket(element, categoryForCard(element)); await fixture.whenStable();
    expect(element.textContent).toContain('Great sorting');
    expect(element.textContent).toContain('First-try score: 0 / 1');
    const finish = element.querySelector<HTMLButtonElement>('.feedback .primary')!;
    finish.click(); finish.click(); await fixture.whenStable();
    expect(element.textContent).toContain('Round complete');
    expect(TestBed.inject(ProgressService).stars()).toBe(0);
    expect(element.textContent).toContain('+0 stars (answer shown)');
  });
  it('moves from an incorrect Stone bucket through reveal and into the next-card state', async () => {
    const science = TestBed.inject(ScienceService);
    vi.spyOn(science, 'roundsForGrade').mockReturnValue([{
      id: 'living', type: 'drag-sort', title: 'Living or Non-Living?', prompt: 'Does it grow and need food or water?', grades: ['LKG'],
      categories: ['Living', 'Non-Living'], items: [
        { name: 'Stone', icon: '🪨', category: 'Non-Living', explanation: 'A stone does not grow or need food.' },
        { name: 'Ball', icon: '⚽', category: 'Non-Living', explanation: 'A ball does not grow or need water.' },
      ],
    }]);
    const fixture = TestBed.createComponent(ScienceLab); await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    chooseBucket(element, categoryForCard(element, true)); await fixture.whenStable();
    expect(element.querySelector('app-retry-feedback')?.textContent).toContain('Good try');
    expect(element.querySelector('.attempt-cue')?.textContent).toContain('Try #1');
    element.querySelector<HTMLButtonElement>('app-retry-feedback button')!.click(); await fixture.whenStable();
    expect(element.querySelector('.solution')?.textContent).toContain('Answer: Non-Living');
    chooseBucket(element, categoryForCard(element)); await fixture.whenStable();
    expect(element.querySelector('app-retry-feedback')?.textContent).toContain('Great sorting');
    expect(Array.from(element.querySelectorAll('app-retry-feedback button')).some(button => button.textContent?.includes('Next card'))).toBe(true);
  });
  it('clears the completed Stone feedback and reveal before grading Bird', async () => {
    const science = TestBed.inject(ScienceService);
    vi.spyOn(science, 'roundsForGrade').mockReturnValue([{
      id: 'living', type: 'drag-sort', title: 'Living or Non-Living?', prompt: 'Does it grow and need food or water?', grades: ['LKG'],
      categories: ['Living', 'Non-Living'], items: [
        { name: 'Stone', icon: '🪨', category: 'Non-Living', explanation: 'A stone does not grow or need food.' },
        { name: 'Bird', icon: '🐦', category: 'Living', explanation: 'A bird grows and needs food and water.' },
      ],
    }]);
    const fixture = TestBed.createComponent(ScienceLab); await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const feedback = () => element.querySelector('app-retry-feedback')!;

    expect(element.querySelector('.item-card h3')?.textContent).toContain('Stone');
    chooseBucket(element, categoryForCard(element, true)); await fixture.whenStable();
    expect(feedback().textContent).toContain('Good try');
    feedback().querySelector('button')!.click(); await fixture.whenStable();
    expect(feedback().textContent).toContain('A stone does not grow or need food.');
    chooseBucket(element, categoryForCard(element)); await fixture.whenStable();
    expect(feedback().textContent).toContain('Great sorting');

    Array.from(feedback().querySelectorAll<HTMLButtonElement>('button')).find(button => button.textContent?.includes('Next card'))!.click();
    await fixture.whenStable();
    expect(element.querySelector('.item-card h3')?.textContent).toContain('Bird');
    expect(feedback().textContent).not.toContain('Great sorting');
    expect(feedback().textContent).not.toContain('A stone does not grow or need food.');
    expect(feedback().querySelector('.solution')).toBeNull();

    chooseBucket(element, categoryForCard(element, true)); await fixture.whenStable();
    expect(feedback().textContent).toContain('Good try');
    expect(feedback().textContent).not.toContain('Great sorting');
  });
  it.each([[0, 15, '1st'], [1, 9, '2nd'], [2, 5, '3rd+']])('awards the round for %i wrong choices', async (wrong, reward, tier) => {
    const fixture = TestBed.createComponent(ScienceLab); await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    for (let i = 0; i < wrong; i++) { chooseBucket(element, categoryForCard(element, true)); await fixture.whenStable(); }
    chooseBucket(element, categoryForCard(element)); await fixture.whenStable();
    element.querySelector<HTMLButtonElement>('.feedback .primary')!.click(); await fixture.whenStable();
    expect(TestBed.inject(ProgressService).stars()).toBe(reward);
    expect(element.textContent).toContain(`+${reward} stars (${tier}`);
  });

  it('uses the highest card attempt tier for a whole round', async () => {
    const science = TestBed.inject(ScienceService);
    vi.spyOn(science, 'roundsForGrade').mockReturnValue([{ id: 'round', type: 'drag-sort', title: 'Test', prompt: 'Pick one', grades: ['LKG'], categories: ['Living', 'Non-Living'], items: [
      { name: 'Dog', icon: '🐕', category: 'Living', explanation: 'A dog grows.' },
      { name: 'Ball', icon: '⚽', category: 'Non-Living', explanation: 'A ball does not grow.' },
    ] }]);
    const fixture = TestBed.createComponent(ScienceLab); await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    chooseBucket(element, categoryForCard(element, true)); await fixture.whenStable();
    chooseBucket(element, categoryForCard(element)); await fixture.whenStable();
    element.querySelector<HTMLButtonElement>('.feedback .primary')!.click(); await fixture.whenStable();
    chooseBucket(element, categoryForCard(element)); await fixture.whenStable();
    element.querySelector<HTMLButtonElement>('.feedback .primary')!.click(); await fixture.whenStable();
    expect(TestBed.inject(ProgressService).stars()).toBe(9);
    expect(element.textContent).toContain('+9 stars (2nd try)');
  });

  it('clears active round attempts and reveals on grade changes and reset', async () => {
    const fixture = TestBed.createComponent(ScienceLab); await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement; const progress = TestBed.inject(ProgressService);
    chooseBucket(root, categoryForCard(root, true)); await fixture.whenStable();
    Array.from(root.querySelectorAll('button')).find(b => b.textContent?.includes('Show answer'))!.click(); await fixture.whenStable();
    progress.selectGrade('Class 1'); await fixture.whenStable();
    expect(root.querySelector('.solution')).toBeNull(); expect(root.querySelector('.attempt-cue')?.textContent?.trim()).toBe('');
    chooseBucket(root, categoryForCard(root, true)); await fixture.whenStable();
    expect(root.querySelector('.attempt-cue')?.textContent).toContain('Try #1');
    progress.resetProgress(); await fixture.whenStable();
    expect(root.querySelector('.attempt-cue')?.textContent?.trim()).toBe('');
  });

});
