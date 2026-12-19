import { TestBed } from '@angular/core/testing';
import { ReadAloud } from './read-aloud';

describe('ReadAloud', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('shows a safe fallback when speech is unavailable', async () => {
    vi.stubGlobal('SpeechSynthesisUtterance', undefined);
    const fixture = TestBed.createComponent(ReadAloud); fixture.componentRef.setInput('text', 'Hello'); await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('not available');
    expect((fixture.nativeElement as HTMLElement).querySelector('button')).toBeNull();
  });
  it('speaks only after a click and cancels speech when the question changes', async () => {
    class Utterance { lang = ''; onend: (() => void) | null = null; onerror: (() => void) | null = null; constructor(public text: string) {} }
    const speak = vi.fn(), cancel = vi.fn();
    vi.stubGlobal('SpeechSynthesisUtterance', Utterance); vi.stubGlobal('speechSynthesis', { speak, cancel });
    const fixture = TestBed.createComponent(ReadAloud); fixture.componentRef.setInput('text', 'Hello'); await fixture.whenStable();
    expect(speak).not.toHaveBeenCalled();
    (fixture.nativeElement as HTMLElement).querySelector('button')!.click(); expect(speak).toHaveBeenCalledOnce();
    fixture.componentRef.setInput('text', 'New question'); await fixture.whenStable(); expect(cancel).toHaveBeenCalledOnce();
  });
});
