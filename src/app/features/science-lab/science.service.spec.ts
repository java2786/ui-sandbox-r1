import { GRADES } from '../../core/progress.service';
import scienceData from '../../../../public/assets/content/phase1-science.json';
import { isQuestionPack, DragSortQuestion } from '../../core/content.models';
if (!isQuestionPack(scienceData)) throw new Error('Invalid science pack');
const pack = scienceData;
const SCIENCE_ROUNDS = scienceData.questions as DragSortQuestion[];
import { ScienceService } from './science.service';

describe('ScienceService', () => {
  const service = new ScienceService();
  it('filters rounds for every grade', () => {
    expect(GRADES.map(grade => service.roundsForGrade(pack, grade).map(round => round.id))).toEqual([
      ['living'], ['living'], ['living', 'food'], ['living', 'food'], ['states', 'plants'], ['states', 'plants'], ['states', 'plants'],
    ]);
  });
  it('provides the requested number of items for each round', () => {
    expect(SCIENCE_ROUNDS.map(round => [round.id, round.items.length])).toEqual([['living', 8], ['food', 8], ['states', 9], ['plants', 8]]);
  });
  it('matches only the assigned category and explains every item', () => {
    for (const round of SCIENCE_ROUNDS) for (const item of round.items) {
      expect(item.name.trim()).not.toBe('');
      expect(item.explanation.trim()).not.toBe('');
      expect(item.explanation).not.toContain('\n');
      expect(round.categories).toContain(item.category);
      for (const category of round.categories) expect(service.matches(item, category)).toBe(category === item.category);
      expect(service.matches(item, 'Not a category')).toBe(false);
    }
  });
});
