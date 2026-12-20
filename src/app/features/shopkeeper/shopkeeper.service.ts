import { Service } from '@angular/core';
import { ShopkeeperChallenge, ShopkeeperGradeRound, ShopkeeperPack } from '../../core/content.models';
import { Grade } from '../../core/progress.service';

export function calculateShopkeeperBill(challenge: ShopkeeperChallenge): number {
  const subtotal = challenge.items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  return Math.round(subtotal * (100 - (challenge.discountPercent ?? 0)) / 100);
}

export function calculateShopkeeperChange(tendered: number, bill: number): number | null {
  if (!Number.isSafeInteger(tendered) || !Number.isSafeInteger(bill) || tendered < bill || bill < 0) return null;
  return tendered - bill;
}

export function calculateShopkeeperTarget(challenge: ShopkeeperChallenge): number {
  const bill = calculateShopkeeperBill(challenge);
  return challenge.mode === 'change' ? calculateShopkeeperChange(challenge.tendered ?? -1, bill) ?? -1 : bill;
}

export function matchesShopkeeperPayment(challenge: ShopkeeperChallenge, selectedDenominations: readonly number[]): boolean {
  return selectedDenominations.every(Number.isSafeInteger) && selectedDenominations.reduce((total, denomination) => total + denomination, 0) === calculateShopkeeperTarget(challenge);
}

export function nextShopkeeperChallenge(currentIndex: number, challengeCount: number): number | null {
  const next = currentIndex + 1;
  return Number.isSafeInteger(currentIndex) && Number.isSafeInteger(challengeCount) && currentIndex >= 0 && next < challengeCount ? next : null;
}

@Service()
export class ShopkeeperService {
  roundForGrade(pack: ShopkeeperPack, grade: Grade): ShopkeeperGradeRound | null {
    return pack.grades.find(round => round.grade === grade) ?? null;
  }
}
