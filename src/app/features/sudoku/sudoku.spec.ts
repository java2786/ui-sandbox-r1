import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ProgressService } from '../../core/progress.service';
import { Sudoku } from './sudoku';
import { SudokuService } from './sudoku.service';

describe('Sudoku', () => {
  const solution = [[1, 2, 3], [2, 3, 1], [3, 1, 2]];
  const findButton = (root: HTMLElement, label: string) => {
    const button = Array.from(root.querySelectorAll<HTMLButtonElement>('button')).find(candidate => candidate.getAttribute('aria-label') === label || candidate.textContent?.trim() === label);
    if (!button) throw new Error(`Could not find button ${label}`);
    return button;
  };
  const editableCell = (root: HTMLElement, row: number, column: number) => {
    const prefix = `Row ${row}, column ${column},`;
    const cell = Array.from(root.querySelectorAll<HTMLButtonElement>('.cell')).find(candidate => candidate.getAttribute('aria-label')?.startsWith(prefix));
    if (!cell) throw new Error(`Could not find Sudoku cell ${row}, ${column}`);
    return cell;
  };
  beforeEach(() => {
    localStorage.clear();
    const service = new SudokuService();
    vi.spyOn(service, 'createPuzzle').mockReturnValue({ board: [[0, 2, 3], [2, 3, 1], [3, 1, 2]], solution, givens: [[false, true, true], [true, true, true], [true, true, true]] });
    TestBed.configureTestingModule({ imports: [Sudoku], providers: [provideRouter([]), { provide: SudokuService, useValue: service }] });
  });
  afterEach(() => localStorage.clear());
  it('shows conflicts and awards stars only once when solved', async () => {
    const fixture = TestBed.createComponent(Sudoku); await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    editableCell(element, 1, 1).click();
    findButton(element, `Enter number ${solution[0][1]}`).click(); await fixture.whenStable();
    expect(element.querySelectorAll('.conflict').length).toBeGreaterThan(0);
    findButton(element, `Enter number ${solution[0][0]}`).click(); await fixture.whenStable();
    const progress = TestBed.inject(ProgressService);
    expect(element.textContent).toContain('+20 stars (1st try!)');
    expect(progress.stars()).toBe(20);
    findButton(element, 'Check').click();
    expect(progress.stars()).toBe(20);
  });
  it.each([[1, 12, '2nd'], [2, 6, '3rd+']])('reduces the reward after %i unsuccessful checks', async (checks, reward, tier) => {
    const fixture = TestBed.createComponent(Sudoku); await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    for (let i = 0; i < checks; i++) { findButton(element, 'Check').click(); await fixture.whenStable(); }
    editableCell(element, 1, 1).click();
    findButton(element, 'Enter number 1').click(); await fixture.whenStable();
    expect(TestBed.inject(ProgressService).stars()).toBe(reward);
    expect(element.textContent).toContain(`+${reward} stars (${tier}`);
  });
  it('counts a used hint when it completes the puzzle', async () => {
    const fixture = TestBed.createComponent(Sudoku); await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    findButton(element, '💡 Hint').click(); await fixture.whenStable();
    expect(TestBed.inject(ProgressService).stars()).toBe(12);
    expect(element.textContent).toContain('2nd try');
  });

  it('starts a fresh puzzle and clears unsuccessful checks after reset', async () => {
    const fixture = TestBed.createComponent(Sudoku); await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement; const progress = TestBed.inject(ProgressService);
    findButton(root, 'Check').click(); await fixture.whenStable();
    progress.resetProgress(); await fixture.whenStable();
    editableCell(root, 1, 1).click(); findButton(root, 'Enter number 1').click(); await fixture.whenStable();
    expect(progress.stars()).toBe(20);
  });

});
