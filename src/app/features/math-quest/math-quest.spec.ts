import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { ContentService } from '../../core/content.service';
import { ProgressService } from '../../core/progress.service';
import { Grade } from '../../core/progress.service';
import { NumericTemplateQuestion } from '../../core/content.models';
import { MathProblemService } from './math-problem.service';
import mathData from '../../../../public/assets/content/phase1-math-templates.json';
import { MathQuest } from './math-quest';

describe('MathQuest', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [MathQuest], providers: [provideRouter([]), { provide: ContentService, useValue: { loading: signal(new Set()), errors: signal({}), load: () => Promise.resolve({ questions: [] }) } }, { provide: MathProblemService, useValue: { generateSequential: () => ({ template: 'count', operands: [2, 0, 0], question: 'How many?', answer: 2, hint: 'Count them.', visualHint: '🍎 🍎', safeHint: 'Count them.', safeVisualHint: '🍎 🍎', nudgeSteps: ['Count the apples.'], steps: ['Count the apples.', 'There are 2.'] }) } }] });
  });
  afterEach(() => localStorage.clear());
  it('shows a hint and explanation on a wrong answer, and awards only once on a correct answer', async () => {
    const fixture = TestBed.createComponent(MathQuest);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const input = element.querySelector('input')!;
    const form = element.querySelector('form')!;
    input.value = '1'; input.dispatchEvent(new Event('input')); form.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(element.textContent).toContain('Good try');
    expect(element.textContent).toContain('🍎 🍎');
    expect(element.textContent).toContain('Count the apples.');
    expect(element.querySelector('.solution')).toBeNull();
    expect(element.querySelector('.attempt-cue')?.textContent).toContain('Try #1');
    form.dispatchEvent(new Event('submit')); await fixture.whenStable();
    expect(element.querySelector('.attempt-cue')?.textContent).toContain('Try #2');
    expect(element.querySelector('.retry')?.classList.contains('pulse-even')).toBe(true);
    expect(element.textContent).not.toContain('There are 2.');
    const showAnswer = Array.from(element.querySelectorAll('button')).find(button => button.textContent?.includes('Show answer'))!;
    expect(showAnswer.getAttribute('aria-expanded')).toBe('false');
    showAnswer.click(); await fixture.whenStable();
    expect(TestBed.inject(ProgressService).revealedAnswerCount()).toBe(1);
    expect(element.querySelector('.solution')?.textContent).toContain('There are 2.');
    expect(showAnswer.getAttribute('aria-expanded')).toBe('true');
    showAnswer.click(); await fixture.whenStable();
    expect(showAnswer.getAttribute('aria-expanded')).toBe('false');
    form.dispatchEvent(new Event('submit')); await fixture.whenStable();
    expect(element.querySelector('.attempt-cue')?.textContent).toContain('Try #3');
    expect(showAnswer.getAttribute('aria-expanded')).toBe('false');
    const progress = TestBed.inject(ProgressService);
    expect(progress.stars()).toBe(0);
    input.value = '2'; input.dispatchEvent(new Event('input')); form.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(element.textContent).toContain('Wonderful work');
    expect(element.textContent).toContain('+0 stars (answer shown)');
    expect(progress.stars()).toBe(0); expect(progress.streak()).toBe(1);
    form.dispatchEvent(new Event('submit'));
    expect(progress.stars()).toBe(0); expect(progress.streak()).toBe(1);
    Array.from(element.querySelectorAll('button')).find(button => button.textContent?.includes('Next question'))!.click();
    await fixture.whenStable();
    const nextInput = element.querySelector('input')!;
    nextInput.value = '1'; nextInput.dispatchEvent(new Event('input')); element.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(element.querySelector('.solution')).toBeNull();
    expect(Array.from(element.querySelectorAll('button')).find(button => button.textContent?.includes('Show answer'))?.getAttribute('aria-expanded')).toBe('false');
  });
  it.each([[0, 10, '1st'], [1, 6, '2nd'], [2, 3, '3rd+']])('awards based on %i wrong checks', async (wrong, reward, tier) => {
    const fixture = TestBed.createComponent(MathQuest); await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const input = element.querySelector('input')!; const form = element.querySelector('form')!;
    for (let i = 0; i < wrong; i++) { input.value = '1'; input.dispatchEvent(new Event('input')); form.dispatchEvent(new Event('submit')); await fixture.whenStable(); }
    input.value = '2'; input.dispatchEvent(new Event('input')); form.dispatchEvent(new Event('submit')); await fixture.whenStable();
    expect(TestBed.inject(ProgressService).stars()).toBe(reward);
    expect(element.textContent).toContain(`+${reward} stars (${tier}`);
  });

  it('clears an active retry and reveal on grade change and progress reset', async () => {
    const fixture = TestBed.createComponent(MathQuest); await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement; const progress = TestBed.inject(ProgressService);
    const wrong = async () => { const input = element.querySelector('input')!; input.value = '1'; input.dispatchEvent(new Event('input')); element.querySelector('form')!.dispatchEvent(new Event('submit')); await fixture.whenStable(); };
    await wrong(); Array.from(element.querySelectorAll('button')).find(b => b.textContent?.includes('Show answer'))!.click(); await fixture.whenStable();
    progress.selectGrade('Class 1'); await fixture.whenStable();
    expect(element.querySelector('.solution')).toBeNull(); expect(element.querySelector('.attempt-cue')?.textContent?.trim()).toBe('');
    await wrong(); expect(element.querySelector('.attempt-cue')?.textContent).toContain('Try #1');
    progress.resetProgress(); await fixture.whenStable();
    expect(element.querySelector('.solution')).toBeNull(); expect(element.querySelector('.attempt-cue')?.textContent?.trim()).toBe('');
  });

  it('advances through mixed class topics and restarts the sequence for a selected topic', async () => {
    const sequential = vi.fn((grade: Grade, _questions: readonly NumericTemplateQuestion[], index: number, _difficulty?: number, topic?: string) => ({ template: topic ?? (index === 0 ? 'count' : 'add'), operands: [1, 1, 0] as [number, number, number], question: `${grade} problem ${index}`, answer: 2, hint: 'Think.', visualHint: '🍎', safeHint: 'Think.', safeVisualHint: '🍎', nudgeSteps: ['Think'], steps: ['1 + 1 = 2'] }));
    TestBed.overrideProvider(ContentService, { useValue: { loading: signal(new Set()), errors: signal({}), load: () => Promise.resolve(mathData) } });
    TestBed.overrideProvider(MathProblemService, { useValue: { generateSequential: sequential } });
    const fixture = TestBed.createComponent(MathQuest); await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    expect(sequential.mock.calls[0][2]).toBe(0);
    expect(sequential.mock.calls[0][4]).toBeUndefined();
    const answer = element.querySelector('input')!; const form = element.querySelector('form')!;
    answer.value = '2'; answer.dispatchEvent(new Event('input')); form.dispatchEvent(new Event('submit')); await fixture.whenStable();
    Array.from(element.querySelectorAll('button')).find(button => button.textContent?.includes('Next question'))!.click(); await fixture.whenStable();
    expect(sequential.mock.calls.at(-1)?.[2]).toBe(1);
    const addTopic = Array.from(element.querySelectorAll<HTMLButtonElement>('.topic-filter button')).find(button => button.textContent?.trim() === 'Add');
    expect(addTopic).toBeDefined(); addTopic!.click(); await fixture.whenStable();
    expect(sequential.mock.calls.at(-1)?.[2]).toBe(0);
    expect(sequential.mock.calls.at(-1)?.[4]).toBe('add');
    expect(element.querySelector('.topic-filter button[aria-pressed="true"]')?.textContent?.trim()).toBe('Add');
  });

});
