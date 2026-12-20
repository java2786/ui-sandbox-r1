import { ActivityLogEntry, MODULE_KEYS, ModuleKey, ModuleMetrics, ProgressService } from './progress.service';
import { calculateBadges, calculateParentProgressSummary, calculateSmartScore, calculateSmartScores, normalizeModuleMetrics } from './mastery';

const emptyMetrics = (): ModuleMetrics => ({ attempts: 0, completed: 0, firstTry: 0, secondTry: 0, multiTry: 0, revealedCompletions: 0, answerReveals: 0, starsEarned: 0 });
const allMetrics = (): Record<ModuleKey, ModuleMetrics> => Object.fromEntries(MODULE_KEYS.map(key => [key, emptyMetrics()])) as Record<ModuleKey, ModuleMetrics>;

describe('Smart mastery calculations', () => {
  it('returns safe empty and legacy-save values without NaN', () => {
    expect(normalizeModuleMetrics(undefined)).toEqual(emptyMetrics());
    expect(normalizeModuleMetrics({ attempts: 2, completed: 1, firstTry: 1, answerReveals: 0 })).toMatchObject({ attempts: 2, completed: 1, firstTry: 1, secondTry: 0, multiTry: 0, starsEarned: 0 });
    expect(calculateSmartScore(emptyMetrics())).toBe(0);
    expect(calculateSmartScore({ ...emptyMetrics(), attempts: 3 })).toBe(0);
  });

  it('migrates a legacy localStorage save with missing module fields and new modules', () => {
    localStorage.setItem('kids-learn-play-progress', JSON.stringify({ selectedGrade: 'UKG', stars: 32, modules: { 'math-quest': { attempts: 2, completed: 1, firstTry: 1 } } }));
    const restored = new ProgressService();
    expect(restored.stars()).toBe(32);
    expect(restored.moduleMetrics()['math-quest']).toMatchObject({ attempts: 2, completed: 1, firstTry: 1, answerReveals: 0 });
    expect(restored.moduleMetrics().fractions).toEqual(emptyMetrics());
    localStorage.removeItem('kids-learn-play-progress');
  });

  it('clamps SmartScore to 0–100 and includes completion and reveal signals', () => {
    expect(calculateSmartScore({ attempts: 4, completed: 4, firstTry: 4, answerReveals: 0 })).toBe(100);
    expect(calculateSmartScore({ attempts: 5, completed: 5, firstTry: 9, answerReveals: 0 })).toBe(100);
    expect(calculateSmartScore({ attempts: 4, completed: 2, firstTry: 0, answerReveals: 4 })).toBeGreaterThanOrEqual(0);
    expect(calculateSmartScore({ attempts: 4, completed: 2, firstTry: 0, answerReveals: 4 })).toBeLessThanOrEqual(100);
  });

  it('summarizes total attempts and first-try accuracy, with a stable alphabetical weakest-topic tie-break', () => {
    const metrics = allMetrics();
    metrics['math-quest'] = { ...emptyMetrics(), attempts: 4, completed: 2, firstTry: 1 };
    const log: ActivityLogEntry[] = [
      { gameKey: 'math-quest', grade: 'Class 2', topic: 'Zoo birds', attempts: 2, answerRevealed: false, starsEarned: 6 },
      { gameKey: 'math-quest', grade: 'Class 2', topic: 'Apple sums', attempts: 2, answerRevealed: false, starsEarned: 6 },
    ];
    const summary = calculateParentProgressSummary(metrics, log);
    expect(summary.totalAttempts).toBe(4);
    expect(summary.accuracyPercent).toBe(50);
    expect(summary.weakestTopic).toMatchObject({ topic: 'Apple sums', score: 28, completions: 1 });
    expect(calculateParentProgressSummary(allMetrics(), []).weakestTopic).toBeNull();
  });

  it('projects every module into a read-only score view', () => {
    const metrics = allMetrics(); metrics.fractions = { ...emptyMetrics(), attempts: 1, completed: 1, firstTry: 1 };
    const scores = calculateSmartScores(metrics, MODULE_KEYS);
    expect(scores).toHaveLength(MODULE_KEYS.length);
    expect(scores.find(item => item.key === 'fractions')).toEqual({ key: 'fractions', score: 100, hasActivity: true });
    expect(scores.find(item => item.key === 'english')).toMatchObject({ score: 0, hasActivity: false });
  });
});

describe('Progress-derived badge shelf', () => {
  it('unlocks module and star badges only at their persisted thresholds', () => {
    const metrics = allMetrics(); metrics['science-lab'] = { ...emptyMetrics(), completed: 4 };
    const nearly = calculateBadges(metrics, 49);
    expect(nearly.find(badge => badge.id === 'science-detective')?.earned).toBe(false);
    expect(nearly.find(badge => badge.id === '50-star-explorer')?.earned).toBe(false);
    metrics['science-lab'].completed = 5;
    const earned = calculateBadges(metrics, 100);
    expect(earned.find(badge => badge.id === 'science-detective')?.earned).toBe(true);
    expect(earned.find(badge => badge.id === '50-star-explorer')?.earned).toBe(true);
    expect(earned.find(badge => badge.id === '100-star-champion')?.earned).toBe(true);
    expect(earned.find(badge => badge.id === 'biscuit-counter')?.earned).toBe(false);
  });
});
