import { isWordBuilderPack, WordBuilderChallenge, WordBuilderPack } from '../../core/content.models';
import packData from '../../../../public/assets/content/phase3-word-builder.json';
import { buildWordBuilderText, matchesWordBuilderAnswer, nextWordBuilderChallenge, shuffledWordBuilderTiles, WordBuilderService } from './word-builder.service';

type MutableChallenge = Record<string, unknown>;
interface MutablePack { version: number; id: string; grades: { grade: string; title: string; challenges: MutableChallenge[] }[]; }
const mutablePack = (): MutablePack => structuredClone(packData) as unknown as MutablePack;

describe('WordBuilderService tile logic', () => {
  it('matches ordered letter and word tiles, including repeated letters and duplicate word choices', () => {
    if (!isWordBuilderPack(packData)) throw new Error('Invalid Word Builder fixture');
    const pack = packData as WordBuilderPack;
    const repeatedLetters = pack.grades.find(round => round.grade === 'Class 2')!.challenges.find(challenge => challenge.id === 'class2-happy-synonym')!;
    const repeatedP = repeatedLetters.tiles.map((tile, index) => tile === 'p' ? index : -1).filter(index => index >= 0);
    expect(matchesWordBuilderAnswer(repeatedLetters, [0, 1, repeatedP[0], repeatedP[1], 4])).toBe(true);
    expect(matchesWordBuilderAnswer(repeatedLetters, [0, 1, repeatedP[0], repeatedP[0], 4])).toBe(false);
    expect(matchesWordBuilderAnswer(repeatedLetters, [0, 1, repeatedP[0], 4, repeatedP[1]])).toBe(false);
    expect(matchesWordBuilderAnswer(repeatedLetters, [-1, 1, repeatedP[0], repeatedP[1], 4])).toBe(false);

    const phrase = pack.grades.find(round => round.grade === 'Class 4')!.challenges[0];
    const phraseIndices = phrase.answer.map(answerTile => phrase.tiles.indexOf(answerTile));
    expect(matchesWordBuilderAnswer(phrase, phraseIndices)).toBe(true);
    expect(buildWordBuilderText(phrase, phraseIndices)).toBe('A piece of cake');
  });

  it('advances exactly one challenge and stops at the end of a round', () => {
    expect(nextWordBuilderChallenge(0, 5)).toBe(1);
    expect(nextWordBuilderChallenge(3, 5)).toBe(4);
    expect(nextWordBuilderChallenge(4, 5)).toBeNull();
    expect(nextWordBuilderChallenge(-1, 5)).toBeNull();
  });

  it('shuffles tile banks deterministically without leading with the target sequence', () => {
    if (!isWordBuilderPack(packData)) throw new Error('Invalid Word Builder fixture');
    for (const challenge of packData.grades.flatMap(round => round.challenges)) {
      const firstShuffle = shuffledWordBuilderTiles(challenge);
      expect(shuffledWordBuilderTiles(challenge)).toEqual(firstShuffle);
      expect(firstShuffle.map(option => option.index).sort((a, b) => a - b)).toEqual(challenge.tiles.map((_tile, index) => index));
      if (challenge.answer.length >= 3) {
        const openingTiles = firstShuffle.slice(0, challenge.answer.length).map(option => option.label);
        expect(openingTiles).not.toEqual(challenge.answer);
      }
    }
  });

  it('validates seven grades with five challenges and grade-appropriate mechanics', () => {
    expect(isWordBuilderPack(packData)).toBe(true);
    if (!isWordBuilderPack(packData)) return;
    expect(packData.grades.every(round => round.challenges.length >= 5 && round.challenges.length <= 8)).toBe(true);
    expect(packData.grades.map(round => round.grade)).toEqual(['LKG', 'UKG', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5']);
    const service = new WordBuilderService();
    expect(service.roundForGrade(packData, 'LKG')?.challenges[0].kind).toBe('picture-letter');
    expect(service.roundForGrade(packData, 'UKG')?.challenges[0].kind).toBe('word-build');
    expect(service.roundForGrade(packData, 'Class 5')?.challenges[0].kind).toBe('word-order');
  });

  it('rejects duplicate grades and challenge IDs', () => {
    const duplicateGrade = mutablePack(); duplicateGrade.grades[1].grade = duplicateGrade.grades[0].grade;
    const duplicateId = mutablePack(); duplicateId.grades[1].challenges[0]['id'] = duplicateId.grades[0].challenges[0]['id'];
    expect(isWordBuilderPack(duplicateGrade)).toBe(false);
    expect(isWordBuilderPack(duplicateId)).toBe(false);
  });

  it.each([
    ['missing hint', (challenge: MutableChallenge) => { delete challenge['hint']; }],
    ['blank hint', (challenge: MutableChallenge) => { challenge['hint'] = '  '; }],
    ['missing explanation', (challenge: MutableChallenge) => { delete challenge['explanation']; }],
    ['blank explanation', (challenge: MutableChallenge) => { challenge['explanation'] = ''; }],
  ])('rejects a challenge with %s', (_label, corrupt) => {
    const pack = mutablePack(); corrupt(pack.grades[0].challenges[0]);
    expect(isWordBuilderPack(pack)).toBe(false);
  });

  it('rejects empty tile banks, unavailable answer tiles, empty answers, invalid kind, and wrong separator', () => {
    const emptyTiles = mutablePack(); emptyTiles.grades[1].challenges[0]['tiles'] = [];
    const unavailable = mutablePack(); unavailable.grades[1].challenges[0]['answer'] = ['z'];
    const emptyAnswer = mutablePack(); emptyAnswer.grades[1].challenges[0]['answer'] = [];
    const wrongGradeKind = mutablePack(); wrongGradeKind.grades[0].challenges[0]['kind'] = 'word-order';
    const wrongSeparator = mutablePack(); wrongSeparator.grades[4].challenges[0]['separator'] = '';
    expect(isWordBuilderPack(emptyTiles)).toBe(false);
    expect(isWordBuilderPack(unavailable)).toBe(false);
    expect(isWordBuilderPack(emptyAnswer)).toBe(false);
    expect(isWordBuilderPack(wrongGradeKind)).toBe(false);
    expect(isWordBuilderPack(wrongSeparator)).toBe(false);
  });
});
