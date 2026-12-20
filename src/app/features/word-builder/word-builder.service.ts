import { Service } from '@angular/core';
import { WordBuilderChallenge, WordBuilderGradeRound, WordBuilderPack } from '../../core/content.models';
import { Grade } from '../../core/progress.service';

export interface WordBuilderTileOption { index: number; label: string; }

export function shuffledWordBuilderTiles(challenge: WordBuilderChallenge): WordBuilderTileOption[] {
  const indices = challenge.tiles.map((_tile, index) => index);
  let seed = 2166136261;
  for (const character of challenge.id) seed = Math.imul(seed ^ character.charCodeAt(0), 16777619) >>> 0;
  const random = (): number => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x1_0000_0000;
  };
  for (let index = indices.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [indices[index], indices[other]] = [indices[other], indices[index]];
  }

  if (challenge.answer.length >= 3 && startsWithAnswer(challenge, indices)) {
    let adjusted = false;
    for (let left = 0; left < challenge.answer.length && !adjusted; left++) {
      for (let right = left + 1; right < indices.length; right++) {
        [indices[left], indices[right]] = [indices[right], indices[left]];
        if (!startsWithAnswer(challenge, indices)) { adjusted = true; break; }
        [indices[left], indices[right]] = [indices[right], indices[left]];
      }
    }
  }
  return indices.map(index => ({ index, label: challenge.tiles[index] }));
}

function startsWithAnswer(challenge: WordBuilderChallenge, indices: readonly number[]): boolean {
  return challenge.answer.every((tile, position) => challenge.tiles[indices[position]] === tile);
}

export function matchesWordBuilderAnswer(challenge: WordBuilderChallenge, selectedTileIndices: readonly number[]): boolean {
  return selectedTileIndices.length === challenge.answer.length
    && new Set(selectedTileIndices).size === selectedTileIndices.length
    && selectedTileIndices.every((index, position) => Number.isSafeInteger(index) && index >= 0 && index < challenge.tiles.length && challenge.tiles[index] === challenge.answer[position]);
}

export function buildWordBuilderText(challenge: WordBuilderChallenge, selectedTileIndices: readonly number[]): string {
  return selectedTileIndices.map(index => challenge.tiles[index] ?? '').join(challenge.separator);
}

export function nextWordBuilderChallenge(currentIndex: number, challengeCount: number): number | null {
  if (!Number.isSafeInteger(currentIndex) || !Number.isSafeInteger(challengeCount) || currentIndex < 0 || challengeCount < 0) return null;
  const next = currentIndex + 1;
  return next < challengeCount ? next : null;
}

@Service()
export class WordBuilderService {
  roundForGrade(pack: WordBuilderPack, grade: Grade): WordBuilderGradeRound | null {
    return pack.grades.find(round => round.grade === grade) ?? null;
  }

  matches(challenge: WordBuilderChallenge, selectedTileIndices: readonly number[]): boolean {
    return matchesWordBuilderAnswer(challenge, selectedTileIndices);
  }
}
