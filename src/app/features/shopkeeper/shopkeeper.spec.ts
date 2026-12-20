import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ContentService } from '../../core/content.service';
import { ProgressService } from '../../core/progress.service';
import { routes } from '../../app.routes';
import shopkeeperData from '../../../../public/assets/content/phase2-shopkeeper.json';
import { Shopkeeper } from './shopkeeper';

describe('Shopkeeper Cash', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [Shopkeeper], providers: [
      provideRouter([]),
      { provide: ContentService, useValue: { loading: signal(new Set()), errors: signal({}), load: () => Promise.resolve(shopkeeperData) } },
    ] });
  });
  afterEach(() => localStorage.clear());

  it('uses the shared reveal feedback and clears it immediately on the next challenge', async () => {
    const fixture = TestBed.createComponent(Shopkeeper); await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const progress = TestBed.inject(ProgressService);
    const feedback = () => root.querySelector('app-retry-feedback')!;
    const addOne = () => Array.from(root.querySelectorAll<HTMLButtonElement>('.money')).find(button => button.textContent?.includes('1coin'))!.click();

    expect(root.textContent).toContain('CHALLENGE 1 OF 5');
    expect(root.textContent).toContain('A biscuit costs ₹2');
    root.querySelector<HTMLButtonElement>('.check')!.click(); await fixture.whenStable();
    expect(feedback().textContent).toContain('Good try');
    expect(feedback().textContent).not.toContain('The correct total is ₹2');
    feedback().querySelector<HTMLButtonElement>('button')!.click(); await fixture.whenStable();
    expect(feedback().textContent).toContain('The correct total is ₹2');
    expect(progress.revealedAnswerCount()).toBe(1);

    addOne(); addOne();
    root.querySelector<HTMLButtonElement>('.check')!.click(); await fixture.whenStable();
    expect(feedback().textContent).toContain('Nice work!');
    expect(progress.stars()).toBe(0);
    expect(progress.activityLog()[0]).toMatchObject({ topic: 'lkg-biscuit', answerRevealed: true, starsEarned: 0 });
    root.querySelector<HTMLButtonElement>('.feedback button.primary')!.click(); await fixture.whenStable();
    expect(root.textContent).toContain('CHALLENGE 2 OF 5');
    expect(feedback().querySelector('.solution')).toBeNull();
    expect(feedback().querySelector('.attempt-cue')?.textContent?.trim()).toBe('');
    expect(feedback().textContent).not.toContain('Nice work!');
    expect(root.textContent).toContain('Mango');

    root.querySelector<HTMLButtonElement>('.check')!.click(); await fixture.whenStable();
    expect(feedback().textContent).toContain('Try #1');
  });

  it('awards attempt-tier stars and records grade, topic, attempts, and reveal state', async () => {
    const fixture = TestBed.createComponent(Shopkeeper); await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const progress = TestBed.inject(ProgressService);
    root.querySelector<HTMLButtonElement>('.check')!.click(); await fixture.whenStable();
    Array.from(root.querySelectorAll<HTMLButtonElement>('.money')).find(button => button.textContent?.includes('1coin'))!.click();
    Array.from(root.querySelectorAll<HTMLButtonElement>('.money')).find(button => button.textContent?.includes('1coin'))!.click();
    fixture.detectChanges();
    expect(root.querySelector('.check')).not.toBeNull();
    root.querySelector<HTMLButtonElement>('.check')!.click(); await fixture.whenStable();
    expect(progress.stars()).toBe(6);
    expect(progress.activityLog()[0]).toMatchObject({ gameKey: 'shopkeeper', grade: 'LKG', topic: 'lkg-biscuit', attempts: 2, answerRevealed: false, starsEarned: 6 });
  });

  it('clears tray, attempt cue, and reveal state when the selected grade changes', async () => {
    const fixture = TestBed.createComponent(Shopkeeper); await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const progress = TestBed.inject(ProgressService);
    root.querySelector<HTMLButtonElement>('.check')!.click(); await fixture.whenStable();
    root.querySelector<HTMLButtonElement>('app-retry-feedback button')!.click(); await fixture.whenStable();
    Array.from(root.querySelectorAll<HTMLButtonElement>('.money')).find(button => button.textContent?.includes('1coin'))!.click();
    progress.selectGrade('Class 2'); await fixture.whenStable();

    expect(root.textContent).toContain('Class 2');
    expect(root.textContent).toContain('Give back the right change');
    expect(root.textContent).toContain('Selected payment: ₹0');
    expect(root.querySelector('.solution')).toBeNull();
    expect(root.querySelector('.attempt-cue')?.textContent?.trim()).toBe('');
  });

  it('is lazy-routed at /shopkeeper and applies an optional grade query', async () => {
    expect(routes.find(route => route.path === 'shopkeeper')?.loadComponent).toBeTruthy();
    TestBed.overrideProvider(ActivatedRoute, { useValue: { queryParamMap: of(convertToParamMap({ grade: 'Class 3' })) } });
    const fixture = TestBed.createComponent(Shopkeeper); await fixture.whenStable();
    expect(TestBed.inject(ProgressService).selectedGrade()).toBe('Class 3');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Change from a ₹100 note');
  });
});
