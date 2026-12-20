import { Service } from '@angular/core';
import { PatternChallenge, PatternGradeRound, PatternTrainPack } from '../../core/content.models';
import { verifyCompletedPattern } from '../../core/pattern-rules';
import { Grade } from '../../core/progress.service';

export function verifyPatternRule(challenge: PatternChallenge): boolean {
  return verifyCompletedPattern(challenge.sequence, challenge.missingIndex, challenge.answer, challenge.rule);
}

export function isMissingCarriageCorrect(challenge: PatternChallenge, selectedValue: string | null): boolean {
  return selectedValue !== null && selectedValue === challenge.answer && verifyPatternRule(challenge);
}

export function nextPatternChallenge(currentIndex: number, challengeCount: number): number | null {
  if (!Number.isSafeInteger(currentIndex) || !Number.isSafeInteger(challengeCount) || currentIndex < 0 || challengeCount < 0) return null;
  const next = currentIndex + 1;
  return next < challengeCount ? next : null;
}

@Service()
export class PatternTrainService {
  roundForGrade(pack: PatternTrainPack, grade: Grade): PatternGradeRound | null {
    return pack.grades.find(round => round.grade === grade) ?? null;
  }
}
