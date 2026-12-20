import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ContentService } from '../../core/content.service';
import { ProgressService } from '../../core/progress.service';
import { routes } from '../../app.routes';
import clockData from '../../../../public/assets/content/phase2-clock-master.json';
import { ClockMaster } from './clock-master';

describe('Clock & Time Master', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [ClockMaster], providers: [
      provideRouter([]),
      { provide: ContentService, useValue: { loading: signal(new Set()), errors: signal({}), load: () => Promise.resolve(clockData) } },
    ] });
  });
  afterEach(() => localStorage.clear());

  it('uses spoiler-free retry and clears reveal state immediately on the next scene', async () => {
    const fixture = TestBed.createComponent(ClockMaster); await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const progress = TestBed.inject(ProgressService);
    const feedback = () => root.querySelector('app-retry-feedback')!;
    const choose = (label: string) => Array.from(root.querySelectorAll<HTMLButtonElement>('.parts button')).find(button => button.textContent?.trim().endsWith(label))!.click();

    expect(root.textContent).toContain('CHALLENGE 1 OF 5');
    choose('Night');
    root.querySelector<HTMLButtonElement>('.check')!.click(); await fixture.whenStable();
    expect(feedback().textContent).toContain('Good try');
    expect(feedback().textContent).not.toContain('Morning');
    feedback().querySelector<HTMLButtonElement>('button')!.click(); await fixture.whenStable();
    expect(feedback().textContent).toContain('Answer: Morning');
    choose('Morning');
    root.querySelector<HTMLButtonElement>('.check')!.click(); await fixture.whenStable();
    expect(feedback().textContent).toContain('That’s right!');
    expect(progress.stars()).toBe(0);

    root.querySelector<HTMLButtonElement>('.feedback button.primary')!.click(); await fixture.whenStable();
    expect(root.textContent).toContain('CHALLENGE 2 OF 5');
    expect(feedback().querySelector('.solution')).toBeNull();
    expect(feedback().querySelector('.attempt-cue')?.textContent?.trim()).toBe('');
    expect(feedback().textContent).not.toContain('That’s right!');
  });

  it('sets a half-past time through hand controls and records attempt-tier progress', async () => {
    TestBed.overrideProvider(ActivatedRoute, { useValue: { queryParamMap: of(convertToParamMap({ grade: 'Class 1' })) } });
    const fixture = TestBed.createComponent(ClockMaster); await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const progress = TestBed.inject(ProgressService);

    expect(root.textContent).toContain('O’clock and half-past');
    for (let hour = 0; hour < 8; hour++) root.querySelector<HTMLButtonElement>('[aria-label="Move hour hand forward one hour"]')!.click();
    root.querySelector<HTMLButtonElement>('[aria-label="Move minute hand forward 30 minutes"]')!.click();
    root.querySelector<HTMLButtonElement>('.check')!.click(); await fixture.whenStable();

    expect(root.textContent).toContain('That’s right!');
    expect(progress.stars()).toBe(10);
    expect(progress.activityLog()[0]).toMatchObject({ gameKey: 'clock-master', grade: 'Class 1', topic: 'class1-half-past-eight', attempts: 1, answerRevealed: false, starsEarned: 10 });
  });

  it('clears feedback, reveal, and clock position on grade change', async () => {
    const fixture = TestBed.createComponent(ClockMaster); await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const progress = TestBed.inject(ProgressService);
    Array.from(root.querySelectorAll<HTMLButtonElement>('.parts button')).find(button => button.textContent?.trim().endsWith('Night'))!.click();
    root.querySelector<HTMLButtonElement>('.check')!.click(); await fixture.whenStable();
    root.querySelector<HTMLButtonElement>('app-retry-feedback button')!.click(); await fixture.whenStable();

    progress.selectGrade('UKG'); await fixture.whenStable();
    expect(root.textContent).toContain('Set the hour hand');
    expect(root.querySelector('.solution')).toBeNull();
    expect(root.querySelector('.attempt-cue')?.textContent?.trim()).toBe('');
    expect(root.querySelector('.clock-readout')?.textContent).toContain('12:00');
  });

  it('is lazy-routed at /clock-master', () => {
    expect(routes.find(route => route.path === 'clock-master')?.loadComponent).toBeTruthy();
  });
});
