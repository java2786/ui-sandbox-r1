import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Home } from './home';

describe('Home dashboard', () => {
  it('shows Phase 1 adventures and unlocked Phase 2 games without an inline parent summary', async () => {
    await TestBed.configureTestingModule({ imports: [Home], providers: [provideRouter([])] }).compileComponents();
    const fixture = TestBed.createComponent(Home); await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.parent-summary')).toBeNull();
    for (const title of ['English Adventures', 'Word Problem Quest', 'Mini Sudoku', 'Science Sorter']) expect(element.textContent).toContain(title);
    expect(element.textContent).toContain('Shopkeeper Cash');
    expect(element.textContent).toContain('Clock & Time Master');
    expect(element.textContent).toContain('Pattern & Logic Train');
    expect(element.textContent).toContain('Word & Spelling Builder');
    expect(element.textContent).toContain('Fractions');
    expect(element.textContent).toContain('Rewards & Badges');
    const shopkeeperLink = Array.from(element.querySelectorAll<HTMLAnchorElement>('.game-card')).find(link => link.textContent?.includes('Shopkeeper Cash'));
    expect(shopkeeperLink?.getAttribute('href')).toContain('/shopkeeper?grade=LKG');
    const clockLink = Array.from(element.querySelectorAll<HTMLAnchorElement>('.game-card')).find(link => link.textContent?.includes('Clock & Time Master'));
    expect(clockLink?.getAttribute('href')).toContain('/clock-master?grade=LKG');
    const patternLink = Array.from(element.querySelectorAll<HTMLAnchorElement>('.game-card')).find(link => link.textContent?.includes('Pattern & Logic Train'));
    expect(patternLink?.getAttribute('href')).toContain('/pattern-train?grade=LKG');
    const wordBuilderLink = Array.from(element.querySelectorAll<HTMLAnchorElement>('.game-card')).find(link => link.textContent?.includes('Word & Spelling Builder'));
    expect(wordBuilderLink?.getAttribute('href')).toContain('/word-builder?grade=LKG');
    const fractionsLink = Array.from(element.querySelectorAll<HTMLAnchorElement>('.game-card')).find(link => link.textContent?.includes('Fractions'));
    expect(fractionsLink?.getAttribute('href')).toContain('/fractions?grade=LKG');
    expect(element.querySelector<HTMLAnchorElement>('.rewards-entry')?.getAttribute('href')).toBe('/rewards');
  });
});
