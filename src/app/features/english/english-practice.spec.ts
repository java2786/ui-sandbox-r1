import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import curriculum from '../../../../public/assets/content/english-curriculum.json';
import { EnglishActivity, EnglishCurriculum } from '../../core/content.models';
import { ContentService } from '../../core/content.service';
import { ProgressService } from '../../core/progress.service';
import { EnglishPractice } from './english-practice';

describe('EnglishPractice', () => {
  const lkg = (curriculum as EnglishCurriculum).grades.find(band => band.grade === 'LKG')!;
  const activity = (id: string) => lkg.activities.find(candidate => candidate.id === id)!;
  const buttonFor = (root: HTMLElement, label: string) => {
    const button = Array.from(root.querySelectorAll<HTMLButtonElement>('button')).find(candidate => candidate.textContent?.trim() === label || candidate.getAttribute('aria-label') === label);
    if (!button) throw new Error(`Could not find English activity button ${label}`);
    return button;
  };
  const tileButtonsForAnswer = (root: HTMLElement, current: Extract<EnglishActivity, { type: 'tile-build' }>) => {
    const used = new Set<number>();
    return current.answer.map(tile => {
      const index = current.tiles.findIndex((candidate, candidateIndex) => candidate === tile && !used.has(candidateIndex));
      if (index < 0) throw new Error(`Missing tile ${tile}`);
      used.add(index);
      return buttonFor(root, `Add tile ${current.tiles[index]}, option ${index + 1}`);
    });
  };
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [EnglishPractice], providers: [provideRouter([]), { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ grade: 'lkg' })) } }, { provide: ContentService, useValue: { loading: signal(new Set()), errors: signal({}), load: () => Promise.resolve(curriculum) } }] });
  });
  afterEach(() => localStorage.clear());
  it('retries without revealing the answer, respects reveal penalties and plays all activity types', async () => {
    const fixture = TestBed.createComponent(EnglishPractice); await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const mcq = activity('choose'); const sort = activity('sort'); const tiles = activity('build');
    if (mcq.type !== 'mcq' || sort.type !== 'sort' || tiles.type !== 'tile-build') throw new Error('Invalid LKG sample activity types');
    const wrongOption = mcq.options.find(option => option !== mcq.answer)!;
    buttonFor(root, wrongOption).click(); buttonFor(root, 'Check answer').click(); await fixture.whenStable();
    const retry = root.querySelector('app-retry-feedback')!;
    expect(retry.textContent).toContain('Try #1'); expect(retry.textContent).not.toContain(`Answer: ${mcq.answer}`);
    buttonFor(root, 'Check answer').click(); await fixture.whenStable(); expect(retry.textContent).toContain('Try #2');
    buttonFor(root, 'Show answer').click(); await fixture.whenStable(); expect(retry.textContent).toContain(`Answer: ${mcq.answer}`);
    expect(TestBed.inject(ProgressService).revealedAnswerCount()).toBe(1);
    buttonFor(root, 'Hide answer').click(); buttonFor(root, mcq.answer).click(); buttonFor(root, 'Check answer').click(); await fixture.whenStable();
    expect(root.textContent).toContain('+0 stars (answer shown)');
    buttonFor(root, 'Next activity →').click(); await fixture.whenStable();
    const wrongCategory = sort.categories.find(category => category !== sort.answer)!;
    buttonFor(root, `🪣 ${wrongCategory}`).click(); buttonFor(root, 'Check answer').click(); await fixture.whenStable();
    expect(root.querySelector('app-retry-feedback')?.textContent).toContain('Good try');
    buttonFor(root, 'Show answer').click(); await fixture.whenStable();
    expect(root.querySelector('app-retry-feedback')?.textContent).toContain(`Answer: ${sort.answer}`);
    buttonFor(root, `🪣 ${sort.answer}`).click(); buttonFor(root, 'Check answer').click(); await fixture.whenStable();
    expect(root.textContent).toContain('+0 stars (answer shown)'); buttonFor(root, 'Next activity →').click(); await fixture.whenStable();
    for (const tileButton of tileButtonsForAnswer(root, tiles)) tileButton.click();
    buttonFor(root, 'Check answer').click(); await fixture.whenStable();
    expect(root.textContent).toContain('+10 stars'); buttonFor(root, 'Finish practice').click(); await fixture.whenStable();
    expect(root.textContent).toContain('finished the sample activities'); expect(TestBed.inject(ProgressService).stars()).toBe(10);
  });
  it('clears current retry and reveal when progress is reset', async () => {
    const fixture = TestBed.createComponent(EnglishPractice); await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const mcq = activity('choose');
    if (mcq.type !== 'mcq') throw new Error('LKG choose activity should be multiple choice');
    const wrongOption = mcq.options.find(option => option !== mcq.answer)!;
    buttonFor(root, wrongOption).click(); buttonFor(root, 'Check answer').click(); await fixture.whenStable();
    buttonFor(root, 'Show answer').click(); await fixture.whenStable();
    TestBed.inject(ProgressService).resetProgress(); await fixture.whenStable();
    expect(root.querySelector('.solution')).toBeNull();
    buttonFor(root, wrongOption).click(); buttonFor(root, 'Check answer').click(); await fixture.whenStable();
    expect(root.querySelector('.attempt-cue')?.textContent).toContain('Try #1');
  });

  it('clears the old attempt and switches practice when the selected grade changes', async () => {
    const fixture = TestBed.createComponent(EnglishPractice); await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const mcq = activity('choose');
    if (mcq.type !== 'mcq') throw new Error('LKG choose activity should be multiple choice');
    const wrongOption = mcq.options.find(option => option !== mcq.answer)!;
    buttonFor(root, wrongOption).click(); buttonFor(root, 'Check answer').click(); await fixture.whenStable();
    buttonFor(root, 'Show answer').click(); await fixture.whenStable();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    TestBed.inject(ProgressService).selectGrade('UKG'); await fixture.whenStable();
    expect(navigate).toHaveBeenCalledWith(['/english', 'ukg']);
    expect(root.textContent).toContain('Which word rhymes with sun?');
    expect(root.querySelector('.solution')).toBeNull();
    const ukg = (curriculum as EnglishCurriculum).grades.find(band => band.grade === 'UKG')!;
    const rhyming = ukg.activities.find(candidate => candidate.id === 'choose');
    if (!rhyming || rhyming.type !== 'mcq') throw new Error('UKG choose activity should be multiple choice');
    const incorrectRhyme = rhyming.options.find(option => option !== rhyming.answer)!;
    buttonFor(root, incorrectRhyme).click(); buttonFor(root, 'Check answer').click(); await fixture.whenStable();
    expect(root.querySelector('.attempt-cue')?.textContent).toContain('Try #1');
  });

});
