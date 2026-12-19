import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { parseGrade } from '../../core/grade-query';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { formatReward, ProgressService } from '../../core/progress.service';
import { Board, SudokuService, SudokuSize } from './sudoku.service';

@Component({ selector: 'app-sudoku', imports: [RouterLink], templateUrl: './sudoku.html', styleUrl: './sudoku.scss' })
export class Sudoku {
  protected readonly progress = inject(ProgressService);
  private readonly sudoku = inject(SudokuService);
  private readonly route = inject(ActivatedRoute);
  private requestedGrid: SudokuSize | null = null;
  protected readonly sizes: SudokuSize[] = [3, 4, 6];
  protected readonly size = signal(this.sudoku.sizeForGrade(this.progress.selectedGrade()));
  private readonly puzzle = signal(this.sudoku.createPuzzle(this.size(), this.sudoku.difficultyForGrade(this.progress.selectedGrade())));
  protected readonly board = signal<Board>(this.copy(this.puzzle().board));
  protected readonly givens = computed(() => this.puzzle().givens);
  protected readonly conflicts = computed(() => new Set(this.sudoku.conflicts(this.board(), this.size())));
  protected readonly digits = computed(() => Array.from({ length: this.size() }, (_, i) => i + 1));
  protected readonly selected = signal<[number, number] | null>(null);
  protected readonly message = signal('Choose an empty square, then pick a number.');
  protected readonly won = signal(false);
  protected readonly wrongAttempts = signal(0);

  constructor() {
    let grade = this.progress.selectedGrade(); let version = this.progress.resetVersion();
    effect(() => {
      const nextGrade = this.progress.selectedGrade(), nextVersion = this.progress.resetVersion();
      if (grade !== nextGrade || version !== nextVersion) {
        grade = nextGrade; version = nextVersion;
        this.size.set(this.requestedGrid ?? this.sudoku.sizeForGrade(grade)); this.newPuzzle();
      }
    });
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe(params => {
      const grade = parseGrade(params.get('grade')); const grid = params.get('grid');
      this.requestedGrid = grid === '3' ? 3 : grid === '4' ? 4 : grid === '6' ? 6 : null;
      if (grade && grade !== this.progress.selectedGrade()) this.progress.selectGrade(grade);
      const size = this.requestedGrid ?? this.sudoku.sizeForGrade(this.progress.selectedGrade());
      if (size !== this.size()) { this.size.set(size); this.newPuzzle(); }
    });
  }
  protected setSize(size: SudokuSize): void { if (size !== this.size()) { this.size.set(size); this.newPuzzle(); } }
  protected newPuzzle(): void {
    const puzzle = this.sudoku.createPuzzle(this.size(), this.sudoku.difficultyForGrade(this.progress.selectedGrade()));
    this.puzzle.set(puzzle); this.board.set(this.copy(puzzle.board)); this.selected.set(null); this.won.set(false); this.wrongAttempts.set(0);
    this.message.set('Choose an empty square, then pick a number.');
  }
  protected select(row: number, col: number): void {
    if (!this.won() && !this.givens()[row][col]) { this.selected.set([row, col]); this.message.set('Choose a number for the selected square.'); }
  }
  protected enter(value: number): void {
    const cell = this.selected();
    if (!cell || this.won()) { if (!this.won()) this.message.set('Choose an empty square first.'); return; }
    this.write(cell[0], cell[1], value);
    if (this.sudoku.isWin(this.board(), this.size())) this.finish();
    else this.message.set(this.conflicts().size ? 'Some numbers repeat. Look at the red squares and try another number.' : 'Looking good! Keep going.');
  }
  protected hint(): void {
    if (this.won()) {
      this.message.update(message => message.startsWith('Wonderful!') ? `${message} This puzzle is solved; choose New puzzle to play again.` : message);
      return;
    }
    const hint = this.sudoku.hint(this.board(), this.puzzle().solution, this.givens(), this.size());
    if (!hint) { this.message.set('There are no squares to fill. Try Check!'); return; }
    this.progress.recordAttempt('sudoku');
    this.wrongAttempts.update(attempts => attempts + 1);
    this.selected.set([hint.row, hint.col]); this.write(hint.row, hint.col, hint.value);
    if (this.sudoku.isWin(this.board(), this.size())) this.finish();
    else this.message.set(`${hint.corrected ? 'Let’s fix' : 'Try'} row ${hint.row + 1}, column ${hint.col + 1}: ${hint.value}. Each number belongs once in each row, column, and box.`);
  }
  protected check(): void {
    if (this.won()) return;
    if (this.sudoku.isWin(this.board(), this.size())) { this.finish(); return; }
    this.progress.recordAttempt('sudoku');
    this.wrongAttempts.update(attempts => attempts + 1);
    this.message.set(this.conflicts().size ? 'Good try! Red squares repeat a number in their row, column, or box. Change one and check again.' : 'Nice work so far! Fill every empty square, then check again.');
  }
  protected label(row: number, col: number, value: number): string {
    const status = this.givens()[row][col] ? ', given' : ', editable';
    return `Row ${row + 1}, column ${col + 1}, ${value || 'empty'}${status}${this.conflicts().has(`${row},${col}`) ? ', conflict' : ''}`;
  }
  protected boxRight(col: number): boolean { const width = this.size() === 4 ? 2 : 3; return (col + 1) % width === 0 && col + 1 < this.size(); }
  protected boxBottom(row: number): boolean { const height = this.size() === 3 ? 1 : 2; return (row + 1) % height === 0 && row + 1 < this.size(); }
  private write(row: number, col: number, value: number): void { this.board.update(board => board.map((line, r) => line.map((cell, c) => r === row && c === col ? value : cell))); }
  private copy(board: Board): Board { return board.map(row => [...row]); }
  private finish(): void { if (!this.won()) { this.won.set(true); this.progress.recordAttempt('sudoku'); const tries = this.wrongAttempts() + 1; const reward = this.progress.awardForAttempts(20, tries, { gameKey: 'sudoku' }); this.progress.incrementStreak(); this.message.set(`Wonderful! You solved the puzzle: ${formatReward(reward, tries)}`); } }
}
