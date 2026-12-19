import curriculum from '../../../../public/assets/content/english-curriculum.json';
import { isEnglishCurriculum } from '../../core/content.models';
import { GRADES } from '../../core/progress.service';
import { EnglishService } from './english.service';

describe('English curriculum and answer logic', () => {
  it('validates all seven grade bands and activity types', () => {
    expect(isEnglishCurriculum(curriculum)).toBe(true);
    if (!isEnglishCurriculum(curriculum)) throw new Error('Invalid curriculum');
    expect(curriculum.grades.map(b => b.grade)).toEqual(GRADES);
    for (const band of curriculum.grades) {
      expect(band.activities.map(a => a.type)).toEqual(['mcq', 'sort', 'tile-build']);
      expect(band.includes.length).toBeGreaterThan(0);
      for (const activity of band.activities) {
        expect(activity.nudge.trim()).toBeTruthy();
        expect(activity.explanation.trim()).toBeTruthy();
      }
    }
  });
  it('rejects broken references, duplicate grades and malformed tiles', () => {
    const bad = structuredClone(curriculum);
    const lkg = bad.grades.find(band => band.grade === 'LKG')!;
    const mcq = lkg.activities.find(activity => activity.type === 'mcq');
    if (mcq?.type !== 'mcq') throw new Error('Missing LKG MCQ fixture');
    mcq.answer = 'missing';
    expect(isEnglishCurriculum(bad)).toBe(false);
    const duplicate = structuredClone(curriculum); duplicate.grades.find(band => band.grade === 'UKG')!.grade = 'LKG';
    expect(isEnglishCurriculum(duplicate)).toBe(false);
    const tiles = structuredClone(curriculum);
    const tileActivity = tiles.grades.find(band => band.grade === 'LKG')!.activities.find(activity => activity.type === 'tile-build');
    if (tileActivity?.type !== 'tile-build') throw new Error('Missing LKG tile fixture');
    tileActivity.answer = ['missing'];
    expect(isEnglishCurriculum(tiles)).toBe(false);
  });
  it('checks choices, buckets and tile order without changing the activity', () => {
    if (!isEnglishCurriculum(curriculum)) throw new Error('Invalid curriculum');
    const service = new EnglishService();
    for (const band of curriculum.grades) for (const activity of band.activities) {
      if (activity.type === 'tile-build') {
        const remaining = activity.tiles.map((_, index) => index);
        const answer = activity.answer.map(tile => { const at = remaining.findIndex(index => activity.tiles[index] === tile); return remaining.splice(at, 1)[0]; });
        expect(service.matches(activity, answer)).toBe(true);
        expect(service.matches(activity, [...answer, answer[0]])).toBe(false);
        expect(service.matches(activity, answer.slice(1))).toBe(false);
      } else {
        expect(service.matches(activity, activity.answer)).toBe(true);
        expect(service.matches(activity, 'invalid')).toBe(false);
      }
      expect(service.solution(activity).join(' ')).toContain(activity.explanation);
      expect(activity.nudge).not.toContain(activity.type === 'tile-build' ? activity.answer.join(activity.separator) : activity.answer);
    }
  });
});
