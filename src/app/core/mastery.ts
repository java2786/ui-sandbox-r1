import type { ActivityLogEntry, ModuleKey, ModuleMetrics } from './progress.service';

export interface SmartScoreItem { key: ModuleKey; score: number; hasActivity: boolean; }
export interface TopicMastery { gameKey: ModuleKey; topic: string; score: number; completions: number; }
export interface ParentProgressSummary { totalAttempts: number; accuracyPercent: number; weakestTopic: TopicMastery | null; }
export interface BadgeDefinition { id: string; title: string; icon: string; hint: string; module?: ModuleKey; completions?: number; stars?: number; }
export interface BadgeState extends BadgeDefinition { earned: boolean; }

const count = (value: unknown): number => typeof value === 'number' && Number.isSafeInteger(value) && value > 0 ? value : 0;
const clampPercent = (value: number): number => Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));

/** Safe migration reader for older or partial localStorage module metric records. */
export function normalizeModuleMetrics(value: unknown): ModuleMetrics {
  const source = typeof value === 'object' && value !== null && !Array.isArray(value) ? value as Record<string, unknown> : {};
  return {
    attempts: count(source['attempts']), completed: count(source['completed']), firstTry: count(source['firstTry']),
    secondTry: count(source['secondTry']), multiTry: count(source['multiTry']),
    revealedCompletions: count(source['revealedCompletions']), answerReveals: count(source['answerReveals']), starsEarned: count(source['starsEarned']),
  };
}

/** 60% first-try accuracy, 25% completion per attempt, 15% unrevealed attempts. */
export function calculateSmartScore(metrics: Pick<ModuleMetrics, 'attempts' | 'completed' | 'firstTry' | 'answerReveals'>): number {
  const attempts = count(metrics.attempts); const completed = count(metrics.completed);
  if (attempts === 0 || completed === 0) return 0;
  const firstTryAccuracy = clampPercent(count(metrics.firstTry) / completed * 100) / 100;
  const completionRate = clampPercent(completed / attempts * 100) / 100;
  const unrevealedRate = 1 - clampPercent(count(metrics.answerReveals) / attempts * 100) / 100;
  return Math.round(clampPercent((firstTryAccuracy * 0.6 + completionRate * 0.25 + unrevealedRate * 0.15) * 100));
}

export function calculateSmartScores(metrics: Record<ModuleKey, ModuleMetrics>, keys: readonly ModuleKey[]): SmartScoreItem[] {
  return keys.map(key => ({ key, score: calculateSmartScore(metrics[key]), hasActivity: count(metrics[key]?.attempts) > 0 }));
}

export function calculateParentProgressSummary(metrics: Record<ModuleKey, ModuleMetrics>, activityLog: readonly ActivityLogEntry[]): ParentProgressSummary {
  const totalAttempts = Object.values(metrics).reduce((total, item) => total + count(item.attempts), 0);
  const totals = Object.values(metrics).reduce((result, item) => ({ completed: result.completed + count(item.completed), firstTry: result.firstTry + count(item.firstTry) }), { completed: 0, firstTry: 0 });
  const topics = new Map<string, { gameKey: ModuleKey; topic: string; attempts: number; completed: number; firstTry: number; answerReveals: number }>();
  for (const entry of activityLog) {
    const mapKey = `${entry.gameKey}\u0000${entry.topic}`;
    const topic = topics.get(mapKey) ?? { gameKey: entry.gameKey, topic: entry.topic, attempts: 0, completed: 0, firstTry: 0, answerReveals: 0 };
    topic.attempts += count(entry.attempts); topic.completed += 1;
    if (entry.attempts <= 1 && !entry.answerRevealed) topic.firstTry += 1;
    if (entry.answerRevealed) topic.answerReveals += 1;
    topics.set(mapKey, topic);
  }
  const weakestTopic = [...topics.values()].map(topic => ({ ...topic, score: calculateSmartScore(topic) }))
    .sort((a, b) => a.score - b.score || a.topic.localeCompare(b.topic) || a.gameKey.localeCompare(b.gameKey))[0] ?? null;
  return { totalAttempts, accuracyPercent: totals.completed ? Math.round(clampPercent(totals.firstTry / totals.completed * 100)) : 0,
    weakestTopic: weakestTopic ? { gameKey: weakestTopic.gameKey, topic: weakestTopic.topic, score: weakestTopic.score, completions: weakestTopic.completed } : null };
}

export const BADGE_DEFINITIONS: readonly BadgeDefinition[] = [
  { id: 'biscuit-counter', title: 'Biscuit Counter', icon: '🍪', hint: 'Complete 5 Shopkeeper Cash challenges.', module: 'shopkeeper', completions: 5 },
  { id: 'sudoku-ninja', title: 'Sudoku Ninja', icon: '🧩', hint: 'Complete 5 Mini Sudoku puzzles.', module: 'sudoku', completions: 5 },
  { id: 'science-detective', title: 'Science Detective', icon: '🔎', hint: 'Complete 5 Science Sorter rounds.', module: 'science-lab', completions: 5 },
  { id: 'word-wizard', title: 'Word Wizard', icon: '🔤', hint: 'Complete 5 Word Builder challenges.', module: 'word-builder', completions: 5 },
  { id: 'fraction-explorer', title: 'Fraction Explorer', icon: '🥧', hint: 'Complete 5 Fractions challenges.', module: 'fractions', completions: 5 },
  { id: 'time-keeper', title: 'Time Keeper', icon: '⏰', hint: 'Complete 5 Clock & Time challenges.', module: 'clock-master', completions: 5 },
  { id: 'pattern-pro', title: 'Pattern Pro', icon: '🚂', hint: 'Complete 5 Pattern Train challenges.', module: 'pattern-train', completions: 5 },
  { id: '50-star-explorer', title: '50-Star Explorer', icon: '⭐', hint: 'Earn 50 stars across your adventures.', stars: 50 },
  { id: '100-star-champion', title: '100-Star Champion', icon: '🏆', hint: 'Earn 100 stars across your adventures.', stars: 100 },
];

/** Badge states are derived from saved telemetry and stars; no badge state is written separately. */
export function calculateBadges(metrics: Record<ModuleKey, ModuleMetrics>, stars: number): BadgeState[] {
  return BADGE_DEFINITIONS.map(badge => ({ ...badge, earned: badge.stars !== undefined ? count(stars) >= badge.stars : badge.module !== undefined && count(metrics[badge.module]?.completed) >= (badge.completions ?? Number.MAX_SAFE_INTEGER) }));
}
