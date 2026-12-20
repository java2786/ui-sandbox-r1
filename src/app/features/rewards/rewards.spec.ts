import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { routes } from '../../app.routes';
import { ProgressService } from '../../core/progress.service';
import { Rewards } from './rewards';

describe('Rewards page', () => {
  beforeEach(() => { localStorage.clear(); TestBed.configureTestingModule({ imports: [Rewards], providers: [provideRouter([])] }); });
  afterEach(() => localStorage.clear());

  it('is lazy-routed and renders accessible empty mastery and badge states', async () => {
    expect(routes.find(route => route.path === 'rewards')?.loadComponent).toBeTruthy();
    const fixture = TestBed.createComponent(Rewards); await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.textContent).toContain('No activity yet');
    expect(root.textContent).toContain('Badge Shelf');
    expect(root.textContent).toContain('Biscuit Counter');
    expect(root.textContent).toContain('Locked');
    expect(root.querySelector('[role="progressbar"]')?.getAttribute('aria-valuemin')).toBe('0');
    expect(root.querySelector('[role="progressbar"]')?.getAttribute('aria-valuemax')).toBe('100');
    expect(root.textContent).toContain('Parent progress summary');
    expect(root.textContent).toContain('Back to adventures');
  });

  it('reflects persisted completions, stars, topic summary, and earned badges', async () => {
    const progress = TestBed.inject(ProgressService);
    for (let index = 0; index < 5; index += 1) {
      progress.recordAttempt('sudoku');
      progress.awardForAttempts(10, 1, { gameKey: 'sudoku', grade: 'Class 3', topic: '4x4 rows' });
    }
    progress.awardStars(50);
    const fixture = TestBed.createComponent(Rewards); await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.textContent).toContain('Questions attempted');
    expect(root.textContent).toContain('First-try accuracy');
    expect(root.textContent).toContain('4x4 rows');
    expect(root.textContent).toContain('100 out of 100');
    expect(root.textContent).toContain('Sudoku Ninja');
    expect(root.textContent).toContain('50-Star Explorer');
    expect(root.querySelector('.badge-card[aria-label="Sudoku Ninja, earned"]')).not.toBeNull();
    expect(root.querySelector('.badge-card[aria-label="Fraction Explorer, locked"]')).not.toBeNull();
    expect(root.querySelector('.next-link')?.getAttribute('href')).toContain('/sudoku?grade=LKG&topic=4x4%20rows');
  });
});
