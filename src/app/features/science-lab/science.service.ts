import { Service } from '@angular/core';
import { DragSortQuestion, QuestionPack } from '../../core/content.models';
import { Grade } from '../../core/progress.service';

export type ScienceRound = DragSortQuestion;
export type ScienceItem = DragSortQuestion['items'][number];
@Service()
export class ScienceService {
  roundsForGrade(pack: QuestionPack, grade: Grade): ScienceRound[] {
    return pack.questions.filter((question): question is DragSortQuestion => question.type === 'drag-sort' && question.grades.includes(grade));
  }
  matches(item: ScienceItem, category: string): boolean { return item.category === category; }
}
