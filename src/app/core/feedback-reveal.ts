export type FeedbackMode = 'idle' | 'correct' | 'incorrect';
export interface FeedbackRevealModel { mode: FeedbackMode; nudge: string; solution: string | readonly string[]; }

/** Masks a numeric answer without replacing it inside larger numbers. */
export function hideAnswer(text: string, answer: number): string {
  return text.replace(new RegExp(`(?<!\\d)${answer}(?!\\d)`, 'g'), '?');
}

/** Strip computed results and omit steps that still contain the answer. */
export function formatNudgeSteps(steps: readonly string[], answer: number): string[] {
  const nudges = steps.map(step => hideAnswer(step.split('=')[0].trim(), answer))
    .filter(step => step && !step.includes('?'));
  return nudges.length ? nudges : ['Look at the numbers in the story and try the operation one step at a time.'];
}
