import { Service } from '@angular/core';
import { Grade } from '../../core/progress.service';

export type SudokuSize = 3 | 4 | 6;
export type SudokuDifficulty = 'easy' | 'medium' | 'hard';
export type Board = number[][];
export interface Puzzle { board: Board; solution: Board; givens: boolean[][]; }
export interface SudokuHint { row: number; col: number; value: number; corrected: boolean; }

const SOLUTIONS: Record<SudokuSize, Board[]> = {
  3: [[[1, 2, 3], [2, 3, 1], [3, 1, 2]], [[3, 1, 2], [1, 2, 3], [2, 3, 1]]],
  4: [[[1, 2, 3, 4], [3, 4, 1, 2], [2, 1, 4, 3], [4, 3, 2, 1]], [[2, 3, 4, 1], [4, 1, 2, 3], [3, 2, 1, 4], [1, 4, 3, 2]]],
  6: [[[1, 2, 3, 4, 5, 6], [4, 5, 6, 1, 2, 3], [2, 3, 4, 5, 6, 1], [5, 6, 1, 2, 3, 4], [3, 4, 5, 6, 1, 2], [6, 1, 2, 3, 4, 5]], [[2, 3, 4, 5, 6, 1], [5, 6, 1, 2, 3, 4], [3, 4, 5, 6, 1, 2], [6, 1, 2, 3, 4, 5], [4, 5, 6, 1, 2, 3], [1, 2, 3, 4, 5, 6]]],
};
const boxDimensions = (size: SudokuSize): [number, number] => size === 3 ? [1, 3] : size === 4 ? [2, 2] : [2, 3];

@Service()
export class SudokuService {
  sizeForGrade(grade: Grade): SudokuSize {
    return grade === 'LKG' ? 3 : grade === 'Class 4' || grade === 'Class 5' ? 6 : 4;
  }
  difficultyForGrade(grade: Grade): SudokuDifficulty {
    return grade === 'Class 3' ? 'hard' : grade === 'Class 2' || grade === 'Class 5' ? 'medium' : 'easy';
  }
  conflicts(board: Board, size: SudokuSize): string[] {
    const found = new Set<string>();
    const [height, width] = boxDimensions(size);
    const check = (cells: [number, number][]) => {
      const values = new Map<number, [number, number][]>();
      for (const [row, col] of cells) {
        const value = board[row]?.[col];
        if (!value) continue;
        const group = values.get(value) ?? [];
        group.push([row, col]); values.set(value, group);
      }
      for (const group of values.values()) if (group.length > 1) for (const [row, col] of group) found.add(`${row},${col}`);
    };
    for (let i = 0; i < size; i++) {
      check(Array.from({ length: size }, (_, j) => [i, j]));
      check(Array.from({ length: size }, (_, j) => [j, i]));
    }
    for (let row = 0; row < size; row += height) for (let col = 0; col < size; col += width) {
      const cells: [number, number][] = [];
      for (let r = row; r < row + height; r++) for (let c = col; c < col + width; c++) cells.push([r, c]);
      check(cells);
    }
    return [...found];
  }
  isWin(board: Board, size: SudokuSize): boolean {
    return board.length === size && board.every(row => row.length === size && row.every(value => Number.isInteger(value) && value >= 1 && value <= size)) && this.conflicts(board, size).length === 0;
  }
  createPuzzle(size: SudokuSize, difficulty: SudokuDifficulty, random: () => number = Math.random): Puzzle {
    const solution = SOLUTIONS[size][Math.floor(random() * SOLUTIONS[size].length)].map(row => [...row]);
    const board = solution.map(row => [...row]);
    const positions = Array.from({ length: size * size }, (_, i) => i);
    for (let i = positions.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1)); [positions[i], positions[j]] = [positions[j], positions[i]];
    }
    const target = Math.round(size * size * ({ easy: 0.35, medium: 0.5, hard: 0.6 }[difficulty]));
    let removed = 0;
    for (const position of positions) {
      if (removed >= target) break;
      const row = Math.floor(position / size), col = position % size, value = board[row][col];
      board[row][col] = 0;
      if (this.countSolutions(board, size) === 1) removed++; else board[row][col] = value;
    }
    return { board, solution, givens: board.map(row => row.map(value => value !== 0)) };
  }
  hint(board: Board, solution: Board, givens: boolean[][], size: SudokuSize): SudokuHint | null {
    // Repair incorrect entries first, so hints remain useful even after a mistake.
    for (let row = 0; row < size; row++) for (let col = 0; col < size; col++) {
      if (!givens[row][col] && board[row][col] !== 0 && board[row][col] !== solution[row][col]) return { row, col, value: solution[row][col], corrected: true };
    }
    for (let row = 0; row < size; row++) for (let col = 0; col < size; col++) {
      if (!givens[row][col] && board[row][col] === 0) return { row, col, value: solution[row][col], corrected: false };
    }
    return null;
  }
  private countSolutions(board: Board, size: SudokuSize): number {
    const [height, width] = boxDimensions(size);
    const valid = (row: number, col: number, value: number) => {
      for (let i = 0; i < size; i++) if (board[row][i] === value || board[i][col] === value) return false;
      const top = Math.floor(row / height) * height, left = Math.floor(col / width) * width;
      for (let r = top; r < top + height; r++) for (let c = left; c < left + width; c++) if (board[r][c] === value) return false;
      return true;
    };
    let bestRow = -1, bestCol = -1, candidates: number[] = [];
    for (let row = 0; row < size; row++) for (let col = 0; col < size; col++) if (board[row][col] === 0) {
      const options = Array.from({ length: size }, (_, i) => i + 1).filter(value => valid(row, col, value));
      if (!options.length) return 0;
      if (bestRow === -1 || options.length < candidates.length) { bestRow = row; bestCol = col; candidates = options; }
    }
    if (bestRow === -1) return 1;
    let count = 0;
    for (const value of candidates) {
      board[bestRow][bestCol] = value; count += this.countSolutions(board, size); board[bestRow][bestCol] = 0;
      if (count >= 2) break;
    }
    return count;
  }
}
