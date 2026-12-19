import hubs from '../../../public/assets/content/subject-hubs.json';
import math from '../../../public/assets/content/phase1-math-templates.json';
import science from '../../../public/assets/content/phase1-science.json';
import { isSubjectHubsPack } from './content.models';

describe('subject hub metadata', () => {
  it('has valid subjects, grades and topics supported by the game packs', () => {
    expect(isSubjectHubsPack(hubs)).toBe(true);
    if (!isSubjectHubsPack(hubs)) throw new Error('Invalid hubs');
    for (const subject of hubs.subjects) for (const band of subject.bands) for (const topic of band.topics) {
      if (subject.id === 'math') expect(math.questions.some(q => q.id === topic.id && q.grades.includes(band.grade))).toBe(true);
      if (subject.id === 'science') expect(science.questions.some(q => q.id === topic.id && q.grades.includes(band.grade))).toBe(true);
      if (subject.id === 'logic') expect(['3', '4', '6']).toContain(topic.id);
    }
  });
  it('rejects duplicate grades and invalid subject metadata', () => {
    const bad = structuredClone(hubs);
    const mathSubject = bad.subjects.find(subject => subject.id === 'math')!;
    const ukgBand = mathSubject.bands.find(band => band.grade === 'UKG')!;
    ukgBand.grade = mathSubject.bands.find(band => band.grade === 'LKG')!.grade;
    expect(isSubjectHubsPack(bad)).toBe(false);
    const missing = structuredClone(hubs);
    missing.subjects.find(subject => subject.id === 'math')!.bands.find(band => band.grade === 'LKG')!.topics = [];
    expect(isSubjectHubsPack(missing)).toBe(false);
  });
});
