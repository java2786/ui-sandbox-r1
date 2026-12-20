import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Home } from './home';

describe('Home dashboard', () => {
  it('shows the Phase 1 adventures and unlocked Shopkeeper Cash without an inline parent summary', async () => {
    await TestBed.configureTestingModule({ imports: [Home], providers: [provideRouter([])] }).compileComponents();
    const fixture = TestBed.createComponent(Home); await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.parent-summary')).toBeNull();
    for (const title of ['English Adventures', 'Word Problem Quest', 'Mini Sudoku', 'Science Sorter']) expect(element.textContent).toContain(title);
    expect(element.textContent).toContain('Shopkeeper Cash');
    const shopkeeperLink = Array.from(element.querySelectorAll<HTMLAnchorElement>('.game-card')).find(link => link.textContent?.includes('Shopkeeper Cash'));
    expect(shopkeeperLink?.getAttribute('href')).toContain('/shopkeeper?grade=LKG');
  });
});
