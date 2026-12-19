import science from '../../../public/assets/content/phase1-science.json';
import math from '../../../public/assets/content/phase1-math-templates.json';
import { isQuestionPack } from './content.models';

describe('content pack validation', () => {
  it('accepts both shipped packs and rejects invalid data', () => {
    expect(isQuestionPack(science)).toBe(true); expect(isQuestionPack(math)).toBe(true);
    expect(isQuestionPack(null)).toBe(false); expect(isQuestionPack({ ...science, version: 2 })).toBe(false);
    const scienceQuestion = science.questions.find(question => question.type === 'drag-sort')!;
    const mathQuestion = math.questions.find(question => question.type === 'numeric-template')!;
    expect(isQuestionPack({ ...science, questions: [{ ...scienceQuestion, items: [{ name: 'cat', icon: 'x', category: 'bad', explanation: 'x' }] }] })).toBe(false);
    expect(isQuestionPack({ ...math, questions: [{ ...mathQuestion, params: {} }] })).toBe(false);
  });
  it('supports match and slot interactions and rejects broken references', () => {
    const pack = { version: 1, id: 'future', questions: [
      { id: 'match', type: 'drag-match', grades: ['LKG'], prompt: 'Match', pairs: [{ left: 'A', right: 'B' }] },
      { id: 'slots', type: 'drag-drop-slots', grades: ['LKG'], prompt: 'Place', options: [{ id: 'a', label: 'A' }], slots: [{ id: 's', label: 'Slot', answerId: 'a' }] },
    ] };
    expect(isQuestionPack(pack)).toBe(true);
    const slotQuestion = pack.questions.find(question => question.type === 'drag-drop-slots');
    if (slotQuestion?.type !== 'drag-drop-slots') throw new Error('Missing slot question fixture');
    if (!slotQuestion.slots) throw new Error('Missing slots in fixture');
    slotQuestion.slots[0].answerId = 'missing';
    expect(isQuestionPack(pack)).toBe(false);
  });
});
