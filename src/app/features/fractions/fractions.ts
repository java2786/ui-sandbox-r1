import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { parseGrade } from '../../core/grade-query';
import { FractionChallenge, FractionGradeRound, FractionsPack } from '../../core/content.models';
import { ContentService } from '../../core/content.service';
import { formatReward, ProgressService } from '../../core/progress.service';
import { RetryFeedback } from '../../shared/retry-feedback/retry-feedback';
import { FractionsService } from './fractions.service';

@Component({
  selector: 'app-fractions',
  imports: [RouterLink, RetryFeedback],
  templateUrl: './fractions.html',
  styleUrl: './fractions.scss',
})
export class Fractions {
  protected readonly progress = inject(ProgressService);
  protected readonly content = inject(ContentService);
  private readonly fractions = inject(FractionsService);
  private readonly route = inject(ActivatedRoute);
  private readonly pack = signal<FractionsPack | null>(null);
  protected readonly round = signal<FractionGradeRound | null>(null);
  protected readonly index = signal(0);
  protected readonly selectedParts = signal<number[]>([]);
  protected readonly comparison = signal<'left' | 'right' | 'equal' | null>(null);
  protected readonly feedback = signal<'idle' | 'incorrect' | 'correct'>('idle');
  protected readonly attempts = signal(0);
  protected readonly attemptId = signal(0);
  protected readonly answerRevealed = signal(false);
  protected readonly earnedStars = signal(0);
  protected readonly finished = signal(false);
  protected readonly lastReward = signal('');
  protected readonly notice = signal('');
  protected readonly stateVersion = signal(0);
  protected readonly challenge = computed(() => this.round()?.challenges[this.index()] ?? null);
  protected readonly feedbackKey = computed(() => `${this.progress.selectedGrade()}:${this.round()?.grade ?? ''}:${this.index()}:${this.stateVersion()}`);
  protected readonly solutionText = computed(() => {
    const task = this.challenge();
    if (!task) return '';
    return `Answer: ${this.answerText(task)}. ${task.explanation}`;
  });

  constructor() {
    let previousGrade = this.progress.selectedGrade();
    let previousReset = this.progress.resetVersion();
    effect(() => {
      const grade = this.progress.selectedGrade();
      const reset = this.progress.resetVersion();
      if (grade !== previousGrade || reset !== previousReset) {
        previousGrade = grade; previousReset = reset;
        this.clearSession();
        if (this.pack()) this.beginRound();
      }
    });
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe(params => {
      const grade = parseGrade(params.get('grade'));
      if (grade && grade !== this.progress.selectedGrade()) this.progress.selectGrade(grade);
    });
    void this.load();
  }

  protected async load(): Promise<void> {
    try { this.pack.set(await this.content.load('phase3-fractions')); this.beginRound(); }
    catch { this.pack.set(null); this.round.set(null); }
  }

  protected togglePart(index: number, role: FractionChallenge['visuals'][number]['role']): void {
    const task = this.challenge();
    if (!task || role !== 'target' || this.feedback() === 'correct' || !this.isTargetInteractive(task, index)) return;
    this.selectedParts.update(parts => parts.includes(index) ? parts.filter(part => part !== index) : [...parts, index]);
    this.notice.set('');
  }

  protected chooseComparison(value: 'left' | 'right' | 'equal'): void {
    if (this.feedback() !== 'correct') { this.comparison.set(value); this.notice.set(''); }
  }

  protected checkAnswer(): void {
    const task = this.challenge();
    if (!task || this.feedback() === 'correct') return;
    if (task.mode === 'compare' ? this.comparison() === null : this.selectedParts().length === 0) {
      this.notice.set('Tap the parts or choose a comparison before checking.'); return;
    }
    this.attemptId.update(value => value + 1);
    this.attempts.update(value => value + 1);
    this.progress.recordAttempt('fractions');
    this.notice.set('');
    if (this.fractions.isCorrect(task, this.selectedParts(), this.comparison())) {
      const count = this.attempts(); const revealed = this.answerRevealed();
      const reward = this.progress.awardForAttempts(10, count, { answerRevealed: revealed, gameKey: 'fractions', grade: this.progress.selectedGrade(), topic: task.id });
      this.lastReward.set(formatReward(reward, count, revealed));
      this.earnedStars.update(total => total + reward); this.progress.incrementStreak(); this.feedback.set('correct');
    } else { this.progress.resetStreak(); this.feedback.set('incorrect'); }
  }

  protected revealAnswer(): void {
    if (!this.answerRevealed()) this.progress.recordAnswerReveal('fractions');
    this.answerRevealed.set(true);
  }

  protected nextChallenge(): void {
    const current = this.round();
    if (!current || this.feedback() !== 'correct') return;
    const next = this.fractions.nextIndex(this.index(), current.challenges.length);
    if (next === null) this.finished.set(true);
    else { this.index.set(next); this.clearChallengeState(); }
  }

  protected beginRound(): void {
    if (!this.pack()) return;
    this.round.set(this.fractions.roundForGrade(this.pack()!, this.progress.selectedGrade()));
    this.index.set(0); this.earnedStars.set(0); this.finished.set(false); this.clearChallengeState();
  }

  protected svgPath(index: number, denominator: number, theme: FractionChallenge['visualTheme']): string { return this.fractions.slicePath(index, denominator, theme); }
  protected slices(denominator: number): number[] { return Array.from({ length: denominator }, (_, index) => index); }
  protected answerText(task: FractionChallenge): string {
    if (task.mode === 'compare') return task.answer === 'equal' ? 'the shares are equal' : `${task.answer} share is larger`;
    if (task.mode === 'add') return `${task.answer} more ${task.visuals[0].denominator}ths`;
    return `${task.answer}/${task.visuals.find(visual => visual.role === 'target')?.denominator ?? ''}`;
  }
  protected isTargetInteractive(task: FractionChallenge, index: number): boolean {
    if (task.mode === 'compare') return false;
    const target = task.visuals.find(visual => visual.role === 'target');
    if (!target?.interactive) return false;
    return task.mode !== 'add' || index >= target.numerator;
  }
  protected isPartSelected(task: FractionChallenge, index: number): boolean {
    const target = task.visuals.find(visual => visual.role === 'target');
    return this.selectedParts().includes(index) || (task.mode === 'add' && index < (target?.numerator ?? 0));
  }
  protected handleSliceKey(event: KeyboardEvent, index: number, role: FractionChallenge['visuals'][number]['role']): void {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); this.togglePart(index, role); }
  }
  private clearSession(): void { this.round.set(null); this.index.set(0); this.earnedStars.set(0); this.finished.set(false); this.clearChallengeState(); }
  private clearChallengeState(): void {
    this.selectedParts.set([]); this.comparison.set(null); this.feedback.set('idle'); this.attempts.set(0); this.attemptId.set(0);
    this.answerRevealed.set(false); this.lastReward.set(''); this.notice.set(''); this.stateVersion.update(value => value + 1);
  }
}
