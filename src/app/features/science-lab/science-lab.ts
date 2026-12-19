import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { parseGrade } from '../../core/grade-query';
import { ReadAloud } from '../../shared/read-aloud/read-aloud';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { RetryFeedback } from '../../shared/retry-feedback/retry-feedback';
import { ContentService } from '../../core/content.service';
import { formatReward, ProgressService } from '../../core/progress.service';
import { ScienceRound, ScienceService } from './science.service';

@Component({ selector: 'app-science-lab', imports: [RetryFeedback, ReadAloud, RouterLink], templateUrl: './science-lab.html', styleUrl: './science-lab.scss' })
export class ScienceLab {
  protected readonly progress = inject(ProgressService);
  private readonly science = inject(ScienceService);
  private readonly route = inject(ActivatedRoute);
  private requestedRound: string | null = null;
  protected readonly content = inject(ContentService);
  protected readonly rounds = signal<ScienceRound[]>([]);
  protected readonly round = signal<ScienceRound | null>(null);
  constructor() {
    let grade = this.progress.selectedGrade(); let version = this.progress.resetVersion();
    effect(() => {
      const nextGrade = this.progress.selectedGrade(), nextVersion = this.progress.resetVersion();
      if (grade !== nextGrade || version !== nextVersion) { grade = nextGrade; version = nextVersion; this.round.set(null); void this.load(); }
    });
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe(params => {
      const grade = parseGrade(params.get('grade')); this.requestedRound = params.get('round');
      if (grade && grade !== this.progress.selectedGrade()) this.progress.selectGrade(grade);
      const available = this.rounds().filter(round => round.grades.includes(this.progress.selectedGrade()));
      const selected = available.find(round => round.id === this.requestedRound) ?? available[0];
      if (selected) this.chooseRound(selected);
    });
    void this.load();
  }
  protected async load(): Promise<void> {
    try {
      const pack = await this.content.load('phase1-science');
      const rounds = this.science.roundsForGrade(pack, this.progress.selectedGrade());
      this.rounds.set(rounds);
      if (rounds.length) this.chooseRound(rounds.find(round => round.id === this.requestedRound) ?? rounds[0]);
    } catch { this.round.set(null); }
  }
  protected readonly index = signal(0);
  protected readonly score = signal(0);
  protected readonly feedback = signal<'idle' | 'incorrect' | 'correct'>('idle');
  protected readonly attempted = signal(false);
  protected readonly attemptId = signal(0);
  protected readonly finished = signal(false);
  protected readonly roundTries = signal(1);
  protected readonly roundAnswerShown = signal(false);
  protected readonly cardAnswerShown = signal(false);
  protected readonly rewardMessage = signal('');
  protected readonly item = computed(() => this.round()!.items[this.index()]);
  protected readonly feedbackResetVersion = signal(0);
  protected readonly feedbackKey = computed(() => `${this.progress.selectedGrade()}:${this.round()?.id ?? ''}:${this.index()}:${this.feedbackResetVersion()}`);

  protected chooseRound(round: ScienceRound): void {
    this.feedback.set('idle'); this.attemptId.set(0); this.attempted.set(false); this.cardAnswerShown.set(false); this.roundAnswerShown.set(false); this.feedbackResetVersion.update(version => version + 1);
    this.round.set(round); this.index.set(0); this.score.set(0); this.roundTries.set(1); this.rewardMessage.set(''); this.finished.set(false);
  }
  protected choose(category: string): void {
    if (this.finished() || this.feedback() === 'correct') return;
    this.attemptId.update(attempt => attempt + 1);
    this.progress.recordAttempt('science-lab');
    if (this.science.matches(this.item(), category)) {
      if (!this.attempted()) this.score.update(score => score + 1);
      this.roundTries.update(tries => Math.max(tries, this.attemptId()));
      this.progress.incrementStreak();
      this.feedback.set('correct');
    } else {
      this.attempted.set(true);
      this.progress.resetStreak();
      this.feedback.set('incorrect');
    }
  }
  protected revealAnswer(): void { if (!this.cardAnswerShown()) this.progress.recordAnswerReveal('science-lab'); this.cardAnswerShown.set(true); this.roundAnswerShown.set(true); }
  protected next(): void {
    if (this.finished() || this.feedback() !== 'correct') return;
    if (this.index() === this.round()!.items.length - 1) {
      const tries = this.roundTries();
      const revealed = this.roundAnswerShown();
      const reward = this.progress.awardForAttempts(15, tries, { answerRevealed: revealed, gameKey: 'science-lab' });
      this.rewardMessage.set(formatReward(reward, tries, revealed));
      this.finished.set(true);
    } else {
      this.feedback.set('idle'); this.attemptId.set(0); this.cardAnswerShown.set(false); this.attempted.set(false); this.feedbackResetVersion.update(version => version + 1);
      this.index.update(index => index + 1);
    }
  }
}
