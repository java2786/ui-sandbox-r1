import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import wordBuilder from '../../../../public/assets/content/phase3-word-builder.json';
import { ContentService } from '../../core/content.service';
import { ProgressService } from '../../core/progress.service';
import { routes } from '../../app.routes';
import { WordBuilder } from './word-builder';

describe('Word Builder', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [WordBuilder], providers: [
      provideRouter([]),
      { provide: ContentService, useValue: { loading: signal(new Set()), errors: signal({}), load: () => Promise.resolve(wordBuilder) } },
    ] });
  });
  afterEach(() => localStorage.clear());

  it('keeps the answer hidden until reveal, awards zero after reveal, and clears feedback on the next challenge', async () => {
    TestBed.overrideProvider(ActivatedRoute, { useValue: { queryParamMap: of(convertToParamMap({ grade: 'UKG' })) } });
    const fixture = TestBed.createComponent(WordBuilder); await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const progress = TestBed.inject(ProgressService);
    const round = wordBuilder.grades.find(item => item.grade === 'UKG')!;
    const challenge = round.challenges[0];
    const feedback = () => root.querySelector('app-retry-feedback')!;
    const chooseAnswerTiles = () => {
      challenge.answer.forEach(tile => {
        const button = Array.from(root.querySelectorAll<HTMLButtonElement>('.tile')).find(candidate => candidate.getAttribute('aria-label')?.startsWith(`Add tile ${tile}, option `) && !candidate.disabled);
        if (!button) throw new Error(`No unused tile for ${tile}`);
        button.click();
      });
    };
    const chooseWrongTile = () => Array.from(root.querySelectorAll<HTMLButtonElement>('.tile')).find(button => !challenge.answer.includes(button.textContent?.trim() ?? '') && !button.disabled)!.click();

    expect(root.textContent).toContain('UKG');
    chooseWrongTile(); root.querySelector<HTMLButtonElement>('.check')!.click(); fixture.detectChanges(); await fixture.whenStable();
    expect(feedback().textContent).toContain('Good try');
    expect(feedback().querySelector('.solution')).toBeNull();
    expect(feedback().textContent).not.toContain(`Answer: ${challenge.answer.join('')}`);
    feedback().querySelector<HTMLButtonElement>('button')!.click(); fixture.detectChanges(); await fixture.whenStable();
    expect(feedback().textContent).toContain(`Answer: ${challenge.answer.join('')}`);

    Array.from(root.querySelectorAll<HTMLButtonElement>('.answer-actions button')).find(button => button.textContent?.includes('Clear answer'))!.click();
    fixture.detectChanges();
    chooseAnswerTiles(); fixture.detectChanges();
    root.querySelector<HTMLButtonElement>('.check')!.click(); fixture.detectChanges(); await fixture.whenStable();
    expect(feedback().textContent).toContain('+0 stars (answer shown)');
    expect(progress.stars()).toBe(0);
    expect(progress.activityLog()[0]).toMatchObject({ gameKey: 'word-builder', grade: 'UKG', topic: challenge.id, attempts: 2, answerRevealed: true, starsEarned: 0 });
    root.querySelector<HTMLButtonElement>('.feedback button.primary')!.click(); fixture.detectChanges(); await fixture.whenStable();
    expect(root.textContent).toContain('CHALLENGE 2 OF 5');
    expect(feedback().querySelector('.solution')).toBeNull();
    expect(feedback().querySelector('.attempt-cue')?.textContent?.trim()).toBe('');
  });

  it('clears current tiles, attempts, and reveal state when grade or progress resets', async () => {
    const fixture = TestBed.createComponent(WordBuilder); await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const progress = TestBed.inject(ProgressService);
    const chooseWrong = () => Array.from(root.querySelectorAll<HTMLButtonElement>('.tile')).find(button => button.textContent?.trim() !== 'A' && !button.disabled)!.click();
    chooseWrong(); root.querySelector<HTMLButtonElement>('.check')!.click(); fixture.detectChanges(); await fixture.whenStable();
    root.querySelector<HTMLButtonElement>('app-retry-feedback button')!.click(); fixture.detectChanges(); await fixture.whenStable();
    expect(root.querySelector('.solution')).not.toBeNull();

    progress.selectGrade('UKG'); fixture.detectChanges(); await fixture.whenStable();
    expect(root.textContent).toContain('UKG');
    expect(root.textContent).toContain('CVC Word Workshop');
    expect(root.querySelector('.solution')).toBeNull();
    expect(root.querySelector('.attempt-cue')?.textContent?.trim()).toBe('');
    expect(root.querySelector('.answer')?.textContent).toContain('Tap tiles below');

    progress.resetProgress(); fixture.detectChanges(); await fixture.whenStable();
    expect(root.textContent).toContain('LKG');
    expect(root.querySelector('.solution')).toBeNull();
    expect(root.querySelector('.attempt-cue')?.textContent?.trim()).toBe('');
  });

  it('is lazy-routed at /word-builder', () => {
    expect(routes.find(route => route.path === 'word-builder')?.loadComponent).toBeTruthy();
  });
});
