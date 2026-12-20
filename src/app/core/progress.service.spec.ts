import { TestBed } from '@angular/core/testing';
import { calculateStarReward, ProgressService } from './progress.service';

const key = 'kids-learn-play-progress';
describe('ProgressService', () => {
  beforeEach(() => { localStorage.clear(); TestBed.configureTestingModule({}); });
  afterEach(() => { localStorage.clear(); });
  it('persists grade, stars and streak and restores them', () => {
    const progress = TestBed.inject(ProgressService);
    progress.selectGrade('Class 5'); progress.awardStars(10); progress.incrementStreak();
    const restored = new ProgressService();
    expect(restored.selectedGrade()).toBe('Class 5');
    expect(restored.stars()).toBe(10);
    expect(restored.streak()).toBe(1);
  });
  it('resets all progress and persists the reset', () => {
    localStorage.setItem(key, JSON.stringify({ selectedGrade: 'UKG', stars: 20, streak: 2, completedBadges: ['star'], gameBestScores: { sudoku: 10 } }));
    const progress = new ProgressService(); progress.resetProgress();
    const restored = new ProgressService();
    expect(restored.selectedGrade()).toBe('LKG'); expect(restored.stars()).toBe(0); expect(restored.streak()).toBe(0);
    expect(restored.completedBadges()).toEqual([]); expect(restored.gameBestScores()).toEqual({});
  });
  it('handles malformed storage and rejects invalid star awards', () => {
    localStorage.setItem(key, '{broken');
    const progress = new ProgressService();
    progress.awardStars(-1); progress.awardStars(1.5); progress.awardStars(NaN);
    expect(progress.stars()).toBe(0); expect(progress.selectedGrade()).toBe('LKG');
  });
});

describe('progress milestones', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());
  it('unlocks and persists both badges at their thresholds and resets them', () => {
    const progress = new ProgressService();
    progress.awardStars(49); expect(progress.completedBadges()).toEqual([]);
    progress.awardStars(1); expect(progress.completedBadges()).toEqual(['Curious Explorer']);
    progress.awardStars(50); expect(new ProgressService().completedBadges()).toEqual(['Curious Explorer', 'Math & Science Star']);
    progress.resetProgress(); expect(new ProgressService().completedBadges()).toEqual([]);
  });
  it('restores milestones for previously saved star totals', () => {
    localStorage.setItem('kids-learn-play-progress', JSON.stringify({ stars: 100 }));
    expect(new ProgressService().completedBadges()).toEqual(['Curious Explorer', 'Math & Science Star']);
  });
});

describe('attempt-based rewards', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());
  it('calculates each tier and the revealed-answer guard', () => {
    expect(calculateStarReward(10, 1)).toBe(10); expect(calculateStarReward(10, 2)).toBe(6); expect(calculateStarReward(10, 3)).toBe(3);
    expect(calculateStarReward(15, 2)).toBe(9); expect(calculateStarReward(15, 3)).toBe(5); expect(calculateStarReward(20, 2)).toBe(12); expect(calculateStarReward(20, 8)).toBe(6);
    expect(calculateStarReward(10, 1, true)).toBe(0); expect(calculateStarReward(0, 3)).toBe(0); expect(calculateStarReward(NaN, 1)).toBe(0);
  });
  it('migrates existing saves, persists counters and resets them', () => {
    localStorage.setItem(key, JSON.stringify({ selectedGrade: 'Class 2', stars: 25, streak: 3, completedBadges: ['old'], gameBestScores: { sudoku: 5 } }));
    const progress = new ProgressService();
    expect([progress.firstTryCount(), progress.secondTryCount(), progress.multiTryCount()]).toEqual([0, 0, 0]);
    expect(progress.awardForAttempts(10, 1, { gameKey: 'math-quest' })).toBe(10);
    expect(progress.awardForAttempts(10, 2)).toBe(6);
    expect(progress.awardForAttempts(10, 4, { answerRevealed: true })).toBe(0);
    const restored = new ProgressService();
    expect([restored.firstTryCount(), restored.secondTryCount(), restored.multiTryCount()]).toEqual([1, 1, 1]);
    expect(restored.stars()).toBe(41); expect(restored.selectedGrade()).toBe('Class 2'); expect(restored.gameBestScores()).toEqual({ sudoku: 5, 'math-quest': 10 });
    restored.resetProgress(); const reset = new ProgressService();
    expect([reset.stars(), reset.firstTryCount(), reset.secondTryCount(), reset.multiTryCount()]).toEqual([0, 0, 0, 0]);
  });
});


describe('revealed answer tracking', () => {
  beforeEach(() => localStorage.clear()); afterEach(() => localStorage.clear());
  it('migrates old saves, persists reveals and resets the count', () => {
    localStorage.setItem(key, JSON.stringify({ stars: 10 }));
    const progress = new ProgressService(); expect(progress.revealedAnswerCount()).toBe(0);
    progress.recordAnswerReveal(); progress.recordAnswerReveal();
    const restored = new ProgressService(); expect(restored.revealedAnswerCount()).toBe(2);
    restored.resetProgress(); expect(new ProgressService().revealedAnswerCount()).toBe(0);
  });
});

describe('per-subject metrics', () => {
  beforeEach(() => localStorage.clear()); afterEach(() => localStorage.clear());
  it('migrates old saves and persists separate attempt, reward and reveal counts', () => {
    localStorage.setItem(key, JSON.stringify({ selectedGrade: 'Class 2', stars: 25, firstTryCount: 2 }));
    const progress = new ProgressService();
    expect(progress.moduleMetrics()['math-quest'].completed).toBe(0);
    progress.recordAttempt('math-quest'); progress.recordAttempt('math-quest');
    progress.awardForAttempts(10, 2, { gameKey: 'math-quest' });
    progress.recordAnswerReveal('english'); progress.recordAttempt('english');
    progress.awardForAttempts(10, 3, { gameKey: 'english', answerRevealed: true });
    const restored = new ProgressService();
    expect(restored.stars()).toBe(31);
    expect(restored.moduleMetrics()['math-quest']).toEqual({ attempts: 2, completed: 1, firstTry: 0, secondTry: 1, multiTry: 0, revealedCompletions: 0, answerReveals: 0, starsEarned: 6 });
    expect(restored.moduleMetrics()['english'].revealedCompletions).toBe(1);
    expect(restored.moduleMetrics()['english'].answerReveals).toBe(1);
    expect(restored.moduleMetrics()['english'].starsEarned).toBe(0);
    restored.resetProgress(); expect(new ProgressService().moduleMetrics()['math-quest'].attempts).toBe(0);
  });
  it('defaults malformed subject values without losing existing stars', () => {
    localStorage.setItem(key, JSON.stringify({ stars: 11, modules: { sudoku: { attempts: -1, completed: 'bad', starsEarned: 4 } } }));
    const progress = new ProgressService();
    expect(progress.stars()).toBe(11); expect(progress.moduleMetrics().sudoku.attempts).toBe(0);
    expect(progress.moduleMetrics().sudoku.completed).toBe(0); expect(progress.moduleMetrics().sudoku.starsEarned).toBe(4);
  });
  it.each(['science-lab', 'sudoku'] as const)('records independent attempts and completions for %s', gameKey => {
    const progress = new ProgressService();
    progress.recordAttempt(gameKey); progress.awardForAttempts(20, 1, { gameKey });
    expect(progress.moduleMetrics()[gameKey]).toMatchObject({ attempts: 1, completed: 1, firstTry: 1, starsEarned: 20 });
    expect(progress.moduleMetrics()[gameKey === 'sudoku' ? 'science-lab' : 'sudoku'].completed).toBe(0);
  });
  it('persists Shopkeeper metrics and grade, topic, attempts, and reveal state for Parents', () => {
    const progress = new ProgressService();
    progress.selectGrade('Class 4');
    progress.recordAttempt('shopkeeper'); progress.recordAttempt('shopkeeper');
    progress.recordAnswerReveal('shopkeeper');
    progress.awardForAttempts(10, 2, { gameKey: 'shopkeeper', grade: 'Class 4', topic: 'class4-change-bill', answerRevealed: true });
    const restored = new ProgressService();
    expect(restored.moduleMetrics().shopkeeper).toMatchObject({ attempts: 2, completed: 1, revealedCompletions: 1, answerReveals: 1, starsEarned: 0 });
    expect(restored.activityLog()).toContainEqual({ gameKey: 'shopkeeper', grade: 'Class 4', topic: 'class4-change-bill', attempts: 2, answerRevealed: true, starsEarned: 0 });
    restored.resetProgress();
    expect(new ProgressService().activityLog()).toEqual([]);
  });
  it('records Word Builder attempts, reveal, reward, grade and topic for Parents', () => {
    const progress = new ProgressService();
    progress.selectGrade('Class 2');
    progress.recordAttempt('word-builder');
    progress.recordAnswerReveal('word-builder');
    expect(progress.awardForAttempts(10, 1, { gameKey: 'word-builder', grade: 'Class 2', topic: 'class2-large-synonym', answerRevealed: true })).toBe(0);
    const restored = new ProgressService();
    expect(restored.moduleMetrics()['word-builder']).toMatchObject({ attempts: 1, completed: 1, revealedCompletions: 1, answerReveals: 1, starsEarned: 0 });
    expect(restored.activityLog()).toContainEqual({ gameKey: 'word-builder', grade: 'Class 2', topic: 'class2-large-synonym', attempts: 1, answerRevealed: true, starsEarned: 0 });
    restored.resetProgress();
    expect(new ProgressService().moduleMetrics()['word-builder'].completed).toBe(0);
  });
});
