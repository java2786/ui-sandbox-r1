import { ReadAloud } from '../../shared/read-aloud/read-aloud';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ContentService } from '../../core/content.service';
import { EnglishGradeBand } from '../../core/content.models';
import { formatReward, GRADES, Grade, ProgressService } from '../../core/progress.service';
import { RetryFeedback } from '../../shared/retry-feedback/retry-feedback';
import { EnglishService, gradeSlug } from './english.service';

@Component({ selector: 'app-english-practice', imports: [RouterLink, RetryFeedback, ReadAloud], templateUrl: './english-practice.html', styleUrl: './english.scss' })
export class EnglishPractice {
  protected readonly content = inject(ContentService);
  protected readonly progress = inject(ProgressService);
  private readonly english = inject(EnglishService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly bands = signal<EnglishGradeBand[]>([]);
  protected readonly grade = signal<Grade | null>(null);
  protected readonly band = computed(() => this.bands().find(b => b.grade === this.grade()) ?? null);
  protected readonly index = signal(0);
  protected readonly activity = computed(() => this.band()?.activities[this.index()] ?? null);
  protected readonly choice = signal('');
  protected readonly tiles = signal<number[]>([]);
  protected readonly attempts = signal(0);
  protected readonly revealed = signal(false);
  protected readonly feedback = signal<'idle' | 'incorrect' | 'correct'>('idle');
  protected readonly rewardMessage = signal('');
  protected readonly notice = signal('');
  protected readonly completed = signal(false);
  protected readonly resetKey = computed(() => ({ activity: this.activity(), grade: this.grade() }));
  protected readonly solution = computed(() => { const activity = this.activity(); return activity ? this.english.solution(activity) : []; });
  protected readonly builtText = computed(() => { const activity = this.activity(); return activity?.type === 'tile-build' ? this.tiles().map(i => activity.tiles[i]).join(activity.separator) : ''; });
  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe(params => {
      const grade = GRADES.find(value => gradeSlug(value) === params.get('grade')) ?? null;
      this.grade.set(grade); if (grade) this.progress.selectGrade(grade);
      this.index.set(0); this.completed.set(false); this.resetItem();
    });
    let version = this.progress.resetVersion();
    effect(() => {
      const selected = this.progress.selectedGrade(), nextVersion = this.progress.resetVersion();
      if (version !== nextVersion) { version = nextVersion; this.index.set(0); this.completed.set(false); this.resetItem(); return; }
      if (this.grade() && this.grade() !== selected) { this.grade.set(selected); this.index.set(0); this.completed.set(false); this.resetItem(); void this.router.navigate(['/english', gradeSlug(selected)]); }
    });
    void this.load();
  }
  protected async load(): Promise<void> { try { this.bands.set((await this.content.load('english-curriculum')).grades); } catch { this.bands.set([]); } }
  protected choose(value: string): void { if (this.feedback() !== 'correct') { this.choice.set(value); this.notice.set(''); } }
  protected addTile(index: number): void { if (this.feedback() !== 'correct' && !this.tiles().includes(index)) { this.tiles.update(values => [...values, index]); this.notice.set(''); } }
  protected undo(): void { if (this.feedback() !== 'correct') this.tiles.update(values => values.slice(0, -1)); }
  protected check(): void {
    const activity = this.activity(); if (!activity || this.feedback() === 'correct') return;
    const selection = activity.type === 'tile-build' ? this.tiles() : this.choice();
    if (!selection.length) { this.notice.set('Choose an answer first.'); return; }
    this.progress.recordAttempt('english');
    this.attempts.update(n => n + 1); this.notice.set('');
    if (this.english.matches(activity, selection)) {
      const reward = this.progress.awardForAttempts(10, this.attempts(), { answerRevealed: this.revealed(), gameKey: 'english' });
      this.rewardMessage.set(`Wonderful work! ${formatReward(reward, this.attempts(), this.revealed())}`);
      this.progress.incrementStreak(); this.feedback.set('correct');
    } else { this.progress.resetStreak(); this.feedback.set('incorrect'); }
  }
  protected next(): void {
    if (this.feedback() !== 'correct' || !this.band()) return;
    if (this.index() + 1 >= this.band()!.activities.length) this.completed.set(true);
    else { this.index.update(i => i + 1); this.resetItem(); }
  }
  protected recordReveal(): void { if (!this.revealed()) this.progress.recordAnswerReveal('english'); this.revealed.set(true); }
  protected restart(): void { this.index.set(0); this.completed.set(false); this.resetItem(); }
  private resetItem(): void { this.choice.set(''); this.tiles.set([]); this.attempts.set(0); this.revealed.set(false); this.feedback.set('idle'); this.notice.set(''); }
}
