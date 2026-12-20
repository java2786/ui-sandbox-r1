import { isPatternTrainPack, PatternChallenge, PatternTrainPack } from '../../core/content.models';
import patternData from '../../../../public/assets/content/phase2-pattern-train.json';
import { isMissingCarriageCorrect, nextPatternChallenge, verifyPatternRule } from './pattern-train.service';

type MutableChallenge = Record<string, unknown>;
interface MutablePatternPack { version: number; id: string; grades: { grade: string; title: string; challenges: MutableChallenge[] }[]; }
const mutablePack = (): MutablePatternPack => structuredClone(patternData) as unknown as MutablePatternPack;

describe('PatternTrainService sequence rules', () => {
  it('verifies repeat, skip-count, parity, growing, alternating, and turn patterns from JSON', () => {
    const failedPatterns = (patternData as PatternTrainPack).grades.flatMap(round => round.challenges).filter(challenge => !verifyPatternRule(challenge)).map(challenge => challenge.id);
    expect(failedPatterns).toEqual([]);
    if (!isPatternTrainPack(patternData)) throw new Error('Invalid Pattern Train fixture');
    const pack = patternData as PatternTrainPack;
    const challengeIds = ['lkg-color-ab', 'ukg-abb-shapes', 'class1-count-fives', 'class2-odd-carriages', 'class3-growing-one', 'class4-alternate-three-six', 'class5-turns'];
    for (const id of challengeIds) {
      const challenge = pack.grades.flatMap(round => round.challenges).find(item => item.id === id);
      expect(challenge, `Missing pattern fixture ${id}`).toBeDefined();
      expect(verifyPatternRule(challenge as PatternChallenge)).toBe(true);
    }
  });

  it('checks the chosen carriage and reports the missing position without mutating the sequence', () => {
    if (!isPatternTrainPack(patternData)) throw new Error('Invalid Pattern Train fixture');
    const challenge = (patternData as PatternTrainPack).grades[0].challenges[0];
    expect(challenge.sequence[challenge.missingIndex]).toBeNull();
    expect(isMissingCarriageCorrect(challenge, challenge.answer)).toBe(true);
    expect(isMissingCarriageCorrect(challenge, challenge.choices.find(choice => choice !== challenge.answer) ?? null)).toBe(false);
    expect(challenge.sequence[challenge.missingIndex]).toBeNull();
  });

  it('advances one carriage challenge at a time and ends the round cleanly', () => {
    expect(nextPatternChallenge(0, 5)).toBe(1);
    expect(nextPatternChallenge(3, 5)).toBe(4);
    expect(nextPatternChallenge(4, 5)).toBeNull();
  });
});

describe('Pattern Train pack validation', () => {
  it('accepts seven grade rounds with five to eight unique challenges each', () => {
    expect(isPatternTrainPack(patternData)).toBe(true);
    if (!isPatternTrainPack(patternData)) return;
    const pack = patternData as PatternTrainPack;
    expect(pack.grades.map(round => round.grade)).toEqual(['LKG', 'UKG', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5']);
    expect(pack.grades.every(round => round.challenges.length >= 5 && round.challenges.length <= 8)).toBe(true);
  });

  it('rejects duplicate grade bands and challenge IDs', () => {
    const duplicateGrade = mutablePack(); duplicateGrade.grades[1].grade = duplicateGrade.grades[0].grade;
    const duplicateId = mutablePack(); duplicateId.grades[0].challenges[1]['id'] = duplicateId.grades[0].challenges[0]['id'];
    expect(isPatternTrainPack(duplicateGrade)).toBe(false);
    expect(isPatternTrainPack(duplicateId)).toBe(false);
  });

  it.each([
    ['missing hint', (challenge: MutableChallenge) => { delete challenge['hint']; }],
    ['empty hint', (challenge: MutableChallenge) => { challenge['hint'] = ' '; }],
    ['missing explanation', (challenge: MutableChallenge) => { delete challenge['explanation']; }],
    ['empty explanation', (challenge: MutableChallenge) => { challenge['explanation'] = ''; }],
  ])('rejects a challenge with an %s', (_label, corrupt) => {
    const pack = mutablePack(); corrupt(pack.grades[0].challenges[0]);
    expect(isPatternTrainPack(pack)).toBe(false);
  });

  it('rejects an invalid step rule, wrong answer, missing carriage, and unoffered answer', () => {
    const badRule = mutablePack(); badRule.grades[2].challenges[0]['rule'] = { kind: 'step', step: 3 };
    const wrongAnswer = mutablePack(); wrongAnswer.grades[2].challenges[0]['answer'] = '7';
    const noGap = mutablePack(); noGap.grades[0].challenges[0]['sequence'] = ['🔴', '🔵', '🔴', '🔵'];
    const answerNotChoice = mutablePack(); answerNotChoice.grades[2].challenges[0]['choices'] = ['7', '5', '8'];
    expect(isPatternTrainPack(badRule)).toBe(false);
    expect(isPatternTrainPack(wrongAnswer)).toBe(false);
    expect(isPatternTrainPack(noGap)).toBe(false);
    expect(isPatternTrainPack(answerNotChoice)).toBe(false);
  });

  it('rejects empty or unsolvable sequences and turns outside the 360-degree boundary', () => {
    const emptySequence = mutablePack(); emptySequence.grades[0].challenges[0]['sequence'] = [];
    const unsolvable = mutablePack();
    const sequenceChallenge = unsolvable.grades[0].challenges[0];
    sequenceChallenge['answer'] = '🟡';
    (sequenceChallenge['choices'] as string[]).push('🟡');
    const overTurnBoundary = mutablePack();
    const turn = overTurnBoundary.grades[6].challenges[2];
    turn['answer'] = '405';
    (turn['choices'] as string[]).push('405');
    (turn['sequence'] as (string | null)[])[5] = null;

    expect(isPatternTrainPack(emptySequence)).toBe(false);
    expect(isPatternTrainPack(unsolvable)).toBe(false);
    expect(isPatternTrainPack(overTurnBoundary)).toBe(false);
    expect(verifyPatternRule((patternData as PatternTrainPack).grades[6].challenges.find(challenge => challenge.id === 'class5-turns-right')!)).toBe(true);
  });
});
