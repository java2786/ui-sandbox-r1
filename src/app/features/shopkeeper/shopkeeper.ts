import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { parseGrade } from '../../core/grade-query';
import { ContentService } from '../../core/content.service';
import { ShopkeeperChallenge, ShopkeeperGradeRound, ShopkeeperPack } from '../../core/content.models';
import { formatReward, ProgressService } from '../../core/progress.service';
import { ReadAloud } from '../../shared/read-aloud/read-aloud';
import { RetryFeedback } from '../../shared/retry-feedback/retry-feedback';
import { calculateShopkeeperTarget, matchesShopkeeperPayment, nextShopkeeperChallenge, ShopkeeperService } from './shopkeeper.service';

@Component({
  selector: 'app-shopkeeper',
  imports: [RetryFeedback, ReadAloud, RouterLink],
  templateUrl: './shopkeeper.html',
  styleUrl: './shopkeeper.scss',
})
export class Shopkeeper {
  protected readonly progress = inject(ProgressService);
  protected readonly content = inject(ContentService);
  private readonly shopkeeper = inject(ShopkeeperService);
  private readonly route = inject(ActivatedRoute);
  private readonly pack = signal<ShopkeeperPack | null>(null);
  protected readonly round = signal<ShopkeeperGradeRound | null>(null);
  protected readonly index = signal(0);
  protected readonly selectedMoney = signal<number[]>([]);
  protected readonly feedback = signal<'idle' | 'incorrect' | 'correct'>('idle');
  protected readonly attemptId = signal(0);
  protected readonly wrongAttempts = signal(0);
  protected readonly answerRevealed = signal(false);
  protected readonly finished = signal(false);
  protected readonly earnedStars = signal(0);
  protected readonly lastReward = signal('');
  protected readonly resetVersion = signal(0);
  protected readonly denominations = computed(() => this.pack()?.denominations ?? []);
  protected readonly challenge = computed(() => this.round()?.challenges[this.index()] ?? null);
  protected readonly trayTotal = computed(() => this.selectedMoney().reduce((sum, amount) => sum + amount, 0));
  protected readonly feedbackKey = computed(() => `${this.progress.selectedGrade()}:${this.round()?.grade ?? ''}:${this.index()}:${this.resetVersion()}`);
  protected readonly solutionText = computed(() => {
    const challenge = this.challenge();
    if (!challenge) return '';
    const target = calculateShopkeeperTarget(challenge);
    return `The correct total is ₹${target}. ${this.denominationsFor(target)}`;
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
      const pack = await this.content.load('phase2-shopkeeper');
      this.pack.set(pack);
      this.beginRound();
    } catch {
      this.pack.set(null); this.round.set(null);
    }
  }

  protected addMoney(amount: number): void {
    if (this.feedback() === 'correct' || !this.denominations().includes(amount)) return;
    this.selectedMoney.update(money => [...money, amount]);
  }

  protected removeMoney(index: number): void {
    this.selectedMoney.update(money => money.filter((_, current) => current !== index));
  }

  protected clearTray(): void {
    if (this.feedback() !== 'correct') this.selectedMoney.set([]);
  }

  protected checkPayment(): void {
    const challenge = this.challenge();
    if (!challenge || this.finished() || this.feedback() === 'correct') return;
    this.attemptId.update(attempt => attempt + 1);
    this.progress.recordAttempt('shopkeeper');
    if (matchesShopkeeperPayment(challenge, this.selectedMoney())) {
      const tries = this.wrongAttempts() + 1;
      const revealed = this.answerRevealed();
      const reward = this.progress.awardForAttempts(10, tries, { answerRevealed: revealed, gameKey: 'shopkeeper', grade: this.progress.selectedGrade(), topic: challenge.id });
      this.lastReward.set(formatReward(reward, tries, revealed));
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
    if (!this.answerRevealed()) this.progress.recordAnswerReveal('shopkeeper');
    this.answerRevealed.set(true);
  }

  protected nextChallenge(): void {
    const round = this.round();
    if (!round || this.feedback() !== 'correct') return;
    const next = nextShopkeeperChallenge(this.index(), round.challenges.length);
    if (next === null) {
      this.finished.set(true);
      return;
    }
    this.index.set(next);
    this.clearChallengeState();
  }

  protected denominationName(amount: number): string {
    return `₹${amount} ${amount < 10 ? 'coin' : 'note'}`;
  }

  private beginRound(): void {
    const pack = this.pack();
    if (!pack) return;
    this.round.set(this.shopkeeper.roundForGrade(pack, this.progress.selectedGrade()));
    this.index.set(0); this.earnedStars.set(0); this.finished.set(false); this.clearChallengeState();
  }

  private clearSession(): void {
    this.round.set(null); this.index.set(0); this.earnedStars.set(0); this.finished.set(false); this.clearChallengeState();
  }

  private clearChallengeState(): void {
    this.selectedMoney.set([]); this.feedback.set('idle'); this.attemptId.set(0); this.wrongAttempts.set(0); this.answerRevealed.set(false); this.lastReward.set(''); this.resetVersion.update(version => version + 1);
  }

  private denominationsFor(amount: number): string {
    let remaining = amount;
    const pieces: string[] = [];
    for (const denomination of [...this.denominations()].sort((a, b) => b - a)) {
      const count = Math.floor(remaining / denomination);
      if (count) { pieces.push(`${count} × ${this.denominationName(denomination)}`); remaining -= count * denomination; }
    }
    return pieces.length ? `One way to make it: ${pieces.join(', ')}.` : '';
  }
}
