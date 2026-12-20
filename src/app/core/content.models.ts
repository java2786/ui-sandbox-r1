import { Grade, GRADES } from './progress.service';

export type NumericTemplateId = 'count' | 'add' | 'subtract' | 'shopping' | 'cricket' | 'multiply' | 'division' | 'two-step' | 'unit-price' | 'double' | 'fraction' | 'time';
const NUMERIC_IDS: readonly string[] = ['count', 'add', 'subtract', 'shopping', 'cricket', 'multiply', 'division', 'two-step', 'unit-price', 'double', 'fraction', 'time'];
export interface QuestionBase { id: string; type: string; grades: Grade[]; }
export interface DragSortQuestion extends QuestionBase { type: 'drag-sort'; title: string; prompt: string; categories: string[]; items: { name: string; icon: string; category: string; explanation: string }[]; }
export interface DragMatchQuestion extends QuestionBase { type: 'drag-match'; prompt: string; pairs: { left: string; right: string }[]; }
export interface DragDropSlotsQuestion extends QuestionBase { type: 'drag-drop-slots'; prompt: string; options: { id: string; label: string }[]; slots: { id: string; label: string; answerId: string }[]; }
export interface NumericTemplateQuestion extends QuestionBase { type: 'numeric-template'; id: NumericTemplateId; question: string; hint: string; visualHint: string; steps: string[]; params: Partial<Record<Grade, { base: number; step: number; maxLevel: number }>>; }
export type ContentQuestion = DragSortQuestion | DragMatchQuestion | DragDropSlotsQuestion | NumericTemplateQuestion;
export interface QuestionPack { version: 1; id: string; questions: ContentQuestion[]; }

const object = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const text = (x: unknown): x is string => typeof x === 'string' && x.trim().length > 0;
const strings = (x: unknown): x is string[] => Array.isArray(x) && x.length > 0 && x.every(text);
const distinct = (x: string[]) => new Set(x).size === x.length;
const count = (x: unknown): x is number => typeof x === 'number' && Number.isSafeInteger(x) && x >= 0 && x <= 100;
function isQuestion(value: unknown): value is ContentQuestion {
  if (!object(value) || !text(value['id']) || !strings(value['grades']) || !distinct(value['grades']) || !value['grades'].every(g => (GRADES as readonly string[]).includes(g))) return false;
  if (value['type'] === 'drag-sort') {
    const categories = value['categories']; const items = value['items'];
    return text(value['title']) && text(value['prompt']) && strings(categories) && distinct(categories) && categories.length >= 2 && Array.isArray(items) && items.length > 0 && items.every(i => object(i) && text(i['name']) && text(i['icon']) && text(i['category']) && categories.includes(i['category']) && text(i['explanation']));
  }
  if (value['type'] === 'drag-match') return text(value['prompt']) && Array.isArray(value['pairs']) && value['pairs'].length > 0 && value['pairs'].every(p => object(p) && text(p['left']) && text(p['right']));
  if (value['type'] === 'drag-drop-slots') {
    const options = value['options'], slots = value['slots'];
    if (!text(value['prompt']) || !Array.isArray(options) || !options.length || !options.every(o => object(o) && text(o['id']) && text(o['label'])) || !Array.isArray(slots) || !slots.length) return false;
    const ids = options.map(o => o['id'] as string);
    return distinct(ids) && slots.every(s => object(s) && text(s['id']) && text(s['label']) && text(s['answerId']) && ids.includes(s['answerId'])) && distinct(slots.map(s => s['id'] as string));
  }
  if (value['type'] === 'numeric-template') {
    const params = value['params'];
    return NUMERIC_IDS.includes(value['id']) && text(value['question']) && text(value['hint']) && text(value['visualHint']) && strings(value['steps']) && value['steps'].length >= (value['id'] === 'double' || value['id'] === 'time' ? 3 : 2) && object(params) && value['grades'].every(g => { const p = params[g]; return object(p) && count(p['base']) && p['base'] >= 1 && count(p['step']) && count(p['maxLevel']) && p['maxLevel'] <= 3; });
  }
  return false;
}
export function isQuestionPack(value: unknown): value is QuestionPack {
  if (!object(value) || value['version'] !== 1 || !text(value['id']) || !Array.isArray(value['questions']) || !value['questions'].length || !value['questions'].every(isQuestion)) return false;
  return distinct(value['questions'].map(q => q.id));
}

export interface EnglishActivityBase { id: string; prompt: string; nudge: string; explanation: string; }
export interface EnglishMcq extends EnglishActivityBase { type: 'mcq'; options: string[]; answer: string; }
export interface EnglishSort extends EnglishActivityBase { type: 'sort'; item: string; categories: string[]; answer: string; }
export interface EnglishTileBuild extends EnglishActivityBase { type: 'tile-build'; tiles: string[]; answer: string[]; separator: '' | ' '; }
export type EnglishActivity = EnglishMcq | EnglishSort | EnglishTileBuild;
export interface EnglishGradeBand { grade: Grade; badge: string; title: string; skillCountLabel: string; includes: string[]; activities: EnglishActivity[]; }
export interface EnglishCurriculum { version: 1; id: 'english-curriculum'; grades: EnglishGradeBand[]; }

function isEnglishActivity(value: unknown): value is EnglishActivity {
  if (!object(value) || !text(value['id']) || !text(value['prompt']) || !text(value['nudge']) || !text(value['explanation'])) return false;
  if (value['type'] === 'mcq') return strings(value['options']) && value['options'].length >= 2 && distinct(value['options']) && text(value['answer']) && value['options'].includes(value['answer']);
  if (value['type'] === 'sort') return text(value['item']) && strings(value['categories']) && value['categories'].length >= 2 && distinct(value['categories']) && text(value['answer']) && value['categories'].includes(value['answer']);
  if (value['type'] === 'tile-build') {
    const tiles = value['tiles'], answer = value['answer'];
    if (!strings(tiles) || !strings(answer) || (value['separator'] !== '' && value['separator'] !== ' ')) return false;
    const unused = [...tiles];
    return answer.every(tile => { const index = unused.indexOf(tile); if (index < 0) return false; unused.splice(index, 1); return true; });
  }
  return false;
}
export function isEnglishCurriculum(value: unknown): value is EnglishCurriculum {
  if (!object(value) || value['version'] !== 1 || value['id'] !== 'english-curriculum' || !Array.isArray(value['grades']) || value['grades'].length !== GRADES.length) return false;
  const bands: unknown[] = value['grades'];
  if (!bands.every(band => object(band) && text(band['grade']) && (GRADES as readonly string[]).includes(band['grade']) && text(band['badge']) && text(band['title']) && text(band['skillCountLabel']) && strings(band['includes']) && Array.isArray(band['activities']) && band['activities'].length > 0 && band['activities'].every(isEnglishActivity) && distinct(band['activities'].map((activity: EnglishActivity) => activity.id)))) return false;
  return distinct(bands.map(band => (band as EnglishGradeBand).grade));
}

export type SubjectId = 'english' | 'math' | 'logic' | 'science';
export interface SubjectTopic { id: string; label: string; description: string; }
export interface SubjectBand { grade: Grade; badge: string; title: string; includes: string[]; topics: SubjectTopic[]; }
export interface SubjectHub { id: SubjectId; title: string; description: string; bands: SubjectBand[]; }
export interface SubjectHubsPack { version: 1; id: 'subject-hubs'; subjects: SubjectHub[]; }
export function isSubjectHubsPack(value: unknown): value is SubjectHubsPack {
  if (!object(value) || value['version'] !== 1 || value['id'] !== 'subject-hubs' || !Array.isArray(value['subjects']) || value['subjects'].length !== 4) return false;
  const ids = ['english', 'math', 'logic', 'science'];
  return distinct(value['subjects'].map(s => object(s) && text(s['id']) ? s['id'] : '')) && value['subjects'].every(s => {
    if (!object(s) || !text(s['id']) || !ids.includes(s['id']) || !text(s['title']) || !text(s['description']) || !Array.isArray(s['bands']) || s['bands'].length !== GRADES.length) return false;
    if (!s['bands'].every(b => object(b) && text(b['grade']) && (GRADES as readonly string[]).includes(b['grade']) && text(b['badge']) && text(b['title']) && strings(b['includes']) && Array.isArray(b['topics']) && b['topics'].length > 0 && b['topics'].every((t: unknown) => object(t) && text(t['id']) && text(t['label']) && text(t['description'])) && distinct(b['topics'].map((t: SubjectTopic) => t.id)))) return false;
    return distinct(s['bands'].map((b: SubjectBand) => b.grade));
  });
}

export type ShopkeeperMode = 'exact' | 'change' | 'budget';
export interface ShopkeeperItem { label: string; icon: string; unitPrice: number; quantity: number; }
export interface ShopkeeperChallenge {
  id: string;
  mode: ShopkeeperMode;
  prompt: string;
  hint: string;
  explanation: string;
  items: ShopkeeperItem[];
  tendered?: number;
  budget?: number;
  discountPercent?: number;
}
export interface ShopkeeperGradeRound { grade: Grade; title: string; challenges: ShopkeeperChallenge[]; }
export interface ShopkeeperPack { version: 1; id: 'phase2-shopkeeper'; denominations: number[]; grades: ShopkeeperGradeRound[]; }

const CURRENCY_DENOMINATIONS = [1, 2, 5, 10, 20, 50, 100] as const;
const money = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= 100_000;
export function isShopkeeperPack(value: unknown): value is ShopkeeperPack {
  if (!object(value) || value['version'] !== 1 || value['id'] !== 'phase2-shopkeeper' || !Array.isArray(value['denominations']) || !Array.isArray(value['grades']) || value['grades'].length !== GRADES.length) return false;
  const denominations: unknown[] = value['denominations'];
  if (denominations.length !== CURRENCY_DENOMINATIONS.length || !denominations.every(money) || new Set(denominations).size !== denominations.length || CURRENCY_DENOMINATIONS.some(amount => !denominations.includes(amount))) return false;
  const rounds: unknown[] = value['grades'];
  if (!rounds.every(round => object(round) && (GRADES as readonly string[]).includes(String(round['grade'])) && text(round['title']) && Array.isArray(round['challenges']) && round['challenges'].length >= 5 && round['challenges'].length <= 8 && round['challenges'].every(challenge => {
    if (!object(challenge) || !text(challenge['id']) || !['exact', 'change', 'budget'].includes(String(challenge['mode'])) || !text(challenge['prompt']) || !text(challenge['hint']) || !text(challenge['explanation']) || !Array.isArray(challenge['items']) || challenge['items'].length < 1 || !challenge['items'].every(item => object(item) && text(item['label']) && text(item['icon']) && money(item['unitPrice']) && item['unitPrice'] > 0 && money(item['quantity']) && item['quantity'] > 0)) return false;
    const subtotal = (challenge['items'] as Record<string, unknown>[]).reduce((sum, item) => sum + (item['unitPrice'] as number) * (item['quantity'] as number), 0);
    if (!money(subtotal) || subtotal === 0) return false;
    if (challenge['discountPercent'] !== undefined && (!money(challenge['discountPercent']) || challenge['discountPercent'] > 90)) return false;
    const discountPercent = (challenge['discountPercent'] as number | undefined) ?? 0;
    const total = Math.round(subtotal * (100 - discountPercent) / 100);
    if (challenge['mode'] === 'change') return money(challenge['tendered']) && (challenge['tendered'] as number) > total && challenge['budget'] === undefined;
    if (challenge['tendered'] !== undefined) return false;
    if (challenge['mode'] === 'budget') return money(challenge['budget']) && (challenge['budget'] as number) >= total;
    return challenge['budget'] === undefined;
  }))) return false;
  return distinct(rounds.map(round => (round as ShopkeeperGradeRound).grade)) && distinct(rounds.flatMap(round => (round as ShopkeeperGradeRound).challenges.map(challenge => challenge.id)));
}

export type ClockMode = 'scene-sort' | 'set-time' | 'elapsed' | 'convert';
export type TimeOfDay = 'Morning' | 'Afternoon' | 'Evening' | 'Night';
export interface ClockScene { icon: string; description: string; timeOfDay: TimeOfDay; }
export interface ClockChallenge {
  id: string;
  mode: ClockMode;
  prompt: string;
  hint: string;
  explanation: string;
  targetMinutes?: number;
  stepMinutes?: number;
  startMinutes?: number;
  durationMinutes?: number;
  sourceMinutes?: number;
  sourceFormat?: '12-hour' | '24-hour';
  scene?: ClockScene;
}
export interface ClockGradeRound { grade: Grade; title: string; challenges: ClockChallenge[]; }
export interface ClockMasterPack { version: 1; id: 'phase2-clock-master'; grades: ClockGradeRound[]; }

const minutes = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value < 1440;
const durations = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value > 0 && value <= 1440;
const stepForGrade: Readonly<Record<Grade, number>> = { LKG: 0, UKG: 60, 'Class 1': 30, 'Class 2': 15, 'Class 3': 5, 'Class 4': 5, 'Class 5': 5 };
const modesForGrade: Readonly<Record<Grade, ClockMode>> = { LKG: 'scene-sort', UKG: 'set-time', 'Class 1': 'set-time', 'Class 2': 'set-time', 'Class 3': 'set-time', 'Class 4': 'elapsed', 'Class 5': 'convert' };
const DAY_PARTS: readonly TimeOfDay[] = ['Morning', 'Afternoon', 'Evening', 'Night'];

export function isClockMasterPack(value: unknown): value is ClockMasterPack {
  if (!object(value) || value['version'] !== 1 || value['id'] !== 'phase2-clock-master' || !Array.isArray(value['grades']) || value['grades'].length !== GRADES.length) return false;
  const rounds: unknown[] = value['grades'];
  const validRound = (round: unknown): round is ClockGradeRound => {
    if (!object(round) || !GRADES.includes(round['grade'] as Grade) || !text(round['title']) || !Array.isArray(round['challenges']) || round['challenges'].length < 5 || round['challenges'].length > 8) return false;
    const grade = round['grade'] as Grade;
    const expectedMode = modesForGrade[grade];
    return round['challenges'].every((challenge: unknown): challenge is ClockChallenge => {
      if (!object(challenge) || !text(challenge['id']) || challenge['mode'] !== expectedMode || !text(challenge['prompt']) || !text(challenge['hint']) || !text(challenge['explanation'])) return false;
      if (expectedMode === 'scene-sort') {
        const scene = challenge['scene'];
        return object(scene) && text(scene['icon']) && text(scene['description']) && DAY_PARTS.includes(scene['timeOfDay'] as TimeOfDay) && Object.keys(challenge).every(key => ['id', 'mode', 'prompt', 'hint', 'explanation', 'scene'].includes(key));
      }
      if (challenge['scene'] !== undefined || !minutes(challenge['targetMinutes']) || challenge['stepMinutes'] !== stepForGrade[grade]) return false;
      if (expectedMode === 'set-time') return challenge['startMinutes'] === undefined && challenge['durationMinutes'] === undefined && challenge['sourceMinutes'] === undefined && challenge['sourceFormat'] === undefined;
      if (expectedMode === 'elapsed') {
        if (!minutes(challenge['startMinutes']) || !durations(challenge['durationMinutes']) || challenge['sourceMinutes'] !== undefined || challenge['sourceFormat'] !== undefined) return false;
        return (challenge['startMinutes'] + challenge['durationMinutes']) % 1440 === challenge['targetMinutes'];
      }
      return minutes(challenge['sourceMinutes']) && challenge['sourceMinutes'] === challenge['targetMinutes'] && (challenge['sourceFormat'] === '12-hour' || challenge['sourceFormat'] === '24-hour') && challenge['startMinutes'] === undefined && challenge['durationMinutes'] === undefined;
    });
  };
  return rounds.every(validRound) && distinct(rounds.map(round => (round as ClockGradeRound).grade)) && distinct(rounds.flatMap(round => (round as ClockGradeRound).challenges.map(challenge => challenge.id)));
}
