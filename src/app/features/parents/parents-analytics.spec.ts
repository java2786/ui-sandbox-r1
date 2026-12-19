import { ProgressService } from '../../core/progress.service';
import { buildParentAnalytics } from './parents-analytics';

describe('parent analytics', () => {
  beforeEach(() => localStorage.clear()); afterEach(() => localStorage.clear());
  it('handles an empty history without claiming a strongest subject', () => {
    const result = buildParentAnalytics(new ProgressService().moduleMetrics());
    expect(result.total).toBe(0); expect(result.strongest).toBeNull(); expect(result.revealRate).toBeNull();
    expect(result.subjects.every(s => s.firstTryRate === null)).toBe(true);
  });
  it('uses non-overlapping completion tiers and calculates subject percentages', () => {
    const progress = new ProgressService();
    progress.awardForAttempts(10, 1, { gameKey: 'math-quest' });
    progress.awardForAttempts(10, 2, { gameKey: 'math-quest' });
    progress.awardForAttempts(15, 3, { gameKey: 'science-lab', answerRevealed: true });
    const result = buildParentAnalytics(progress.moduleMetrics());
    expect(result.segments.map(s => s.value)).toEqual([1, 1, 0, 1]);
    expect(result.total).toBe(3); expect(result.revealRate).toBe(33);
    expect(result.strongest?.label).toBe('Math'); expect(result.strongest?.firstTryRate).toBe(50);
    expect(result.needsPractice?.label).toBe('Science'); expect(result.maxStars).toBe(16);
  });
});
