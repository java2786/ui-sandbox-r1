import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { parseGrade } from '../../core/grade-query';
import { ClockChallenge, ClockGradeRound, ClockMasterPack, TimeOfDay } from '../../core/content.models';
import { ContentService } from '../../core/content.service';
import { formatReward, ProgressService } from '../../core/progress.service';
import { ReadAloud } from '../../shared/read-aloud/read-aloud';
import { RetryFeedback } from '../../shared/retry-feedback/retry-feedback';
import { clockHandAngles, format12HourTime, format24HourTime, isClockAnswerCorrect, nextClockChallenge, ClockMasterService } from './clock-master.service';

const DAY_PARTS: readonly TimeOfDay[] = ['Morning', 'Afternoon', 'Evening', 'Night'];
@Component({
  selector: 'app-clock-master',
  imports: [RouterLink, RetryFeedback, ReadAloud],
  templateUrl: './clock-master.html',
  styleUrl: './clock-master.scss',
})
export class ClockMaster {
  protected readonly progress = inject(ProgressService);
  protected readonly content = inject(ContentService);
  private readonly clock = inject(ClockMasterService);
  private readonly route = inject(ActivatedRoute);
  private readonly pack = signal<ClockMasterPack | null>(null);
  protected readonly round = signal<ClockGradeRound | null>(null);
  protected readonly index = signal(0);
  protected readonly answerMinutes = signal(0);
  protected readonly selectedScene = signal<TimeOfDay | null>(null);
  protected readonly feedback = signal<'idle' | 'incorrect' | 'correct'>('idle');
  protected readonly attemptId = signal(0);
  protected readonly wrongAttempts = signal(0);
  protected readonly answerRevealed = signal(false);
  protected readonly finished = signal(false);
  protected readonly earnedStars = signal(0);
  protected readonly lastReward = signal('');
  protected readonly feedbackVersion = signal(0);
  protected readonly dayParts = DAY_PARTS;
  protected readonly hourControlMax = computed(() => this.progress.selectedGrade() === 'Class 5' ? 23 : 11);
  protected readonly hourControlValue = computed(() => this.progress.selectedGrade() === 'Class 5' ? Math.floor(this.answerMinutes() / 60) : Math.floor(this.answerMinutes() / 60) % 12);
  protected readonly minuteControlValue = computed(() => this.answerMinutes() % 60);
  protected readonly clockLabels = Array.from({ length: 12 }, (_, index) => {
    const angle = index * Math.PI / 6;
    return { label: index || 12, x: 100 + Math.sin(angle) * 73, y: 100 - Math.cos(angle) * 73 };
  });
  protected readonly challenge = computed(() => this.round()?.challenges[this.index()] ?? null);
  protected readonly handPoints = computed(() => {
    const angles = clockHandAngles(this.answerMinutes());
    return {
      hour: this.handPoint(angles.hour, 43),
      minute: this.handPoint(angles.minute, 64),
    };
  });
  protected readonly timeLabel = computed(() => this.progress.selectedGrade() === 'Class 5' ? `${format12HourTime(this.answerMinutes())} (${format24HourTime(this.answerMinutes())})` : format12HourTime(this.answerMinutes()).replace(/ (AM|PM)$/, ''));
  protected readonly feedbackKey = computed(() => `${this.progress.selectedGrade()}:${this.round()?.grade ?? ''}:${this.index()}:${this.feedbackVersion()}`);
  protected readonly solutionText = computed(() => {
    const challenge = this.challenge();
    if (!challenge) return '';
    if (challenge.mode === 'scene-sort') return `Answer: ${challenge.scene!.timeOfDay}. ${challenge.explanation}`;
    if (challenge.mode === 'elapsed') return `Answer: ${format12HourTime(challenge.targetMinutes!)}. ${challenge.explanation}`;
    return `Answer: ${this.timeAnswerLabel(challenge.targetMinutes!)}. ${challenge.explanation}`;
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
      const pack = await this.content.load('phase2-clock-master');
      this.pack.set(pack);
      this.beginRound();
    } catch {
      this.pack.set(null); this.round.set(null);
    }
  }

  protected chooseHour(value: number): void {
    if (this.feedback() === 'correct') return;
    const minute = this.answerMinutes() % 60;
    const selected = this.progress.selectedGrade() === 'Class 5' ? value : value % 12;
    this.answerMinutes.set(selected * 60 + minute);
  }

  protected moveHour(amount: number): void {
    if (this.feedback() === 'correct') return;
    const dayLength = this.progress.selectedGrade() === 'Class 5' ? 1440 : 720;
    this.answerMinutes.update(minutes => (minutes + amount * 60 + dayLength) % dayLength);
  }

  protected chooseMinute(value: number): void {
    if (this.feedback() === 'correct') return;
    const hour = Math.floor(this.answerMinutes() / 60);
    this.answerMinutes.set(hour * 60 + value);
  }

  protected moveMinute(amount: number): void {
    const step = this.challenge()?.stepMinutes ?? 5;
    const dayLength = this.progress.selectedGrade() === 'Class 5' ? 1440 : 720;
    if (this.feedback() !== 'correct') this.answerMinutes.update(minutes => (minutes + amount * step + dayLength) % dayLength);
  }

  protected chooseScene(timeOfDay: TimeOfDay): void {
    if (this.feedback() === 'correct') return;
    this.selectedScene.set(timeOfDay);
  }

  protected checkAnswer(): void {
    const challenge = this.challenge();
    if (!challenge || this.finished() || this.feedback() === 'correct') return;
    this.attemptId.update(attempt => attempt + 1);
    this.progress.recordAttempt('clock-master');
    const correct = challenge.mode === 'scene-sort'
      ? this.selectedScene() === challenge.scene?.timeOfDay
      : isClockAnswerCorrect(challenge, this.answerMinutes(), this.progress.selectedGrade() !== 'Class 5');
    if (correct) {
      const attempts = this.wrongAttempts() + 1;
      const revealed = this.answerRevealed();
      const reward = this.progress.awardForAttempts(10, attempts, { answerRevealed: revealed, gameKey: 'clock-master', grade: this.progress.selectedGrade(), topic: challenge.id });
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
    if (!this.answerRevealed()) this.progress.recordAnswerReveal('clock-master');
    this.answerRevealed.set(true);
  }

  protected nextChallenge(): void {
    const round = this.round();
    if (!round || this.feedback() !== 'correct') return;
    const next = nextClockChallenge(this.index(), round.challenges.length);
    if (next === null) { this.finished.set(true); return; }
    this.index.set(next);
    this.clearChallengeState();
  }

  protected timeAnswerLabel(minutes: number): string {
    return this.progress.selectedGrade() === 'Class 5' ? `${format12HourTime(minutes)} (${format24HourTime(minutes)})` : format12HourTime(minutes).replace(/ (AM|PM)$/, '');
  }

  protected sourceTimeLabel(challenge: ClockChallenge): string {
    const source = challenge.sourceMinutes ?? 0;
    return challenge.sourceFormat === '24-hour' ? format24HourTime(source) : format12HourTime(source);
  }

  private beginRound(): void {
    const pack = this.pack();
    if (!pack) return;
    this.round.set(this.clock.roundForGrade(pack, this.progress.selectedGrade()));
    this.index.set(0); this.earnedStars.set(0); this.finished.set(false); this.clearChallengeState();
  }

  private clearSession(): void {
    this.round.set(null); this.index.set(0); this.earnedStars.set(0); this.finished.set(false); this.clearChallengeState();
  }

  private clearChallengeState(): void {
    this.answerMinutes.set(0); this.selectedScene.set(null); this.feedback.set('idle'); this.attemptId.set(0); this.wrongAttempts.set(0); this.answerRevealed.set(false); this.lastReward.set(''); this.feedbackVersion.update(version => version + 1);
  }

  private handPoint(degrees: number, length: number): { x: number; y: number } {
    const radians = degrees * Math.PI / 180;
    return { x: 100 + Math.sin(radians) * length, y: 100 - Math.cos(radians) * length };
  }
}
