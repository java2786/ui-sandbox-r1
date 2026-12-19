import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProgressService } from '../../core/progress.service';
import { buildParentAnalytics } from './parents-analytics';

@Component({ selector: 'app-parents', imports: [RouterLink], templateUrl: './parents.html', styleUrl: './parents.scss' })
export class Parents {
  protected readonly progress = inject(ProgressService);
  protected readonly analytics = computed(() => buildParentAnalytics(this.progress.moduleMetrics()));
  protected reset(): void { if (window.confirm('Reset all stars, streak, grade, badges, and best scores?')) this.progress.resetProgress(); }
}
