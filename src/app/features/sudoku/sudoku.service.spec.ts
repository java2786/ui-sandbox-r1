import { GRADES } from '../../core/progress.service';
import { SudokuService, SudokuSize } from './sudoku.service';

describe('SudokuService', () => {
  const service = new SudokuService();
  const sizes: SudokuSize[] = [3, 4, 6];
  const blank = (size: SudokuSize) => Array.from({ length: size }, () => Array<number>(size).fill(0));

  for (const size of sizes) {
    describe(`${size}×${size}`, () => {
      it('detects and marks both cells in row and column conflicts', () => {
        const row = blank(size); row[0][0] = 1; row[0][size - 1] = 1;
        expect(service.conflicts(row, size)).toEqual(expect.arrayContaining(['0,0', `0,${size - 1}`]));
        const column = blank(size); column[0][0] = 2; column[size - 1][0] = 2;
        expect(service.conflicts(column, size)).toEqual(expect.arrayContaining(['0,0', `${size - 1},0`]));
      });
      it('detects box conflicts', () => {
        const board = blank(size); board[0][0] = 1;
        // 3×3 uses 1×3 boxes; larger grids use 2×2 or 2×3 boxes.
        const other = size === 3 ? [0, 1] : [1, 1];
        board[other[0]][other[1]] = 1;
        expect(service.conflicts(board, size)).toEqual(expect.arrayContaining(['0,0', `${other[0]},${other[1]}`]));
      });
      it('validates two solved boards and rejects blanks, duplicates, and out-of-range values', () => {
        const first = service.createPuzzle(size, 'easy', () => 0);
        const second = service.createPuzzle(size, 'easy', () => 0.99);
        expect(first.solution).not.toEqual(second.solution);
        for (const { solution } of [first, second]) {
          expect(service.isWin(solution, size)).toBe(true);
          const empty = solution.map(row => [...row]); empty[0][0] = 0;
          expect(service.isWin(empty, size)).toBe(false);
          const duplicate = solution.map(row => [...row]); duplicate[0][0] = duplicate[0][1];
          expect(service.isWin(duplicate, size)).toBe(false);
          const invalid = solution.map(row => [...row]); invalid[0][0] = size + 1;
          expect(service.isWin(invalid, size)).toBe(false);
        }
        expect(service.isWin([], size)).toBe(false);
      });
      it('starts with no repeated clues in any row, column, or box', () => {
        const [height, width] = size === 3 ? [1, 3] : size === 4 ? [2, 2] : [2, 3];
        for (const difficulty of ['easy', 'medium', 'hard'] as const) for (const seed of [0, 0.25, 0.5, 0.99]) {
          const board = service.createPuzzle(size, difficulty, () => seed).board;
          const unique = (values: number[]) => { const clues = values.filter(value => value !== 0); expect(new Set(clues).size).toBe(clues.length); };
          for (let i = 0; i < size; i++) { unique(board[i]); unique(board.map(row => row[i])); }
          for (let r = 0; r < size; r += height) for (let c = 0; c < size; c += width) {
            const box: number[] = [];
            for (let y = r; y < r + height; y++) for (let x = c; x < c + width; x++) box.push(board[y][x]);
            unique(box);
          }
        }
      });
      it('masks clues and provides a safe hint', () => {
        const puzzle = service.createPuzzle(size, 'medium', () => 0.5);
        expect(puzzle.board.flat()).toContain(0);
        const hint = service.hint(puzzle.board, puzzle.solution, puzzle.givens, size);
        expect(hint).not.toBeNull();
        expect(hint!.value).toBe(puzzle.solution[hint!.row][hint!.col]);
        expect(puzzle.givens[hint!.row][hint!.col]).toBe(false);
      });
    });
  }
  it('maps each grade to the specified default size', () => {
    expect(GRADES.map(grade => service.sizeForGrade(grade))).toEqual([3, 4, 4, 4, 4, 6, 6]);
  });
  it('does not offer a solution value that conflicts with an existing entry', () => {
    const puzzle = service.createPuzzle(4, 'easy', () => 0);
    const board = puzzle.solution.map(row => [...row]);
    board[0][0] = 0; board[0][1] = puzzle.solution[0][0];
    const givens = board.map(row => row.map(() => false));
    const hint = service.hint(board, puzzle.solution, givens, 4);
    expect(hint).not.toBeNull();
    expect([hint!.row, hint!.col]).toEqual([0, 1]);
  });
});
