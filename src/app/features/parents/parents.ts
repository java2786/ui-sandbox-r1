import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ActivityLogEntry, ModuleKey, ProgressService } from '../../core/progress.service';
import { buildParentAnalytics, MODULE_LABELS } from './parents-analytics';

@Component({ selector: 'app-parents', imports: [RouterLink], templateUrl: './parents.html', styleUrl: './parents.scss' })
export class Parents {
  protected readonly progress = inject(ProgressService);
  protected readonly analytics = computed(() => buildParentAnalytics(this.progress.moduleMetrics()));
  protected readonly recentActivities = computed(() => [...this.progress.activityLog()].reverse().slice(0, 8));
  protected moduleLabel(key: ModuleKey): string { return MODULE_LABELS.find(module => module.key === key)?.label ?? key; }
  protected activitySummary(activity: ActivityLogEntry): string { return `${activity.grade} · ${this.moduleLabel(activity.gameKey)} · ${activity.topic} · ${activity.attempts} attempt${activity.attempts === 1 ? '' : 's'} · ${activity.answerRevealed ? 'answer shown' : 'no answer reveal'} · ${activity.starsEarned} stars`; }
  protected reset(): void { if (window.confirm('Reset all stars, streak, grade, badges, and best scores?')) this.progress.resetProgress(); }
}
