import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { ProgressService } from '../core/progress.service';
import { AppHeader } from './app-header';

describe('AppHeader', () => {
  beforeEach(() => { localStorage.clear(); TestBed.configureTestingModule({ imports: [AppHeader], providers: [provideRouter([])] }); });
  afterEach(() => { localStorage.clear(); vi.restoreAllMocks(); });
  it('links to Parents without separate Home or English navigation links', async () => {
    const fixture = TestBed.createComponent(AppHeader); await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const nav = element.querySelector('nav')!;
    expect(element.querySelector<HTMLAnchorElement>('.brand')?.getAttribute('href')).toBe('/');
    expect(nav.textContent).toContain('Parents');
    expect(nav.querySelector('a')?.getAttribute('href')).toBe('/parents');
    expect(nav.textContent).not.toContain('Home'); expect(nav.textContent).not.toContain('English');
  });
  it('shows live milestones and respects reset confirmation', async () => {
    const fixture = TestBed.createComponent(AppHeader); await fixture.whenStable();
    const progress = TestBed.inject(ProgressService);
    progress.awardStars(100); progress.incrementStreak(); await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain('100');
    expect(element.textContent).toContain('Curious Explorer');
    expect(element.textContent).toContain('Math & Science Star');
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const reset = element.querySelector<HTMLButtonElement>('.reset')!;
    reset.click(); expect(progress.stars()).toBe(100);
    confirm.mockReturnValue(true);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    reset.click(); await fixture.whenStable();
    expect(progress.stars()).toBe(0); expect(progress.completedBadges()).toEqual([]);
    expect(navigate).toHaveBeenCalledWith('/');
    expect(element.textContent).not.toContain('Curious Explorer');
  });
});
