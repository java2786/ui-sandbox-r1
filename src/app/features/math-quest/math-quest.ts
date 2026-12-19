import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { parseGrade } from '../../core/grade-query';
import { ReadAloud } from '../../shared/read-aloud/read-aloud';
import { Component, computed, effect, inject, linkedSignal, signal } from '@angular/core';
import { RetryFeedback } from '../../shared/retry-feedback/retry-feedback';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ContentService } from '../../core/content.service';
import { NumericTemplateId, NumericTemplateQuestion } from '../../core/content.models';
import { formatReward, ProgressService } from '../../core/progress.service';
import { MathProblem, MathProblemService } from './math-problem.service';

@Component({
  selector: 'app-math-quest',
  imports: [ReactiveFormsModule, RetryFeedback, ReadAloud, RouterLink],
  templateUrl: './math-quest.html',
  styleUrl: './math-quest.scss',
})
export class MathQuest {
  protected readonly progress = inject(ProgressService);
  private readonly problems = inject(MathProblemService);
  protected readonly content = inject(ContentService);
  protected readonly problem = signal<MathProblem | null>(null);
  private readonly templates = signal<NumericTemplateQuestion[]>([]);
  private topic: string | null = null;
  private readonly route = inject(ActivatedRoute);
  constructor() {
    let grade = this.progress.selectedGrade(); let version = this.progress.resetVersion();
    effect(() => {
      const nextGrade = this.progress.selectedGrade(), nextVersion = this.progress.resetVersion();
      if (grade !== nextGrade || version !== nextVersion) {
        grade = nextGrade; version = nextVersion;
        this.questionIndex = 0;
        if (this.selectedTopic() && !this.topicIds().includes(this.selectedTopic()!)) this.selectedTopic.set(null);
        this.clearAttempt(); this.correctCount = 0;
        if (this.templates().length) this.problem.set(this.generate());
      }
    });
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe(params => {
      const grade = parseGrade(params.get('grade')); this.topic = params.get('topic');
      if (grade && grade !== this.progress.selectedGrade()) this.progress.selectGrade(grade);
      if (this.templates().length) {
        const requestedTopic = this.topic && this.topicIds().includes(this.topic as NumericTemplateId) ? this.topic as NumericTemplateId : null;
        this.selectedTopic.set(requestedTopic); this.questionIndex = 0;
        this.clearAttempt(); this.problem.set(this.generate());
      }
    });
    void this.load();
  }
  protected async load(): Promise<void> {
    try {
      const pack = await this.content.load('phase1-math-templates');
      this.templates.set(pack.questions.filter((q): q is NumericTemplateQuestion => q.type === 'numeric-template'));
      const requestedTopic = this.topic && this.topicIds().includes(this.topic as NumericTemplateId) ? this.topic as NumericTemplateId : null;
      this.selectedTopic.set(requestedTopic);
      this.problem.set(this.generate());
    } catch { this.problem.set(null); }
  }
  protected readonly answer = new FormControl('', { nonNullable: true });
  protected readonly feedback = signal<'idle' | 'invalid' | 'incorrect' | 'correct'>('idle');
  protected readonly feedbackKey = computed(() => ({ problem: this.problem(), grade: this.progress.selectedGrade() }));
  protected readonly wrongAttempts = linkedSignal(() => { this.feedbackKey(); return 0; });
  protected readonly answerShown = linkedSignal(() => { this.feedbackKey(); return false; });
  protected readonly rewardMessage = signal('');
  protected readonly retryMode = computed(() => { const mode = this.feedback(); return mode === 'invalid' ? 'idle' : mode; });
  protected readonly attemptId = signal(0);
  protected readonly hintVisible = signal(false);
  protected readonly selectedTopic = signal<NumericTemplateId | null>(null);
  protected readonly topicIds = computed(() => [...new Set(this.templates().filter(template => template.grades.includes(this.progress.selectedGrade())).map(template => template.id))]);
  protected readonly digits = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];
  private correctCount = 0;
  private questionIndex = 0;

  protected addDigit(digit: number): void {
    if (this.feedback() !== 'correct' && this.answer.value.length < 6) this.answer.setValue(this.answer.value + digit);
  }
  protected erase(): void { this.answer.setValue(this.answer.value.slice(0, -1)); }
  protected check(): void {
    if (this.feedback() === 'correct') return;
    this.attemptId.update(attempt => attempt + 1);
    const value = this.answer.value.trim();
    if (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value))) { this.feedback.set('invalid'); return; }
    this.progress.recordAttempt('math-quest');
    if (Number(value) === this.problem()?.answer) {
      const tries = this.wrongAttempts() + 1;
      const revealed = this.answerShown();
      const reward = this.progress.awardForAttempts(10, tries, { answerRevealed: revealed, gameKey: 'math-quest' });
      this.rewardMessage.set(`Wonderful work! ⭐ ${formatReward(reward, tries, revealed)}`);
      this.progress.incrementStreak();
      this.correctCount++;
      this.feedback.set('correct');
    } else {
      this.wrongAttempts.update(attempts => attempts + 1);
      this.progress.resetStreak();
      this.hintVisible.set(true);
      this.feedback.set('incorrect');
    }
  }
  private generate(difficulty = 0): MathProblem {
    const grade = this.progress.selectedGrade();
    return this.problems.generateSequential(grade, this.templates(), this.questionIndex, difficulty, this.selectedTopic() ?? undefined);
  }
  protected topicLabel(id: string): string { return id.replaceAll('-', ' ').replace(/\b\w/g, letter => letter.toUpperCase()); }
  protected chooseTopic(topic: NumericTemplateId | null): void {
    this.selectedTopic.set(topic); this.questionIndex = 0; this.clearAttempt();
    if (this.templates().length) this.problem.set(this.generate());
  }
  protected recordReveal(): void { if (!this.answerShown()) this.progress.recordAnswerReveal('math-quest'); this.answerShown.set(true); }
  private clearAttempt(): void { this.attemptId.set(0); this.answer.setValue(''); this.hintVisible.set(false); this.feedback.set('idle'); this.rewardMessage.set(''); }
  protected next(): void {
    if (this.feedback() !== 'correct') return;
    this.questionIndex++;
    this.problem.set(this.generate(Math.floor(this.correctCount / 3)));
    this.clearAttempt();
  }
}
