import { Service } from '@angular/core';
import { ClockChallenge, ClockGradeRound, ClockMasterPack } from '../../core/content.models';
import { Grade } from '../../core/progress.service';

function validateMinutes(value: number): void {
  if (!Number.isSafeInteger(value) || value < 0 || value >= 1440) throw new RangeError('Time must be a whole minute within one day.');
}

export function clockHandAngles(timeMinutes: number): { hour: number; minute: number } {
  validateMinutes(timeMinutes);
  const hour = Math.floor(timeMinutes / 60) % 12;
  const minute = timeMinutes % 60;
  return { hour: hour * 30 + minute / 2, minute: minute * 6 };
}

export function format24HourTime(timeMinutes: number): string {
  validateMinutes(timeMinutes);
  const hours = Math.floor(timeMinutes / 60);
  const minutes = timeMinutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function format12HourTime(timeMinutes: number): string {
  validateMinutes(timeMinutes);
  const hour = Math.floor(timeMinutes / 60) % 12 || 12;
  const minutes = timeMinutes % 60;
  return `${hour}:${String(minutes).padStart(2, '0')} ${timeMinutes >= 720 ? 'PM' : 'AM'}`;
}

export function calculateElapsedTime(startMinutes: number, durationMinutes: number): number {
  validateMinutes(startMinutes);
  if (!Number.isSafeInteger(durationMinutes) || durationMinutes < 0) throw new RangeError('Duration must be a non-negative number of whole minutes.');
  return (startMinutes + durationMinutes) % 1440;
}

export function nextClockChallenge(currentIndex: number, challengeCount: number): number | null {
  if (!Number.isSafeInteger(currentIndex) || !Number.isSafeInteger(challengeCount) || currentIndex < 0 || challengeCount < 0) return null;
  const next = currentIndex + 1;
  return next < challengeCount ? next : null;
}

export function isClockAnswerCorrect(challenge: ClockChallenge, answerMinutes: number, analogOnly = false): boolean {
  if (!Number.isSafeInteger(answerMinutes)) return false;
  return analogOnly ? answerMinutes % 720 === challenge.targetMinutes! % 720 : answerMinutes === challenge.targetMinutes;
}

@Service()
export class ClockMasterService {
  roundForGrade(pack: ClockMasterPack, grade: Grade): ClockGradeRound | null {
    return pack.grades.find(round => round.grade === grade) ?? null;
  }
}
