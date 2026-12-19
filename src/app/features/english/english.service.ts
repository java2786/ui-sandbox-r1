import { Service } from '@angular/core';
import { EnglishActivity } from '../../core/content.models';
import { Grade } from '../../core/progress.service';

export function gradeSlug(grade: Grade): string { return grade.toLowerCase().replace(' ', '-'); }
@Service()
export class EnglishService {
  matches(activity: EnglishActivity, selection: string | readonly number[]): boolean {
    if (activity.type !== 'tile-build') return typeof selection === 'string' && selection === activity.answer;
    if (!Array.isArray(selection) || selection.length !== activity.answer.length || new Set(selection).size !== selection.length) return false;
    return selection.every((index, position) => Number.isInteger(index) && index >= 0 && index < activity.tiles.length && activity.tiles[index] === activity.answer[position]);
  }
  solution(activity: EnglishActivity): string[] {
    const answer = activity.type === 'tile-build' ? activity.answer.join(activity.separator) : activity.answer;
    return [`Answer: ${answer}`, activity.explanation];
  }
}
