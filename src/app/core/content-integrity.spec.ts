import { isClockMasterPack, isEnglishCurriculum, isFractionsPack, isPatternTrainPack, isQuestionPack, isShopkeeperPack, isSubjectHubsPack, isWordBuilderPack } from './content.models';

interface GlobImportMeta extends ImportMeta { glob(pattern: string, options: { eager: true; import: 'default' }): Record<string, unknown>; }

describe('content pack integrity', () => {
  it('validates every JSON pack and its filename and unique pack id', () => {
    const packs = (import.meta as GlobImportMeta).glob('../../../public/assets/content/*.json', { eager: true, import: 'default' });
    expect(Object.keys(packs).length).toBeGreaterThan(0);
    const ids = new Set<string>();
    for (const [file, value] of Object.entries(packs)) {
      expect(isEnglishCurriculum(value) || isQuestionPack(value) || isSubjectHubsPack(value) || isShopkeeperPack(value) || isClockMasterPack(value) || isPatternTrainPack(value) || isWordBuilderPack(value) || isFractionsPack(value), `Invalid pack: ${file}`).toBe(true);
      if (!isEnglishCurriculum(value) && !isQuestionPack(value) && !isSubjectHubsPack(value) && !isShopkeeperPack(value) && !isClockMasterPack(value) && !isPatternTrainPack(value) && !isWordBuilderPack(value) && !isFractionsPack(value)) throw new Error(`Invalid pack: ${file}`);
      expect(value.id).toBe(file.split('/').pop()!.slice(0, -5));
      expect(ids.has(value.id)).toBe(false); ids.add(value.id);
      if (isQuestionPack(value)) for (const question of value.questions) {
        if (question.type === 'drag-sort') {
          expect(new Set(question.items.map(item => item.name)).size).toBe(question.items.length);
          expect(question.items.every(item => item.explanation.trim().length > 0)).toBe(true);
        }
        if (question.type === 'numeric-template') expect(question.hint.trim().length).toBeGreaterThan(0);
      }
      if (isEnglishCurriculum(value)) for (const band of value.grades) {
        expect(new Set(band.activities.map(activity => activity.id)).size).toBe(band.activities.length);
        expect(band.activities.every(activity => activity.nudge.trim() && activity.explanation.trim())).toBe(true);
      }
      if (isShopkeeperPack(value)) for (const round of value.grades) {
        expect(new Set(round.challenges.map(challenge => challenge.id)).size).toBe(round.challenges.length);
        expect(round.challenges.every(challenge => challenge.hint.trim() && challenge.explanation.trim())).toBe(true);
      }
      if (isClockMasterPack(value)) for (const round of value.grades) {
        expect(new Set(round.challenges.map(challenge => challenge.id)).size).toBe(round.challenges.length);
        expect(round.challenges.every(challenge => challenge.hint.trim() && challenge.explanation.trim())).toBe(true);
      }
      if (isPatternTrainPack(value)) for (const round of value.grades) {
        expect(new Set(round.challenges.map(challenge => challenge.id)).size).toBe(round.challenges.length);
        expect(round.challenges.every(challenge => challenge.hint.trim() && challenge.explanation.trim())).toBe(true);
      }
      if (isWordBuilderPack(value)) for (const round of value.grades) {
        expect(new Set(round.challenges.map(challenge => challenge.id)).size).toBe(round.challenges.length);
        expect(round.challenges.every(challenge => challenge.hint.trim() && challenge.explanation.trim())).toBe(true);
      }
      if (isFractionsPack(value)) for (const round of value.grades) {
        expect(new Set(round.challenges.map(challenge => challenge.id)).size).toBe(round.challenges.length);
        expect(round.challenges.every(challenge => challenge.hint.trim() && challenge.explanation.trim() && challenge.visualTheme)).toBe(true);
      }
    }
  });
});
