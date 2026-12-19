import mathData from '../../../../public/assets/content/phase1-math-templates.json';
import { isQuestionPack, NumericTemplateQuestion } from '../../core/content.models';
import { GRADES } from '../../core/progress.service';
import { MathProblemService } from './math-problem.service';
import { formatNudgeSteps } from '../../core/feedback-reveal';

if (!isQuestionPack(mathData)) throw new Error('Invalid math pack');
const templates = mathData.questions as NumericTemplateQuestion[];

describe('MathProblemService', () => {
  const service = new MathProblemService();

  for (const grade of GRADES) {
    it(`generates complete, exact non-negative integer problems for ${grade}`, () => {
      // Sweep the random range, including both ends, so each template and parameter range is exercised.
      for (let i = 0; i < 1000; i++) {
        const problem = service.generate(grade, templates, i % 4, () => i / 1000);
        expect(Number.isSafeInteger(problem.answer)).toBe(true);
        expect(problem.answer).toBeGreaterThanOrEqual(0);
        expect(problem.question.trim()).not.toBe('');
        expect(problem.hint.trim()).not.toBe('');
        expect(problem.visualHint.trim()).not.toBe('');
        expect(problem.steps.length).toBeGreaterThan(0);
        expect(problem.steps.every((step) => step.trim().length > 0)).toBe(true);
        const [a, b, c] = problem.operands;
        switch (problem.template) {
          case 'count': expect(problem.answer).toBe(a); break;
          case 'add': case 'shopping': case 'cricket': expect(problem.answer).toBe(a + b); break;
          case 'subtract': expect(problem.answer).toBe(a - b); break;
          case 'multiply': expect(problem.answer).toBe(a * b); break;
          case 'division': case 'unit-price': expect(problem.answer * b).toBe(a); break;
          case 'double': expect(problem.answer * 3).toBe(a); break;
          case 'fraction': expect(problem.answer * b).toBe(a); break;
          case 'time': expect(problem.answer).toBe(a + b); break;
          case 'two-step': expect(problem.answer).toBe(a + b - c); break;
        }
      }
    });
  }

  it('covers the intended contexts for each grade group', () => {
    for (const grade of GRADES) {
      const coveredTemplates = new Set(Array.from({ length: 100 }, (_, i) => service.generate(grade, templates, 0, () => i / 100).template));
      if (grade === 'LKG' || grade === 'UKG') expect(coveredTemplates.has('count')).toBe(true);
      else if (grade === 'Class 1' || grade === 'Class 2' || grade === 'Class 3') {
        expect(coveredTemplates.has('shopping')).toBe(true); expect(coveredTemplates.has('cricket')).toBe(true);
      } else {
        expect(coveredTemplates.has('unit-price')).toBe(true); expect(coveredTemplates.has('double')).toBe(true);
        expect(coveredTemplates.has('fraction')).toBe(true); expect(coveredTemplates.has('time')).toBe(true);
      }
    }
  });
});

describe('fraction question wording', () => {
  it('uses the correct ordinal for thirds', () => {
    const randomValues = [0.5, 0, 0, 0.4, 0];
    const problem = new MathProblemService().generate('Class 4', templates, 0, () => randomValues.shift() ?? 0);
    expect(problem.template).toBe('fraction');
    expect(problem.question).toContain('one 3rd');
    expect(problem.question).not.toContain('3th');
  });
});

describe('math pack parameters', () => {
  it('uses the loaded grade range when generating a problem', () => {
    const shopping = templates.find(template => template.id === 'shopping')!;
    const configured = { ...shopping, params: { ...shopping.params, 'Class 1': { base: 3, step: 0, maxLevel: 0 } } };
    const problem = new MathProblemService().generate('Class 1', [configured], 0, () => 0.99);
    expect(problem.operands.slice(0, 2)).toEqual([3, 3]);
    expect(problem.answer).toBe(6);
  });
});

describe('sequential math delivery', () => {
  const service = new MathProblemService();
  it('cycles through the selected grade templates in pack order', () => {
    const classOne = templates.filter(question => question.grades.includes('Class 1'));
    const sequence = Array.from({ length: classOne.length + 1 }, (_, index) => service.generateSequential('Class 1', templates, index, 0, undefined, () => 0).template);
    expect(sequence.slice(0, classOne.length)).toEqual(classOne.map(question => question.id));
    expect(sequence.at(-1)).toBe(classOne[0].id);
  });
  it('keeps every generated question on an explicitly selected topic', () => {
    const sequence = Array.from({ length: 4 }, (_, index) => service.generateSequential('Class 1', templates, index, 0, 'cricket', () => 0));
    expect(sequence.every(problem => problem.template === 'cricket')).toBe(true);
    expect(() => service.generateSequential('LKG', templates, 0, 0, 'cricket')).toThrow('No math templates for LKG');
  });
});

describe('spoiler-free nudges', () => {
  it('removes final results, including cricket runs and currency', () => {
    expect(formatNudgeSteps(['Add 6 more: 5 + 6 = 11 runs.'], 11)).toEqual(['Add 6 more: 5 + 6']);
    expect(formatNudgeSteps(['After spending, 12 − 4 = ₹8.', 'There are 8 left.'], 8)).toEqual(['After spending, 12 − 4']);
  });
  it('never includes the standalone answer in generated nudges or safe hints', () => {
    const service = new MathProblemService();
    for (const grade of GRADES) for (let i = 0; i < 200; i++) {
      const problem = service.generate(grade, templates, i % 4, () => i / 200);
      const answer = new RegExp(`(?<!\\d)${problem.answer}(?!\\d)`);
      expect(problem.nudgeSteps.join(' ')).not.toMatch(answer);
      expect(problem.safeHint).not.toMatch(answer);
      expect(problem.safeVisualHint).not.toMatch(answer);
    }
  });
});
