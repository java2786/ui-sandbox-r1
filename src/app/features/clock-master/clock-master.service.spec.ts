import { isClockMasterPack } from '../../core/content.models';
import clockData from '../../../../public/assets/content/phase2-clock-master.json';
import { calculateElapsedTime, clockHandAngles, format12HourTime, format24HourTime, nextClockChallenge } from './clock-master.service';

type MutableChallenge = Record<string, unknown>;
interface MutableClockPack { version: number; id: string; grades: { grade: string; title: string; challenges: MutableChallenge[] }[]; }
const mutablePack = (): MutableClockPack => structuredClone(clockData) as unknown as MutableClockPack;

describe('ClockMasterService time calculations', () => {
  it('converts times into analog hand angles, including half past', () => {
    expect(clockHandAngles(17 * 60 + 30)).toEqual({ hour: 165, minute: 180 });
    expect(clockHandAngles(9 * 60 + 15)).toEqual({ hour: 277.5, minute: 90 });
  });

  it('formats 12-hour and 24-hour values with day-boundary cases', () => {
    expect(format24HourTime(17 * 60 + 5)).toBe('17:05');
    expect(format12HourTime(17 * 60 + 5)).toBe('5:05 PM');
    expect(format12HourTime(0)).toBe('12:00 AM');
    expect(format12HourTime(11 * 60 + 59)).toBe('11:59 AM');
    expect(format12HourTime(12 * 60)).toBe('12:00 PM');
    expect(format24HourTime(12 * 60)).toBe('12:00');
    expect(format12HourTime(12 * 60 + 1)).toBe('12:01 PM');
    expect(format12HourTime(23 * 60 + 59)).toBe('11:59 PM');
    expect(format24HourTime(23 * 60 + 59)).toBe('23:59');
  });

  it('calculates elapsed time across a day boundary', () => {
    expect(calculateElapsedTime(8 * 60 + 20, 175)).toBe(11 * 60 + 15);
    expect(calculateElapsedTime(23 * 60 + 45, 30)).toBe(15);
  });

  it('advances one card and signals round completion', () => {
    expect(nextClockChallenge(0, 5)).toBe(1);
    expect(nextClockChallenge(3, 5)).toBe(4);
    expect(nextClockChallenge(4, 5)).toBeNull();
  });
});

describe('Clock Master pack validation', () => {
  it('accepts the seven grade rounds with five to eight challenges and required clues', () => {
    expect(isClockMasterPack(clockData)).toBe(true);
    if (!isClockMasterPack(clockData)) return;
    expect(clockData.grades.map(round => round.grade)).toEqual(['LKG', 'UKG', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5']);
    expect(clockData.grades.every(round => round.challenges.length >= 5 && round.challenges.length <= 8)).toBe(true);
  });

  it('rejects duplicate grade and challenge IDs', () => {
    const duplicateGrade = mutablePack(); duplicateGrade.grades[1].grade = duplicateGrade.grades[0].grade;
    const duplicateId = mutablePack(); duplicateId.grades[0].challenges[1]['id'] = duplicateId.grades[0].challenges[0]['id'];
    expect(isClockMasterPack(duplicateGrade)).toBe(false);
    expect(isClockMasterPack(duplicateId)).toBe(false);
  });

  it.each([
    ['missing hint', (challenge: MutableChallenge) => { delete challenge['hint']; }],
    ['empty hint', (challenge: MutableChallenge) => { challenge['hint'] = ' '; }],
    ['missing explanation', (challenge: MutableChallenge) => { delete challenge['explanation']; }],
    ['empty explanation', (challenge: MutableChallenge) => { challenge['explanation'] = ''; }],
  ])('rejects a challenge with an %s', (_label, corrupt) => {
    const pack = mutablePack(); corrupt(pack.grades[0].challenges[0]);
    expect(isClockMasterPack(pack)).toBe(false);
  });

  it('rejects invalid times, step sizes, and elapsed-time answers', () => {
    const fractional = mutablePack(); fractional.grades[1].challenges[0]['targetMinutes'] = 60.5;
    const outOfRange = mutablePack(); outOfRange.grades[1].challenges[0]['targetMinutes'] = 1440;
    const badStep = mutablePack(); badStep.grades[2].challenges[0]['stepMinutes'] = 7;
    const badElapsed = mutablePack(); badElapsed.grades[5].challenges[0]['targetMinutes'] = 1;
    expect(isClockMasterPack(fractional)).toBe(false);
    expect(isClockMasterPack(outOfRange)).toBe(false);
    expect(isClockMasterPack(badStep)).toBe(false);
    expect(isClockMasterPack(badElapsed)).toBe(false);
  });

  it('rejects a malformed visual scene and a conversion whose source and target differ', () => {
    const malformedScene = mutablePack(); malformedScene.grades[0].challenges[0]['scene'] = { icon: '', description: 'Scene', timeOfDay: 'midnight-ish' };
    const badConversion = mutablePack(); badConversion.grades[6].challenges[0]['sourceMinutes'] = 1;
    expect(isClockMasterPack(malformedScene)).toBe(false);
    expect(isClockMasterPack(badConversion)).toBe(false);
  });
});
