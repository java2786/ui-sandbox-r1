import { formatNudgeSteps, hideAnswer } from './feedback-reveal';

describe('shared spoiler-free hints', () => {
  it('removes computed results and masks standalone answers', () => {
    expect(formatNudgeSteps(['Add 6 more: 5 + 6 = 11 runs.', 'There are 11 runs.'], 11)).toEqual(['Add 6 more: 5 + 6']);
    expect(hideAnswer('11 and 111', 11)).toBe('? and 111');
    expect(formatNudgeSteps(['Answer: 8'], 8)[0]).not.toContain('8');
  });
});
