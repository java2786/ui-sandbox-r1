import type { PatternRule } from './content.models';

function numericSequence(values: readonly string[]): number[] | null {
  const numbers = values.map(Number);
  return numbers.every(value => Number.isSafeInteger(value)) ? numbers : null;
}

function followsNumberSteps(values: readonly number[], nextStep: (index: number) => number): boolean {
  return values.slice(1).every((value, index) => value - values[index] === nextStep(index));
}

export function verifyCompletedPattern(sequence: readonly (string | null)[], missingIndex: number, answer: string, rule: PatternRule): boolean {
  if (!Number.isSafeInteger(missingIndex) || missingIndex < 0 || missingIndex >= sequence.length || sequence.filter(carriage => carriage === null).length !== 1) return false;
  const values = sequence.map((carriage, index) => index === missingIndex ? answer : carriage ?? '');
  if (values.some(value => !value.trim())) return false;
  if (rule.kind === 'repeat') return rule.period > 0 && rule.period < values.length && values.slice(rule.period).every((value, index) => value === values[index]);

  const numbers = numericSequence(values);
  if (!numbers) return false;
  if (rule.kind === 'step') return followsNumberSteps(numbers, () => rule.step);
  if (rule.kind === 'parity') {
    const beginsCorrectly = Math.abs(numbers[0] % 2) === (rule.startParity === 'odd' ? 1 : 0);
    return beginsCorrectly && followsNumberSteps(numbers, () => rule.step);
  }
  if (rule.kind === 'growing-step') return followsNumberSteps(numbers, index => rule.initialStep + index * rule.stepGrowth);
  if (rule.kind === 'alternating-step') return followsNumberSteps(numbers, index => rule.steps[index % rule.steps.length]);
  return numbers.every(value => value >= 0 && value <= 360) && followsNumberSteps(numbers, index => rule.steps[index % rule.steps.length]);
}
