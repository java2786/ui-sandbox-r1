import { Service, computed, signal } from '@angular/core';
import { formatOrdinal } from './format-ordinal';

export const GRADES = ['LKG', 'UKG', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5'] as const;
export type Grade = (typeof GRADES)[number];

export const MODULE_KEYS = ['math-quest', 'science-lab', 'sudoku', 'english', 'shopkeeper', 'clock-master', 'pattern-train'] as const;
export type ModuleKey = (typeof MODULE_KEYS)[number];
export interface ModuleMetrics { attempts: number; completed: number; firstTry: number; secondTry: number; multiTry: number; revealedCompletions: number; answerReveals: number; starsEarned: number; }
export interface ActivityLogEntry { gameKey: ModuleKey; grade: Grade; topic: string; attempts: number; answerRevealed: boolean; starsEarned: number; }
const emptyMetrics = (): ModuleMetrics => ({ attempts: 0, completed: 0, firstTry: 0, secondTry: 0, multiTry: 0, revealedCompletions: 0, answerReveals: 0, starsEarned: 0 });
const emptyModules = (): Record<ModuleKey, ModuleMetrics> => Object.fromEntries(MODULE_KEYS.map(key => [key, emptyMetrics()])) as Record<ModuleKey, ModuleMetrics>;

interface Progress {
  selectedGrade: Grade;
  stars: number;
  streak: number;
  firstTryCount: number;
  secondTryCount: number;
  multiTryCount: number;
  revealedAnswerCount: number;
  modules: Record<ModuleKey, ModuleMetrics>;
  activityLog: ActivityLogEntry[];
  completedBadges: string[];
  gameBestScores: Record<string, number>;
}

const STORAGE_KEY = 'kids-learn-play-progress';
const defaults = (): Progress => ({ selectedGrade: 'LKG', stars: 0, streak: 0, firstTryCount: 0, secondTryCount: 0, multiTryCount: 0, revealedAnswerCount: 0, modules: emptyModules(), activityLog: [], completedBadges: [], gameBestScores: {} });
const milestoneBadges = (stars: number): string[] => [
  ...(stars >= 50 ? ['Curious Explorer'] : []),
  ...(stars >= 100 ? ['Math & Science Star'] : []),
];
const isCount = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;

/** Return the reward for a completed item; attempts includes the successful try. */
export function calculateStarReward(baseStars: number, attempts: number, answerRevealed = false): number {
  if (!isCount(baseStars) || baseStars === 0 || !isCount(attempts) || answerRevealed) return 0;
  if (attempts <= 1) return baseStars;
  if (attempts === 2) return Math.round(baseStars * 0.6);
  return Math.max(1, Math.round(baseStars * 0.3));
}

export function formatReward(stars: number, attempts: number, answerRevealed = false): string {
  if (answerRevealed) return '+0 stars (answer shown)';
  return `+${stars} stars (${attempts <= 1 ? formatOrdinal(1) : attempts === 2 ? formatOrdinal(2) : formatOrdinal(3) + '+'} try${attempts <= 1 ? '!' : ''})`;
}

function readProgress(): Progress {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return defaults();
    const data = raw as Record<string, unknown>;
    const scores = data['gameBestScores'];
    const modules = emptyModules();
    if (data['modules'] && typeof data['modules'] === 'object' && !Array.isArray(data['modules'])) {
      const stored = data['modules'] as Record<string, unknown>;
      for (const key of MODULE_KEYS) {
        const entry = stored[key];
        if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
        const raw = entry as Record<string, unknown>;
        for (const field of Object.keys(modules[key]) as (keyof ModuleMetrics)[]) modules[key][field] = isCount(raw[field]) ? raw[field] : 0;
      }
    }
    const activityLog = Array.isArray(data['activityLog']) ? data['activityLog'].filter((entry): entry is ActivityLogEntry => {
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return false;
      const item = entry as Record<string, unknown>;
      return MODULE_KEYS.includes(item['gameKey'] as ModuleKey) && GRADES.includes(item['grade'] as Grade) && typeof item['topic'] === 'string' && item['topic'].trim().length > 0 && isCount(item['attempts']) && typeof item['answerRevealed'] === 'boolean' && isCount(item['starsEarned']);
    }).slice(-100) : [];
    return {
      modules,
      activityLog,
      selectedGrade: GRADES.find((grade) => grade === data['selectedGrade']) ?? 'LKG',
      stars: isCount(data['stars']) ? data['stars'] : 0,
      streak: isCount(data['streak']) ? data['streak'] : 0,
      firstTryCount: isCount(data['firstTryCount']) ? data['firstTryCount'] : 0,
      secondTryCount: isCount(data['secondTryCount']) ? data['secondTryCount'] : 0,
      multiTryCount: isCount(data['multiTryCount']) ? data['multiTryCount'] : 0,
      revealedAnswerCount: isCount(data['revealedAnswerCount']) ? data['revealedAnswerCount'] : 0,
      completedBadges: [...new Set([...(Array.isArray(data['completedBadges']) ? data['completedBadges'].filter((badge): badge is string => typeof badge === 'string') : []), ...milestoneBadges(isCount(data['stars']) ? data['stars'] : 0)])],
      gameBestScores: scores && typeof scores === 'object' && !Array.isArray(scores)
        ? Object.fromEntries(Object.entries(scores).filter(([, score]) => isCount(score))) : {},
    };
  } catch {
    return defaults();
  }
}

@Service()
export class ProgressService {
  private readonly state = signal<Progress>(readProgress());
  private readonly resetState = signal(0);
  readonly resetVersion = this.resetState.asReadonly();
  readonly selectedGrade = computed(() => this.state().selectedGrade);
  readonly stars = computed(() => this.state().stars);
  readonly streak = computed(() => this.state().streak);
  readonly firstTryCount = computed(() => this.state().firstTryCount);
  readonly secondTryCount = computed(() => this.state().secondTryCount);
  readonly multiTryCount = computed(() => this.state().multiTryCount);
  readonly revealedAnswerCount = computed(() => this.state().revealedAnswerCount);
  readonly completedBadges = computed(() => [...this.state().completedBadges]);
  readonly moduleMetrics = computed(() => Object.fromEntries(MODULE_KEYS.map(key => [key, { ...this.state().modules[key] }])) as Record<ModuleKey, ModuleMetrics>);
  readonly activityLog = computed(() => [...this.state().activityLog]);
  readonly gameBestScores = computed(() => ({ ...this.state().gameBestScores }));

  selectGrade(grade: Grade): void { this.save({ ...this.state(), selectedGrade: grade }); }
  awardStars(amount: number): void {
    if (isCount(amount) && Number.isSafeInteger(this.stars() + amount)) {
      const stars = this.stars() + amount;
      this.save({ ...this.state(), stars, completedBadges: [...new Set([...this.state().completedBadges, ...milestoneBadges(stars)])] });
    }
  }
  awardForAttempts(baseStars: number, attempts: number, options: { answerRevealed?: boolean; gameKey?: string; grade?: Grade; topic?: string } = {}): number {
    if (!isCount(baseStars) || !isCount(attempts)) return 0;
    const reward = calculateStarReward(baseStars, attempts, options.answerRevealed);
    const current = this.state();
    if (!Number.isSafeInteger(current.stars + reward)) return 0;
    const field = attempts <= 1 ? 'firstTryCount' : attempts === 2 ? 'secondTryCount' : 'multiTryCount';
    const stars = current.stars + reward;
    const gameBestScores = { ...current.gameBestScores };
    if (options.gameKey && options.gameKey !== '__proto__' && options.gameKey !== 'constructor') {
      gameBestScores[options.gameKey] = Math.max(gameBestScores[options.gameKey] ?? 0, reward);
    }
    const modules = { ...current.modules };
    let activityLog = current.activityLog;
    const moduleKey = MODULE_KEYS.find(key => key === options.gameKey);
    if (moduleKey) {
      const metric = { ...modules[moduleKey] };
      metric.completed = Math.min(Number.MAX_SAFE_INTEGER, metric.completed + 1);
      const quality = options.answerRevealed ? 'revealedCompletions' : attempts <= 1 ? 'firstTry' : attempts === 2 ? 'secondTry' : 'multiTry';
      metric[quality] = Math.min(Number.MAX_SAFE_INTEGER, metric[quality] + 1);
      metric.starsEarned = Math.min(Number.MAX_SAFE_INTEGER, metric.starsEarned + reward);
      modules[moduleKey] = metric;
      activityLog = [...activityLog, { gameKey: moduleKey, grade: options.grade ?? current.selectedGrade, topic: options.topic?.trim() || moduleKey, attempts, answerRevealed: options.answerRevealed ?? false, starsEarned: reward }].slice(-100);
    }
    this.save({ ...current, modules, activityLog, stars, [field]: Math.min(Number.MAX_SAFE_INTEGER, current[field] + 1), gameBestScores, completedBadges: [...new Set([...current.completedBadges, ...milestoneBadges(stars)])] });
    return reward;
  }
  incrementStreak(): void {
    if (Number.isSafeInteger(this.streak() + 1)) this.save({ ...this.state(), streak: this.streak() + 1 });
  }
  resetStreak(): void { this.save({ ...this.state(), streak: 0 }); }
  recordAttempt(key: ModuleKey): void {
    const current = this.state(); const entry = current.modules[key];
    this.save({ ...current, modules: { ...current.modules, [key]: { ...entry, attempts: Math.min(Number.MAX_SAFE_INTEGER, entry.attempts + 1) } } });
  }
  recordAnswerReveal(key?: ModuleKey): void {
    const current = this.state();
    const modules = { ...current.modules };
    if (key) modules[key] = { ...modules[key], answerReveals: Math.min(Number.MAX_SAFE_INTEGER, modules[key].answerReveals + 1) };
    this.save({ ...current, modules, revealedAnswerCount: Math.min(Number.MAX_SAFE_INTEGER, current.revealedAnswerCount + 1) });
  }
  resetProgress(): void { this.save(defaults()); this.resetState.update(version => version + 1); }

  private save(progress: Progress): void {
    this.state.set(progress);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(progress)); } catch { /* Keep progress in memory if storage is unavailable. */ }
  }
}
