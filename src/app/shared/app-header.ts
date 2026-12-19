import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ProgressService } from '../core/progress.service';

@Component({
  selector: 'app-header',
  imports: [RouterLink],
  templateUrl: './app-header.html',
  styleUrl: './app-header.scss',
})
export class AppHeader {
  protected readonly progress = inject(ProgressService);
  private readonly router = inject(Router);
  protected readonly badges = computed(() => this.progress.completedBadges().filter(badge => badge === 'Curious Explorer' || badge === 'Math & Science Star'));
  protected reset(): void {
    if (window.confirm('Reset all stars, streak, grade, badges, and best scores?')) {
      this.progress.resetProgress();
      void this.router.navigateByUrl('/');
    }
  }
}
