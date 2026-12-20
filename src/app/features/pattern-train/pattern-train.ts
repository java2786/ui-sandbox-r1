import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { parseGrade } from '../../core/grade-query';
import { PatternChallenge, PatternGradeRound, PatternTrainPack } from '../../core/content.models';
import { ContentService } from '../../core/content.service';
import { formatReward, ProgressService } from '../../core/progress.service';
import { ReadAloud } from '../../shared/read-aloud/read-aloud';
import { RetryFeedback } from '../../shared/retry-feedback/retry-feedback';
import { isMissingCarriageCorrect, nextPatternChallenge, PatternTrainService } from './pattern-train.service';

@Component({
  selector: 'app-pattern-train',
  imports: [RouterLink, RetryFeedback, ReadAloud],
  templateUrl: './pattern-train.html',
  styleUrl: './pattern-train.scss',
})
export class PatternTrain {
  protected readonly progress = inject(ProgressService);
  protected readonly content = inject(ContentService);
  private readonly patterns = inject(PatternTrainService);
  private readonly route = inject(ActivatedRoute);
  private readonly pack = signal<PatternTrainPack | null>(null);
  protected readonly round = signal<PatternGradeRound | null>(null);
  protected readonly index = signal(0);
  protected readonly selectedCarriage = signal<string | null>(null);
  protected readonly feedback = signal<'idle' | 'incorrect' | 'correct'>('idle');
  protected readonly attemptId = signal(0);
  protected readonly wrongAttempts = signal(0);
  protected readonly answerRevealed = signal(false);
  protected readonly finished = signal(false);
  protected readonly earnedStars = signal(0);
  protected readonly lastReward = signal('');
  protected readonly feedbackVersion = signal(0);
  protected readonly challenge = computed(() => this.round()?.challenges[this.index()] ?? null);
  protected readonly feedbackKey = computed(() => `${this.progress.selectedGrade()}:${this.round()?.grade ?? ''}:${this.index()}:${this.feedbackVersion()}`);
  protected readonly solutionText = computed(() => {
    const current = this.challenge();
    return current ? `Answer: ${this.displayCarriage(current, current.answer)}. ${current.explanation}` : '';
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
    try {
      const pack = await this.content.load('phase2-pattern-train');
      this.pack.set(pack);
      this.beginRound();
    } catch {
      this.pack.set(null); this.round.set(null);
    }
  }

  protected chooseCarriage(value: string): void {
    if (this.feedback() !== 'correct') this.selectedCarriage.set(value);
  }

  protected checkPattern(): void {
    const challenge = this.challenge();
    if (!challenge || this.finished() || this.feedback() === 'correct') return;
    this.attemptId.update(attempt => attempt + 1);
    this.progress.recordAttempt('pattern-train');
    if (isMissingCarriageCorrect(challenge, this.selectedCarriage())) {
      const attempts = this.wrongAttempts() + 1;
      const revealed = this.answerRevealed();
      const reward = this.progress.awardForAttempts(10, attempts, { answerRevealed: revealed, gameKey: 'pattern-train', grade: this.progress.selectedGrade(), topic: challenge.id });
      this.lastReward.set(formatReward(reward, attempts, revealed));
      this.earnedStars.update(total => total + reward);
      this.progress.incrementStreak();
      this.feedback.set('correct');
    } else {
      this.wrongAttempts.update(attempts => attempts + 1);
      this.progress.resetStreak();
      this.feedback.set('incorrect');
    }
  }

  protected revealAnswer(): void {
    if (!this.answerRevealed()) this.progress.recordAnswerReveal('pattern-train');
    this.answerRevealed.set(true);
  }

  protected nextChallenge(): void {
    const round = this.round();
    if (!round || this.feedback() !== 'correct') return;
    const next = nextPatternChallenge(this.index(), round.challenges.length);
    if (next === null) { this.finished.set(true); return; }
    this.index.set(next);
    this.clearChallengeState();
  }

  protected displayCarriage(challenge: PatternChallenge, value: string): string {
    return challenge.rule.kind === 'turn' ? `${value}°` : value;
  }

  protected isNumericCarriage(value: string): boolean {
    return Number.isSafeInteger(Number(value));
  }

  protected highlightCarriage(challenge: PatternChallenge, position: number): boolean {
    return this.feedback() === 'incorrect' && position !== challenge.missingIndex;
  }

  protected beginRound(): void {
    const pack = this.pack();
    if (!pack) return;
    this.round.set(this.patterns.roundForGrade(pack, this.progress.selectedGrade()));
    this.index.set(0); this.earnedStars.set(0); this.finished.set(false); this.clearChallengeState();
  }

  private clearSession(): void {
    this.round.set(null); this.index.set(0); this.earnedStars.set(0); this.finished.set(false); this.clearChallengeState();
  }

  private clearChallengeState(): void {
    this.selectedCarriage.set(null); this.feedback.set('idle'); this.attemptId.set(0); this.wrongAttempts.set(0); this.answerRevealed.set(false); this.lastReward.set(''); this.feedbackVersion.update(version => version + 1);
  }
}
