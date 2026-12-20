import { Service } from '@angular/core';
import { FractionAmount, FractionChallenge, FractionGradeRound, FractionsPack, FractionVisualTheme } from '../../core/content.models';
import { Grade } from '../../core/progress.service';

@Service()
export class FractionsService {
  simplify(value: FractionAmount): FractionAmount {
    const divisor = this.gcd(Math.abs(value.numerator), Math.abs(value.denominator));
    return { numerator: value.numerator / divisor, denominator: value.denominator / divisor };
  }

  equal(left: FractionAmount, right: FractionAmount): boolean {
    return left.denominator > 0 && right.denominator > 0
      && left.numerator * right.denominator === right.numerator * left.denominator;
  }

  addSameDenominator(left: FractionAmount, right: FractionAmount): FractionAmount | null {
    if (left.denominator <= 0 || left.denominator !== right.denominator) return null;
    return this.simplify({ numerator: left.numerator + right.numerator, denominator: left.denominator });
  }

  compare(left: FractionAmount, right: FractionAmount): -1 | 0 | 1 {
    const difference = left.numerator * right.denominator - right.numerator * left.denominator;
    return difference < 0 ? -1 : difference > 0 ? 1 : 0;
  }

  isCorrect(challenge: FractionChallenge, selectedParts: number[], comparison: 'left' | 'right' | 'equal' | null): boolean {
    if (challenge.mode === 'compare') return comparison === challenge.answer;
    if (challenge.mode === 'equivalent') return selectedParts.length === challenge.answer;
    if (challenge.mode === 'add') return selectedParts.length === challenge.answer;
    return selectedParts.length === challenge.answer;
  }

  roundForGrade(pack: FractionsPack, grade: Grade): FractionGradeRound {
    return pack.grades.find(round => round.grade === grade) ?? pack.grades[0];
  }

  nextIndex(index: number, length: number): number | null {
    return index + 1 < length ? index + 1 : null;
  }

  slicePath(index: number, denominator: number, theme: FractionVisualTheme = 'roti'): string {
    if (theme === 'grid' || theme === 'park-area' || theme === 'building-floors') {
      const rows = Math.ceil(Math.sqrt(denominator)); const columns = Math.ceil(denominator / rows);
      const cellWidth = 160 / columns; const cellHeight = 160 / rows;
      const x = 20 + (index % columns) * cellWidth; const y = 20 + Math.floor(index / columns) * cellHeight;
      return `M ${x} ${y} h ${cellWidth} v ${cellHeight} h -${cellWidth} Z`;
    }
    if (theme === 'group' || theme === 'student-groups') {
      const rows = Math.ceil(Math.sqrt(denominator)); const columns = Math.ceil(denominator / rows);
      const radius = Math.min(28, 72 / Math.max(rows, columns));
      const x = 100 + ((index % columns) - (columns - 1) / 2) * (radius * 2.35);
      const y = 100 + (Math.floor(index / columns) - (rows - 1) / 2) * (radius * 2.35);
      return `M ${x - radius} ${y} A ${radius} ${radius} 0 1 0 ${x + radius} ${y} A ${radius} ${radius} 0 1 0 ${x - radius} ${y} Z`;
    }
    const start = (index / denominator) * Math.PI * 2 - Math.PI / 2;
    const end = ((index + 1) / denominator) * Math.PI * 2 - Math.PI / 2;
    const x1 = 100 + 88 * Math.cos(start), y1 = 100 + 88 * Math.sin(start);
    const x2 = 100 + 88 * Math.cos(end), y2 = 100 + 88 * Math.sin(end);
    const largeArc = denominator === 1 ? 1 : 0;
    return `M 100 100 L ${x1.toFixed(3)} ${y1.toFixed(3)} A 88 88 0 ${largeArc} 1 ${x2.toFixed(3)} ${y2.toFixed(3)} Z`;
  }

  private gcd(a: number, b: number): number {
    while (b !== 0) [a, b] = [b, a % b];
    return a || 1;
  }
}
