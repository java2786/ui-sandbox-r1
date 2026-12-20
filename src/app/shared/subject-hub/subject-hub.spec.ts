import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import hubs from '../../../../public/assets/content/subject-hubs.json';
import { ContentService } from '../../core/content.service';
import { ProgressService } from '../../core/progress.service';
import { SubjectHubComponent } from './subject-hub';

describe('Subject hub', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [SubjectHubComponent], providers: [provideRouter([]), { provide: ActivatedRoute, useValue: { snapshot: { data: { subject: 'math' } } } }, { provide: ContentService, useValue: { loading: signal(new Set()), errors: signal({}), load: () => Promise.resolve(hubs) } }] });
  });
  afterEach(() => localStorage.clear());
  it('defaults to the selected class and synchronizes a chosen class', async () => {
    TestBed.inject(ProgressService).selectGrade('Class 2');
    const fixture = TestBed.createComponent(SubjectHubComponent); await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelectorAll('article').length).toBe(1);
    expect(root.textContent).toContain('My class: Class 2');
    expect(Array.from(root.querySelectorAll<HTMLAnchorElement>('.related-adventure')).map(link => link.getAttribute('href'))).toEqual(['/shopkeeper?grade=Class%202', '/clock-master?grade=Class%202', '/fractions?grade=Class%202']);
    expect(Array.from(root.querySelectorAll('button')).find(b => b.textContent?.includes('My class'))?.getAttribute('aria-pressed')).toBe('true');
    Array.from(root.querySelectorAll('button')).find(b => b.textContent?.includes('All classes'))!.click(); await fixture.whenStable();
    expect(root.querySelectorAll('article').length).toBe(7);
    const ukgTitle = hubs.subjects.find(subject => subject.id === 'math')!.bands.find(band => band.grade === 'UKG')!.title;
    const classCard = Array.from(root.querySelectorAll<HTMLElement>('article')).find(card => card.querySelector('h2')?.textContent?.trim() === ukgTitle)!;
    const link = classCard.querySelector<HTMLAnchorElement>('a.button')!;
    expect(classCard.querySelectorAll('a.button')).toHaveLength(1);
    expect(link.textContent).toContain('Practise UKG');
    link.addEventListener('click', event => event.preventDefault());
    link.dispatchEvent(new MouseEvent('click', { bubbles: true, ctrlKey: true, cancelable: true })); expect(TestBed.inject(ProgressService).selectedGrade()).toBe('UKG');
    expect(link.getAttribute('href')).toContain('grade=UKG');
    expect(link.getAttribute('href')).not.toContain('topic=');
    expect(classCard.textContent).toContain('Includes:');
    expect(classCard.querySelectorAll('.band-content p a')).toHaveLength(0);
  });

  it.each([
    ['english', '/english/class-4'], ['math', '/math-quest?grade=Class%204'],
    ['logic', '/sudoku?grade=Class%204'], ['science', '/science-lab?grade=Class%204'],
  ])('renders one class-level CTA for %s with its practice grade route', async (subject, destination) => {
    TestBed.overrideProvider(ActivatedRoute, { useValue: { snapshot: { data: { subject } } } });
    TestBed.inject(ProgressService).selectGrade('Class 4');
    const fixture = TestBed.createComponent(SubjectHubComponent); await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.textContent).toContain('My class: Class 4');
    const cards = Array.from(root.querySelectorAll<HTMLElement>('.band'));
    expect(cards).toHaveLength(1);
    const classCard = cards.find(card => card.querySelector('h2')?.textContent?.trim() === 'Class 4')!;
    expect(classCard.querySelectorAll('a.button')).toHaveLength(1);
    expect(classCard.querySelector('a.button')?.textContent).toContain('Practise Class 4');
    expect(classCard.querySelector('a.button')?.getAttribute('href')).toBe(destination);
    expect(classCard.querySelector('.topics')).toBeNull();
    expect(classCard.querySelectorAll('.band-content p a')).toHaveLength(0);
    const related = Array.from(root.querySelectorAll<HTMLAnchorElement>('.related-adventure')).map(link => link.getAttribute('href'));
    expect(related).toEqual(subject === 'math' ? ['/shopkeeper?grade=Class%204', '/clock-master?grade=Class%204', '/fractions?grade=Class%204'] : subject === 'logic' ? ['/pattern-train?grade=Class%204'] : subject === 'english' ? ['/word-builder?grade=Class%204'] : []);
  });
});
