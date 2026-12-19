import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ContentService } from '../../core/content.service';
import { SubjectHub as HubData, SubjectId } from '../../core/content.models';
import { Grade, ProgressService } from '../../core/progress.service';
import { gradeSlug } from '../../features/english/english.service';

@Component({ selector: 'app-subject-hub', imports: [RouterLink], templateUrl: './subject-hub.html', styleUrl: './subject-hub.scss' })
export class SubjectHubComponent {
  protected readonly progress = inject(ProgressService);
  protected readonly content = inject(ContentService);
  private readonly route = inject(ActivatedRoute);
  protected readonly hub = signal<HubData | null>(null);
  protected readonly selectedOnly = signal(true);
  protected readonly visibleBands = computed(() => this.selectedOnly() ? this.hub()?.bands.filter(b => b.grade === this.progress.selectedGrade()) ?? [] : this.hub()?.bands ?? []);
  protected readonly slug = gradeSlug;
  constructor() { void this.load(); }
  protected async load(): Promise<void> {
    try { const pack = await this.content.load('subject-hubs'); this.hub.set(pack.subjects.find(s => s.id === this.route.snapshot.data['subject']) ?? null); }
    catch { this.hub.set(null); }
  }
  protected select(grade: Grade): void { this.progress.selectGrade(grade); }
  protected link(subject: SubjectId, grade: Grade): string { return subject === 'english' ? `/english/${gradeSlug(grade)}` : subject === 'math' ? '/math-quest' : subject === 'logic' ? '/sudoku' : '/science-lab'; }
  protected query(subject: SubjectId, grade: Grade): Record<string, string> {
    return subject === 'english' ? {} : { grade };
  }
}
