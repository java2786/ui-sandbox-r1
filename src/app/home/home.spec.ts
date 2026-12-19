import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Home } from './home';

describe('Home dashboard', () => {
  it('shows all four adventures without an inline parent summary', async () => {
    await TestBed.configureTestingModule({ imports: [Home], providers: [provideRouter([])] }).compileComponents();
    const fixture = TestBed.createComponent(Home); await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.parent-summary')).toBeNull();
    for (const title of ['English Adventures', 'Word Problem Quest', 'Mini Sudoku', 'Science Sorter']) expect(element.textContent).toContain(title);
  });
});
