import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ModuleKey, ProgressService } from '../../core/progress.service';
import { calculateBadges, calculateParentProgressSummary, calculateSmartScores } from '../../core/mastery';

@Component({
  selector: 'app-rewards',
  imports: [RouterLink],
  templateUrl: './rewards.html',
  styleUrl: './rewards.scss',
})
export class Rewards {
  protected readonly progress = inject(ProgressService);
  private readonly moduleKeys: readonly ModuleKey[] = ['math-quest', 'science-lab', 'sudoku', 'english', 'shopkeeper', 'clock-master', 'pattern-train', 'word-builder', 'fractions'];
  protected readonly scores = computed(() => calculateSmartScores(this.progress.moduleMetrics(), this.moduleKeys));
  protected readonly badges = computed(() => calculateBadges(this.progress.moduleMetrics(), this.progress.stars()));
  protected readonly summary = computed(() => calculateParentProgressSummary(this.progress.moduleMetrics(), this.progress.activityLog()));

  protected labelFor(key: ModuleKey): string {
    return ({ 'math-quest': 'Math Quest', 'science-lab': 'Science Sorter', sudoku: 'Mini Sudoku', english: 'English', shopkeeper: 'Shopkeeper Cash', 'clock-master': 'Clock & Time Master', 'pattern-train': 'Pattern & Logic Train', 'word-builder': 'Word & Spelling Builder', fractions: 'Fractions' } satisfies Record<ModuleKey, string>)[key];
  }

  protected practicePath(key: ModuleKey): string {
    return key === 'math-quest' ? '/math-quest' : key === 'science-lab' ? '/science-lab' : key === 'sudoku' ? '/sudoku'
      : key === 'english' ? `/english/${encodeURIComponent(this.progress.selectedGrade())}` : `/${key}`;
  }
}
