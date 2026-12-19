import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ProgressService } from '../../core/progress.service';
import { routes } from '../../app.routes';
import { Parents } from './parents';

describe('Parents page', () => {
  beforeEach(() => { localStorage.clear(); TestBed.configureTestingModule({ imports: [Parents], providers: [provideRouter([])] }); });
  afterEach(() => { localStorage.clear(); vi.restoreAllMocks(); });
  it('has a lazy route and confirms before clearing the charts', async () => {
    expect(routes.find(route => route.path === 'parents')?.loadComponent).toBeTruthy();
    const fixture = TestBed.createComponent(Parents); await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const progress = TestBed.inject(ProgressService);
    expect(element.textContent).toContain('Complete an activity to see the breakdown.');
    expect(element.textContent).toContain('Play a few activities to see learning patterns here.');
    expect(element.querySelector('[role="img"][aria-label^="Completed activities"]')).toBeNull();
    progress.awardForAttempts(10, 1, { gameKey: 'english' }); await fixture.whenStable();
    expect(element.textContent).toContain('First try:'); expect(element.textContent).toContain('English');
    expect(element.querySelector('[role="img"][aria-label^="Completed activities"]')).not.toBeNull();
    expect(element.querySelectorAll('.bar-row [role="img"]')).toHaveLength(8);
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    element.querySelector<HTMLButtonElement>('.reset')!.click(); expect(progress.stars()).toBe(10);
    confirm.mockReturnValue(true); element.querySelector<HTMLButtonElement>('.reset')!.click(); await fixture.whenStable();
    expect(progress.stars()).toBe(0); expect(element.textContent).toContain('Complete an activity');
  });
});
