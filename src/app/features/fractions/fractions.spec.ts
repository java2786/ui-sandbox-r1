import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import pack from '../../../../public/assets/content/phase3-fractions.json';
import { FractionsPack, isFractionsPack } from '../../core/content.models';
import { ContentService } from '../../core/content.service';
import { ProgressService } from '../../core/progress.service';
import { routes } from '../../app.routes';
import { Fractions } from './fractions';
import { FractionsService } from './fractions.service';

describe('FractionsService', () => {
  const service = new FractionsService();
  it('simplifies, compares, and adds fractions with matching denominators', () => {
    expect(service.simplify({ numerator: 2, denominator: 4 })).toEqual({ numerator: 1, denominator: 2 });
    expect(service.equal({ numerator: 2, denominator: 4 }, { numerator: 1, denominator: 2 })).toBe(true);
    expect(service.compare({ numerator: 1, denominator: 3 }, { numerator: 1, denominator: 2 })).toBe(-1);
    expect(service.addSameDenominator({ numerator: 1, denominator: 5 }, { numerator: 2, denominator: 5 })).toEqual({ numerator: 3, denominator: 5 });
    expect(service.addSameDenominator({ numerator: 1, denominator: 4 }, { numerator: 1, denominator: 3 })).toBeNull();
  });

  it('validates themed packs and rejects duplicate ids/grades, missing copy, invalid bounds, and false fraction answers', () => {
    expect(isFractionsPack(pack)).toBe(true);
    const futureTheme = structuredClone(pack); futureTheme.grades[0].challenges[0].visualTheme = 'student-groups';
    expect(isFractionsPack(futureTheme)).toBe(true);
    const duplicateGrade = structuredClone(pack); duplicateGrade.grades[1].grade = duplicateGrade.grades[0].grade;
    expect(isFractionsPack(duplicateGrade)).toBe(false);
    const duplicateId = structuredClone(pack); duplicateId.grades[0].challenges[1].id = duplicateId.grades[0].challenges[0].id;
    expect(isFractionsPack(duplicateId)).toBe(false);
    const blankHint = structuredClone(pack); blankHint.grades[0].challenges[0].hint = ' ';
    expect(isFractionsPack(blankHint)).toBe(false);
    const missingHint = structuredClone(pack); delete (missingHint.grades[0].challenges[0] as unknown as Record<string, unknown>)['hint'];
    expect(isFractionsPack(missingHint)).toBe(false);
    const blankWhy = structuredClone(pack); blankWhy.grades[0].challenges[0].explanation = '';
    expect(isFractionsPack(blankWhy)).toBe(false);
    const missingWhy = structuredClone(pack); delete (missingWhy.grades[0].challenges[0] as unknown as Record<string, unknown>)['explanation'];
    expect(isFractionsPack(missingWhy)).toBe(false);
    const zeroDenominator = structuredClone(pack); zeroDenominator.grades[0].challenges[0].visuals[0].denominator = 0;
    expect(isFractionsPack(zeroDenominator)).toBe(false);
    const negativeDenominator = structuredClone(pack); negativeDenominator.grades[0].challenges[0].visuals[0].denominator = -2;
    expect(isFractionsPack(negativeDenominator)).toBe(false);
    const negativeNumerator = structuredClone(pack); negativeNumerator.grades[0].challenges[0].visuals[0].numerator = -1;
    expect(isFractionsPack(negativeNumerator)).toBe(false);
    const tooManyParts = structuredClone(pack); tooManyParts.grades[0].challenges[0].visuals[0].numerator = 3;
    expect(isFractionsPack(tooManyParts)).toBe(false);
    const impossibleShade = structuredClone(pack); impossibleShade.grades[0].challenges[0].answer = 3;
    expect(isFractionsPack(impossibleShade)).toBe(false);
    const overflowingAddition = structuredClone(pack); overflowingAddition.grades[5].challenges[0].answer = 5;
    expect(isFractionsPack(overflowingAddition)).toBe(false);
    const invalidEquivalent = structuredClone(pack); invalidEquivalent.grades[6].challenges[0].answer = 3;
    expect(isFractionsPack(invalidEquivalent)).toBe(false);
    const invalidComparison = structuredClone(pack); invalidComparison.grades[4].challenges[0].answer = 'right';
    expect(isFractionsPack(invalidComparison)).toBe(false);
  });

  it('checks exact part counts and advances or completes a round', () => {
    const challenge = (pack as FractionsPack).grades[0].challenges[0];
    expect(service.isCorrect(challenge, [0, 1], null)).toBe(true);
    expect(service.nextIndex(0, 5)).toBe(1);
    expect(service.nextIndex(4, 5)).toBeNull();
  });
});

describe('Fractions game', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [Fractions], providers: [provideRouter([]),
      { provide: ActivatedRoute, useValue: { queryParamMap: of(convertToParamMap({ grade: 'LKG' })) } },
      { provide: ContentService, useValue: { loading: signal(new Set()), errors: signal({}), load: () => Promise.resolve(pack) } },
    ] });
  });
  afterEach(() => localStorage.clear());

  it('keeps wrong answers spoiler-free, awards zero after reveal, and resets on the next challenge', async () => {
    const fixture = TestBed.createComponent(Fractions); await fixture.whenStable(); fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement; const progress = TestBed.inject(ProgressService);
    const feedback = () => root.querySelector('app-retry-feedback')!;
    const slices = () => Array.from(root.querySelectorAll<SVGPathElement>('.tap-slice'));
    slices()[0].dispatchEvent(new MouseEvent('click', { bubbles: true })); fixture.detectChanges(); root.querySelector<HTMLButtonElement>('.check')!.click(); fixture.detectChanges();
    expect(feedback().textContent).toContain('Good try');
    expect(feedback().querySelector('.solution')).toBeNull();
    expect(feedback().textContent).not.toContain('Answer: 2/2');
    feedback().querySelector<HTMLButtonElement>('button')!.click(); fixture.detectChanges();
    expect(feedback().textContent).toContain('Answer: 2/2');
    slices()[1].dispatchEvent(new MouseEvent('click', { bubbles: true })); fixture.detectChanges(); root.querySelector<HTMLButtonElement>('.check')!.click(); fixture.detectChanges(); await fixture.whenStable();
    expect(feedback().textContent).toContain('+0 stars (answer shown)');
    expect(progress.activityLog()[0]).toMatchObject({ gameKey: 'fractions', topic: pack.grades[0].challenges[0].id, attempts: 2, answerRevealed: true, starsEarned: 0 });
    root.querySelector<HTMLButtonElement>('.feedback button.primary')!.click(); fixture.detectChanges(); await fixture.whenStable();
    expect(root.textContent).toContain('CHALLENGE 2 OF 5');
    expect(feedback().querySelector('.solution')).toBeNull();
    expect(feedback().querySelector('.attempt-cue')?.textContent?.trim()).toBe('');
  });

  it('clears selections, attempts, and reveal state on a grade change and progress reset', async () => {
    const fixture = TestBed.createComponent(Fractions); await fixture.whenStable(); fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement; const progress = TestBed.inject(ProgressService);
    root.querySelector<SVGPathElement>('.tap-slice')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    root.querySelector<HTMLButtonElement>('.check')!.click(); fixture.detectChanges();
    root.querySelector<HTMLButtonElement>('app-retry-feedback button')!.click(); fixture.detectChanges();
    expect(root.querySelector('.solution')).not.toBeNull();
    progress.selectGrade('UKG'); fixture.detectChanges(); await fixture.whenStable();
    expect(root.textContent).toContain('UKG');
    expect(root.textContent).toContain('CHALLENGE 1 OF 5');
    expect(root.querySelector('.solution')).toBeNull();
    expect(root.querySelector('.attempt-cue')?.textContent?.trim()).toBe('');
    expect(root.querySelector('.selection')?.textContent).toContain('0 parts selected');
    progress.resetProgress(); fixture.detectChanges(); await fixture.whenStable();
    expect(root.textContent).toContain('LKG');
    expect(root.querySelector('.solution')).toBeNull();
    expect(root.querySelector('.attempt-cue')?.textContent?.trim()).toBe('');
  });

  it('is available through a lazy-loaded route', () => {
    expect(routes.find(route => route.path === 'fractions')?.loadComponent).toBeTruthy();
  });
});
