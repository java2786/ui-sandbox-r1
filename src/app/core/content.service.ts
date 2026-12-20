import { HttpClient } from '@angular/common/http';
import { Service, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ClockMasterPack, EnglishCurriculum, FractionsPack, isClockMasterPack, isEnglishCurriculum, isFractionsPack, isPatternTrainPack, isQuestionPack, isShopkeeperPack, isSubjectHubsPack, isWordBuilderPack, PatternTrainPack, QuestionPack, ShopkeeperPack, SubjectHubsPack, WordBuilderPack } from './content.models';
import { GRADES } from './progress.service';

export type PackName = 'phase1-science' | 'phase1-math-templates' | 'english-curriculum' | 'subject-hubs' | 'phase2-shopkeeper' | 'phase2-clock-master' | 'phase2-pattern-train' | 'phase3-word-builder' | 'phase3-fractions';
type ContentPack = QuestionPack | EnglishCurriculum | SubjectHubsPack | ShopkeeperPack | ClockMasterPack | PatternTrainPack | WordBuilderPack | FractionsPack;
@Service()
export class ContentService {
  private readonly http = inject(HttpClient);
  private readonly cache = new Map<PackName, ContentPack>();
  private readonly pending = new Map<PackName, Promise<ContentPack>>();
  private readonly loadingState = signal<ReadonlySet<PackName>>(new Set());
  private readonly errorState = signal<Partial<Record<PackName, string>>>({});
  readonly loading = this.loadingState.asReadonly();
  readonly errors = this.errorState.asReadonly();

  load(name: 'subject-hubs'): Promise<SubjectHubsPack>;
  load(name: 'english-curriculum'): Promise<EnglishCurriculum>;
  load(name: 'phase2-shopkeeper'): Promise<ShopkeeperPack>;
  load(name: 'phase2-clock-master'): Promise<ClockMasterPack>;
  load(name: 'phase2-pattern-train'): Promise<PatternTrainPack>;
  load(name: 'phase3-word-builder'): Promise<WordBuilderPack>;
  load(name: 'phase3-fractions'): Promise<FractionsPack>;
  load(name: 'phase1-science' | 'phase1-math-templates'): Promise<QuestionPack>;
  load(name: PackName): Promise<ContentPack> {
    const cached = this.cache.get(name);
    if (cached) return Promise.resolve(cached);
    const pending = this.pending.get(name);
    if (pending) return pending;
    this.loadingState.update(current => new Set([...current, name]));
    this.errorState.update(current => ({ ...current, [name]: undefined }));
    const request = firstValueFrom(this.http.get<unknown>(`assets/content/${name}.json`)).then(value => {
      if (name === 'subject-hubs') {
        if (!isSubjectHubsPack(value)) throw new Error('Invalid content pack');
      } else if (name === 'english-curriculum') {
        if (!isEnglishCurriculum(value)) throw new Error('Invalid content pack');
      } else if (name === 'phase2-shopkeeper') {
        if (!isShopkeeperPack(value)) throw new Error('Invalid content pack');
      } else if (name === 'phase2-clock-master') {
        if (!isClockMasterPack(value)) throw new Error('Invalid content pack');
      } else if (name === 'phase2-pattern-train') {
        if (!isPatternTrainPack(value)) throw new Error('Invalid content pack');
      } else if (name === 'phase3-word-builder') {
        if (!isWordBuilderPack(value)) throw new Error('Invalid content pack');
      } else if (name === 'phase3-fractions') {
        if (!isFractionsPack(value)) throw new Error('Invalid content pack');
      } else if (!isQuestionPack(value) || value.id !== name || value.questions.some(question => name === 'phase1-science' ? question.type !== 'drag-sort' : question.type !== 'numeric-template') || hasMissingGrades(value)) throw new Error('Invalid content pack');
      this.cache.set(name, value); return value;
    }).catch((error: unknown) => {
      this.errorState.update(current => ({ ...current, [name]: 'Unable to load learning content. Please try again.' }));
      throw error;
    }).finally(() => {
      this.pending.delete(name);
      this.loadingState.update(current => { const next = new Set(current); next.delete(name); return next; });
    });
    this.pending.set(name, request);
    return request;
  }
}
function hasMissingGrades(pack: QuestionPack): boolean {
  return GRADES.some(grade => !pack.questions.some(question => question.grades.includes(grade)));
}
