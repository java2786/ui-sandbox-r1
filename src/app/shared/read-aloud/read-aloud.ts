import { Component, DestroyRef, effect, inject, input, signal } from '@angular/core';

@Component({
  selector: 'app-read-aloud',
  template: `@if (supported) { <button type="button" (click)="read()" [disabled]="!text().trim()">🔊 Read aloud</button> } @else { <p class="unavailable">Read aloud is not available in this browser.</p> }<span class="status" role="status">{{ status() }}</span>`,
  styleUrl: './read-aloud.scss',
})
export class ReadAloud {
  readonly text = input('');
  protected readonly supported = typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
  protected readonly status = signal('');
  private speaking = false;
  constructor() {
    effect(() => { this.text(); this.stop(); });
    inject(DestroyRef).onDestroy(() => this.stop());
  }
  protected read(): void {
    if (!this.supported || !this.text().trim()) return;
    try {
      this.stop();
      const speech = new SpeechSynthesisUtterance(this.text());
      speech.lang = 'en-IN'; this.speaking = true;
      speech.onend = () => { this.speaking = false; };
      speech.onerror = () => { this.speaking = false; this.status.set('Could not read aloud. Please try again.'); };
      this.status.set(''); window.speechSynthesis.speak(speech);
    } catch { this.speaking = false; this.status.set('Could not read aloud. Please try again.'); }
  }
  private stop(): void { if (this.speaking && this.supported) { window.speechSynthesis.cancel(); this.speaking = false; } }
}
