import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { parseGrade } from '../../core/grade-query';
import { WordBuilderChallenge, WordBuilderGradeRound, WordBuilderPack } from '../../core/content.models';
import { ContentService } from '../../core/content.service';
import { formatReward, ProgressService } from '../../core/progress.service';
import { ReadAloud } from '../../shared/read-aloud/read-aloud';
import { RetryFeedback } from '../../shared/retry-feedback/retry-feedback';
import { buildWordBuilderText, nextWordBuilderChallenge, shuffledWordBuilderTiles, WordBuilderService } from './word-builder.service';

@Component({
  selector: 'app-word-builder',
  imports: [RouterLink, RetryFeedback, ReadAloud],
  templateUrl: './word-builder.html',
  styleUrl: './word-builder.scss',
})
export class WordBuilder {
  protected readonly progress = inject(ProgressService);
  protected readonly content = inject(ContentService);
  private readonly words = inject(WordBuilderService);
  private readonly route = inject(ActivatedRoute);
  private readonly pack = signal<WordBuilderPack | null>(null);
  protected readonly round = signal<WordBuilderGradeRound | null>(null);
  protected readonly index = signal(0);
  protected readonly selectedTiles = signal<number[]>([]);
  protected readonly feedback = signal<'idle' | 'incorrect' | 'correct'>('idle');
  protected readonly attemptId = signal(0);
  protected readonly attempts = signal(0);
  protected readonly answerRevealed = signal(false);
  protected readonly finished = signal(false);
  protected readonly earnedStars = signal(0);
  protected readonly lastReward = signal('');
  protected readonly notice = signal('');
  protected readonly stateVersion = signal(0);
  protected readonly challenge = computed(() => this.round()?.challenges[this.index()] ?? null);
  protected readonly tileOptions = computed(() => {
    const task = this.challenge();
    return task ? shuffledWordBuilderTiles(task) : [];
  });
  protected readonly builtText = computed(() => {
    const task = this.challenge();
    return task ? buildWordBuilderText(task, this.selectedTiles()) : '';
  });
  protected readonly feedbackKey = computed(() => `${this.progress.selectedGrade()}:${this.round()?.grade ?? ''}:${this.index()}:${this.stateVersion()}`);
  protected readonly solutionText = computed(() => {
    const task = this.challenge();
    return task ? `Answer: ${task.answer.join(task.separator)}. ${task.explanation}` : '';
  });

  constructor() {
    let previousGrade = this.progress.selectedGrade();
    let previousReset = this.progress.resetVersion();
    effect(() => {
      const grade = this.progress.selectedGrade();
      const reset = this.progress.resetVersion();
      if (grade !== previousGrade || reset !== previousReset) {
        previousGrade = grade;
        previousReset = reset;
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
      this.pack.set(await this.content.load('phase3-word-builder'));
      this.beginRound();
    } catch {
      this.pack.set(null);
      this.round.set(null);
    }
  }

  protected addTile(tileIndex: number): void {
    const task = this.challenge();
    if (!task || this.feedback() === 'correct' || tileIndex < 0 || tileIndex >= task.tiles.length || this.selectedTiles().includes(tileIndex)) return;
    this.selectedTiles.update(selected => [...selected, tileIndex]);
    this.notice.set('');
  }

  protected undoTile(): void {
    if (this.feedback() !== 'correct') this.selectedTiles.update(selected => selected.slice(0, -1));
  }

  protected clearTiles(): void {
    if (this.feedback() !== 'correct') this.selectedTiles.set([]);
  }

  protected checkAnswer(): void {
    const task = this.challenge();
    if (!task || this.finished() || this.feedback() === 'correct') return;
    if (!this.selectedTiles().length) {
      this.notice.set('Choose a tile to build your answer.');
      return;
    }
    this.attemptId.update(value => value + 1);
    this.attempts.update(value => value + 1);
    this.progress.recordAttempt('word-builder');
    this.notice.set('');
    if (this.words.matches(task, this.selectedTiles())) {
      const count = this.attempts();
      const revealed = this.answerRevealed();
      const reward = this.progress.awardForAttempts(10, count, { answerRevealed: revealed, gameKey: 'word-builder', grade: this.progress.selectedGrade(), topic: task.id });
      this.lastReward.set(formatReward(reward, count, revealed));
      this.earnedStars.update(total => total + reward);
      this.progress.incrementStreak();
      this.feedback.set('correct');
    } else {
      this.progress.resetStreak();
      this.feedback.set('incorrect');
    }
  }

  protected revealAnswer(): void {
    if (!this.answerRevealed()) this.progress.recordAnswerReveal('word-builder');
    this.answerRevealed.set(true);
  }

  protected nextChallenge(): void {
    const currentRound = this.round();
    if (!currentRound || this.feedback() !== 'correct') return;
    const next = nextWordBuilderChallenge(this.index(), currentRound.challenges.length);
    if (next === null) {
      this.finished.set(true);
      return;
    }
    this.index.set(next);
    this.clearChallengeState();
  }

  protected beginRound(): void {
    const currentPack = this.pack();
    if (!currentPack) return;
    this.round.set(this.words.roundForGrade(currentPack, this.progress.selectedGrade()));
    this.index.set(0);
    this.earnedStars.set(0);
    this.finished.set(false);
    this.clearChallengeState();
  }

  protected pictureDescription(task: WordBuilderChallenge): string {
    return task.picture ? `${task.picture.name} picture` : 'Word tile activity';
  }

  private clearSession(): void {
    this.round.set(null);
    this.index.set(0);
    this.earnedStars.set(0);
    this.finished.set(false);
    this.clearChallengeState();
  }

  private clearChallengeState(): void {
    this.selectedTiles.set([]);
    this.feedback.set('idle');
    this.attemptId.set(0);
    this.attempts.set(0);
    this.answerRevealed.set(false);
    this.lastReward.set('');
    this.notice.set('');
    this.stateVersion.update(value => value + 1);
  }
}
