import { ModuleKey, ModuleMetrics } from '../../core/progress.service';

export const MODULE_LABELS: ReadonlyArray<{ key: ModuleKey; label: string }> = [
  { key: 'math-quest', label: 'Math' }, { key: 'science-lab', label: 'Science' }, { key: 'sudoku', label: 'Sudoku' }, { key: 'english', label: 'English' }, { key: 'shopkeeper', label: 'Shopkeeper Cash' }, { key: 'clock-master', label: 'Clock & Time Master' }, { key: 'pattern-train', label: 'Pattern & Logic Train' }, { key: 'word-builder', label: 'Word & Spelling Builder' }, { key: 'fractions', label: 'Fractions' },
];
export interface SubjectSummary extends ModuleMetrics { key: ModuleKey; label: string; firstTryRate: number | null; }
export function buildParentAnalytics(metrics: Record<ModuleKey, ModuleMetrics>) {
  const subjects: SubjectSummary[] = MODULE_LABELS.map(({ key, label }) => ({ ...metrics[key], key, label, firstTryRate: metrics[key].completed ? Math.round(metrics[key].firstTry * 100 / metrics[key].completed) : null }));
  const quality = [
    { label: 'First try', value: subjects.reduce((n, s) => n + s.firstTry, 0), color: '#436d60' },
    { label: 'Second try', value: subjects.reduce((n, s) => n + s.secondTry, 0), color: '#7359a6' },
    { label: 'Three or more tries', value: subjects.reduce((n, s) => n + s.multiTry, 0), color: '#b36330' },
    { label: 'Answer shown', value: subjects.reduce((n, s) => n + s.revealedCompletions, 0), color: '#99516d' },
  ];
  const total = quality.reduce((n, q) => n + q.value, 0); let offset = 0;
  const segments = quality.map(q => { const percent = total ? q.value * 100 / total : 0; const segment = { ...q, percent, offset }; offset += percent; return segment; });
  const practiced = subjects.filter(s => s.firstTryRate !== null).sort((a, b) => b.firstTryRate! - a.firstTryRate!);
  const maxStars = Math.max(1, ...subjects.map(s => s.starsEarned));
  const revealRate = total ? Math.round(quality[3].value * 100 / total) : null;
  return { subjects, segments, total, maxStars, revealRate, strongest: practiced[0] ?? null, needsPractice: practiced.length > 1 && practiced[0].firstTryRate !== practiced[practiced.length - 1].firstTryRate ? practiced[practiced.length - 1] : null, tied: practiced.length > 1 && practiced[0].firstTryRate === practiced[practiced.length - 1].firstTryRate };
}
