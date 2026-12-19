import { Service } from '@angular/core';
import { NumericTemplateId, NumericTemplateQuestion } from '../../core/content.models';
import { Grade } from '../../core/progress.service';
import { formatNudgeSteps, hideAnswer } from '../../core/feedback-reveal';
import { formatOrdinal } from '../../core/format-ordinal';

export interface MathProblem {
  template: NumericTemplateId;
  operands: [number, number, number];
  question: string;
  answer: number;
  hint: string;
  visualHint: string;
  steps: string[];
  nudgeSteps: string[];
  safeHint: string;
  safeVisualHint: string;
}

@Service()
export class MathProblemService {
  generate(grade: Grade, questions: readonly NumericTemplateQuestion[], difficulty = 0, random: () => number = Math.random, templateId?: NumericTemplateId): MathProblem {
    const pick = (min: number, max: number) => min + Math.floor(random() * (max - min + 1));
    const level = Math.max(0, Math.min(3, Math.floor(difficulty) || 0));
    const templates = questions.filter(question => question.grades.includes(grade) && (!templateId || question.id === templateId));
    if (!templates.length) throw new Error(`No math templates for ${grade}`);
    const config = templates[pick(0, templates.length - 1)];
    const template = config.id;
    const params = config.params[grade];
    if (!params) throw new Error(`Missing math parameters for ${grade}`);
    const limit = params.base + Math.min(level, params.maxLevel) * params.step;
    const render = (pattern: string, values: (number | string)[]) => pattern.replace(/\{v(\d+)\}/g, (_, index: string) => String(values[Number(index)] ?? ''));
    const a = pick(1, limit);
    const b = pick(1, limit);
    const result = (question: string, answer: number, hint: string, visualHint: string, steps: string[], operands: [number, number, number] = [a, b, 0]): MathProblem => ({ template, operands, question, answer, hint, visualHint, steps, nudgeSteps: formatNudgeSteps(steps, answer), safeHint: hideAnswer(hint, answer), safeVisualHint: hideAnswer(visualHint, answer) });
    switch (template) {
      case 'count': {
        const count = grade === 'LKG' ? pick(1, Math.min(5, limit)) : pick(1, 10);
        return result(render(config.question, ['🥭 '.repeat(count)]), count, render(config.hint, []), render(config.visualHint, []), [render(config.steps[0], []), render(config.steps[1], [count])], [count, 0, 0]);
      }
      case 'add': {
        const first = pick(1, grade === 'LKG' ? 3 : 5);
        const second = pick(1, (grade === 'LKG' ? 5 : 10) - first);
        return result(render(config.question, [first, second]), first + second, render(config.hint, []), render(config.visualHint, ['🍎 '.repeat(first), '🍎 '.repeat(second)]), [render(config.steps[0], [first]), render(config.steps[1], [second, first, second, first + second])], [first, second, 0]);
      }
      case 'subtract': {
        const total = grade === 'UKG' ? pick(2, 10) : a + b;
        const taken = grade === 'UKG' ? pick(1, total) : b;
        return result(render(config.question, [total, taken]), total - taken, render(config.hint, []), render(config.visualHint, [total, taken]), [render(config.steps[0], [total]), render(config.steps[1], [taken, total, taken, total - taken])], [total, taken, 0]);
      }
      case 'shopping': return result(render(config.question, [a, b]), a + b, render(config.hint, []), render(config.visualHint, [a, b]), [render(config.steps[0], [a, b]), render(config.steps[1], [a, b, a + b])]);
      case 'cricket': return result(render(config.question, [a, b]), a + b, render(config.hint, []), render(config.visualHint, [a, b]), [render(config.steps[0], [a]), render(config.steps[1], [b, a, b, a + b])]);
      case 'multiply': {
        const groups = pick(2, 5); const each = pick(2, grade === 'Class 2' ? 5 : 8);
        return result(render(config.question, [groups, each]), groups * each, render(config.hint, []), render(config.visualHint, [groups, each]), [render(config.steps[0], [groups, each]), render(config.steps[1], [groups, each, groups * each])], [groups, each, 0]);
      }
      case 'division': {
        const groups = pick(2, 5); const each = pick(2, 8); const total = groups * each;
        return result(render(config.question, [total, groups]), each, render(config.hint, []), render(config.visualHint, [total, groups]), [render(config.steps[0], [total, groups]), render(config.steps[1], [total, groups, each])], [total, groups, 0]);
      }
      case 'two-step': {
        const extra = pick(1, 5); const spent = pick(1, a + extra);
        return result(render(config.question, [a, extra, spent]), a + extra - spent, render(config.hint, []), render(config.visualHint, [a, extra, spent]), [render(config.steps[0], [a, extra, a + extra]), render(config.steps[1], [a + extra, spent, a + extra - spent])], [a, extra, spent]);
      }
      case 'unit-price': {
        const price = pick(2, grade === 'Class 4' ? 10 + level : 15 + level); const count = pick(2, 8 + level); const total = price * count;
        return result(render(config.question, [total, price]), count, render(config.hint, []), render(config.visualHint, [total, price]), [render(config.steps[0], [price]), render(config.steps[1], [total, price, count])], [total, price, 0]);
      }
      case 'double': {
        const smaller = pick(2, grade === 'Class 4' ? 8 + level : 12 + level); const total = smaller * 3;
        return result(render(config.question, [total]), smaller, render(config.hint, []), render(config.visualHint, [total]), [render(config.steps[0], []), render(config.steps[1], [total, smaller]), render(config.steps[2], [smaller])], [total, 3, 0]);
      }
      case 'fraction': {
        const denominator = pick(2, grade === 'Class 4' ? 4 : 5); const part = pick(2, 8 + level); const total = denominator * part;
        return result(render(config.question, [total, denominator === 2 ? 'half' : formatOrdinal(denominator)]), part, render(config.hint, []), render(config.visualHint, [total, denominator]), [render(config.steps[0], [total, denominator]), render(config.steps[1], [total, denominator, part])], [total, denominator, 0]);
      }
      case 'time': {
        const start = pick(1, 5); const duration = pick(1, grade === 'Class 4' ? 3 : 5);
        return result(render(config.question, [start, duration]), start + duration, render(config.hint, []), render(config.visualHint, [start, duration]), [render(config.steps[0], [start]), render(config.steps[1], [duration, start, duration, start + duration]), render(config.steps[2], [start + duration])], [start, duration, 0]);
      }
    }
  }

  generateSequential(grade: Grade, questions: readonly NumericTemplateQuestion[], sequenceIndex: number, difficulty = 0, topicId?: string, random: () => number = Math.random): MathProblem {
    const available = questions.filter(question => question.grades.includes(grade) && (!topicId || question.id === topicId));
    if (!available.length) throw new Error(`No math templates for ${grade}`);
    const position = ((Math.floor(sequenceIndex) % available.length) + available.length) % available.length;
    return this.generate(grade, questions, difficulty, random, available[position].id);
  }
}
