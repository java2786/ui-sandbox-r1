import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ContentService } from '../../core/content.service';
import { isPatternTrainPack } from '../../core/content.models';
import { ProgressService } from '../../core/progress.service';
import patternData from '../../../../public/assets/content/phase2-pattern-train.json';
import { routes } from '../../app.routes';
import { PatternTrain } from './pattern-train';

describe('Pattern & Logic Train', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [PatternTrain], providers: [
      provideRouter([]),
      { provide: ContentService, useValue: { loading: signal(new Set()), errors: signal({}), load: () => Promise.resolve(patternData) } },
    ] });
  });
  afterEach(() => localStorage.clear());

  it('uses spoiler-free feedback and clears reveal and old feedback on the next carriage', async () => {
    const fixture = TestBed.createComponent(PatternTrain); await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const progress = TestBed.inject(ProgressService);
    const feedback = () => root.querySelector('app-retry-feedback')!;
    const answer = patternData.grades[0].challenges[0].answer;
    const pick = (value: string) => Array.from(root.querySelectorAll<HTMLButtonElement>('.carriage-choice')).find(button => button.textContent?.includes(value))!.click();
    const wrong = patternData.grades[0].challenges[0].choices.find(value => value !== answer)!;

    expect(root.textContent).toContain('CHALLENGE 1 OF 5');
    pick(wrong); fixture.detectChanges(); root.querySelector<HTMLButtonElement>('.check')!.click(); fixture.detectChanges(); await fixture.whenStable();
    expect(feedback().textContent).toContain('Good try');
    expect(feedback().textContent).not.toContain(answer);
    feedback().querySelector<HTMLButtonElement>('button')!.click(); fixture.detectChanges(); await fixture.whenStable();
    expect(feedback().textContent).toContain(`Answer: ${answer}`);

    pick(answer); root.querySelector<HTMLButtonElement>('.check')!.click(); fixture.detectChanges(); await fixture.whenStable();
    expect(feedback().textContent).toContain('Pattern complete!');
    expect(progress.stars()).toBe(0);
    expect(progress.moduleMetrics()['pattern-train']).toMatchObject({ attempts: 2, completed: 1, revealedCompletions: 1, starsEarned: 0 });
    expect(progress.activityLog()[0]).toMatchObject({ gameKey: 'pattern-train', grade: 'LKG', topic: 'lkg-color-ab', attempts: 2, answerRevealed: true, starsEarned: 0 });
    root.querySelector<HTMLButtonElement>('.feedback button.primary')!.click(); fixture.detectChanges(); await fixture.whenStable();
    expect(root.textContent).toContain('CHALLENGE 2 OF 5');
    expect(feedback().querySelector('.solution')).toBeNull();
    expect(feedback().querySelector('.attempt-cue')?.textContent?.trim()).toBe('');
    expect(feedback().textContent).not.toContain('Pattern complete!');
  });

  it('applies the selected grade and resets active attempts and reveal state', async () => {
    TestBed.overrideProvider(ActivatedRoute, { useValue: { queryParamMap: of(convertToParamMap({ grade: 'Class 3' })) } });
    const fixture = TestBed.createComponent(PatternTrain); await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const progress = TestBed.inject(ProgressService);
    const first = patternData.grades.find(round => round.grade === 'Class 3')!.challenges[0];
    const wrong = first.choices.find(value => value !== first.answer)!;
    Array.from(root.querySelectorAll<HTMLButtonElement>('.carriage-choice')).find(button => button.textContent?.includes(wrong))!.click();
    fixture.detectChanges(); root.querySelector<HTMLButtonElement>('.check')!.click(); fixture.detectChanges(); await fixture.whenStable();
    root.querySelector<HTMLButtonElement>('app-retry-feedback button')!.click(); fixture.detectChanges(); await fixture.whenStable();
    progress.selectGrade('Class 4'); await fixture.whenStable();

    expect(root.textContent).toContain('Class 4');
    expect(root.textContent).toContain('CHALLENGE 1 OF 5');
    expect(root.querySelector('.solution')).toBeNull();
    expect(root.querySelector('.attempt-cue')?.textContent?.trim()).toBe('');
  });

  it('rejects duplicate grades and IDs, missing hints/explanations, and invalid pattern rules', () => {
    expect(isPatternTrainPack(patternData)).toBe(true);
    const duplicateGrade = structuredClone(patternData); duplicateGrade.grades[1].grade = duplicateGrade.grades[0].grade;
    expect(isPatternTrainPack(duplicateGrade)).toBe(false);
    const duplicateId = structuredClone(patternData); duplicateId.grades[1].challenges[0].id = duplicateId.grades[0].challenges[0].id;
    expect(isPatternTrainPack(duplicateId)).toBe(false);
    const noHint = structuredClone(patternData); noHint.grades[0].challenges[0].hint = ' ';
    expect(isPatternTrainPack(noHint)).toBe(false);
    const noExplanation = structuredClone(patternData); noExplanation.grades[0].challenges[0].explanation = '';
    expect(isPatternTrainPack(noExplanation)).toBe(false);
    const invalidRule = structuredClone(patternData); invalidRule.grades[0].challenges[0].rule = { kind: 'repeat', period: 0 };
    expect(isPatternTrainPack(invalidRule)).toBe(false);
    const invalidAnswer = structuredClone(patternData); invalidAnswer.grades[0].challenges[0].answer = 'yellow';
    expect(isPatternTrainPack(invalidAnswer)).toBe(false);
  });

  it('is lazy-routed at /pattern-train', () => {
    expect(routes.find(route => route.path === 'pattern-train')?.loadComponent).toBeTruthy();
  });
});
