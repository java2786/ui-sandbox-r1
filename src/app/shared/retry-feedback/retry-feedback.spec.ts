import { TestBed } from '@angular/core/testing';
import { RetryFeedback } from './retry-feedback';

describe('RetryFeedback', () => {
  it('hides and reveals the answer and resets on key and mode changes', async () => {
    const fixture = TestBed.createComponent(RetryFeedback);
    fixture.componentRef.setInput('mode', 'incorrect'); fixture.componentRef.setInput('nudge', 'Try adding.');
    fixture.componentRef.setInput('solutionText', ['5 + 6 = 11', 'Answer: 11']); fixture.componentRef.setInput('resetKey', 'one');
    await fixture.whenStable(); const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).not.toContain('11');
    let button = element.querySelector('button')!; expect(button.getAttribute('aria-expanded')).toBe('false');
    button.click(); await fixture.whenStable(); expect(element.textContent).toContain('11'); expect(button.getAttribute('aria-expanded')).toBe('true');
    fixture.componentRef.setInput('resetKey', 'two'); await fixture.whenStable(); expect(element.textContent).not.toContain('11');
    button = element.querySelector('button')!; button.click(); await fixture.whenStable();
    fixture.componentRef.setInput('mode', 'correct'); await fixture.whenStable(); expect(element.textContent).not.toContain('11');
    fixture.componentRef.setInput('mode', 'incorrect'); await fixture.whenStable(); expect(element.textContent).not.toContain('11');
    expect(element.querySelector('button')?.getAttribute('aria-expanded')).toBe('false');
  });
  it('reapplies the cue on repeated attempts without resetting an exposed solution', async () => {
    const fixture = TestBed.createComponent(RetryFeedback);
    fixture.componentRef.setInput('mode', 'incorrect'); fixture.componentRef.setInput('nudge', 'Try adding.');
    fixture.componentRef.setInput('solutionText', 'Answer: 11'); fixture.componentRef.setInput('resetKey', 'one');
    fixture.componentRef.setInput('attemptId', 1); await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const panel = element.querySelector('.retry')!;
    expect(panel.classList.contains('pulse-odd')).toBe(true);
    expect(element.querySelector('[aria-live]')?.textContent).toContain('Try #1');
    expect(element.textContent).not.toContain('Answer: 11');
    fixture.componentRef.setInput('attemptId', 2); await fixture.whenStable();
    expect(element.querySelector('.retry')).toBe(panel);
    expect(panel.classList.contains('pulse-even')).toBe(true);
    expect(element.querySelector('[aria-live]')?.textContent).toContain('Try #2');
    expect(element.textContent).not.toContain('Answer: 11');
    element.querySelector('button')!.click(); await fixture.whenStable();
    fixture.componentRef.setInput('attemptId', 3); await fixture.whenStable();
    expect(panel.classList.contains('pulse-odd')).toBe(true);
    expect(element.textContent).toContain('Answer: 11');
    expect(element.querySelector('button')?.getAttribute('aria-expanded')).toBe('true');
  });

});
