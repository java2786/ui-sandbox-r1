import { Component, computed, input, linkedSignal, output } from '@angular/core';
import { FeedbackMode } from '../../core/feedback-reveal';

@Component({
  selector: 'app-retry-feedback',
  template: `
    <div>
      <p class="attempt-cue" aria-live="polite" aria-atomic="true">@if (mode() === 'incorrect' && attemptId() > 0) { Try #{{ attemptId() }} — not quite yet, check the hint. }</p>
      @if (mode() === 'incorrect') {
        <div class="feedback retry" [class.pulse-odd]="attemptId() % 2 === 1" [class.pulse-even]="attemptId() > 0 && attemptId() % 2 === 0">
          <strong>Good try! Let’s think about it.</strong>
          <p>{{ nudge() }}</p>
          <button type="button" [attr.aria-expanded]="revealed()" (click)="toggleAnswer()">{{ revealed() ? 'Hide answer' : revealLabel() }}</button>
          @if (revealed()) {
            <div class="solution">
              @if (solutionTitle()) { <h3>{{ solutionTitle() }}</h3> }
              @if (solutionLines().length > 1) { <ol>@for (line of solutionLines(); track $index) { <li>{{ line }}</li> }</ol> }
              @else { <p>{{ solutionLines()[0] }}</p> }
            </div>
          }
        </div>
      } @else if (mode() === 'correct') {
        <div class="feedback success" role="status"><strong>{{ successMessage() }}</strong><ng-content select="[correct-content]" /></div>
      }
    </div>
  `,
  styleUrl: './retry-feedback.scss',
})
export class RetryFeedback {
  readonly mode = input<FeedbackMode>('idle');
  readonly answerShown = output<void>();
  readonly attemptId = input(0);
  readonly nudge = input('');
  readonly revealLabel = input('Show answer');
  readonly solutionTitle = input('');
  readonly solutionText = input<string | readonly string[]>('');
  readonly resetKey = input<unknown>();
  readonly successMessage = input('Wonderful work!');
  protected readonly solutionLines = computed(() => { const value = this.solutionText(); return typeof value === 'string' ? [value] : value; });
  protected toggleAnswer(): void {
    const open = !this.revealed();
    this.revealed.set(open);
    if (open) this.answerShown.emit();
  }
  protected readonly revealed = linkedSignal({ source: () => ({ key: this.resetKey(), correct: this.mode() === 'correct' }), computation: () => false });
}
