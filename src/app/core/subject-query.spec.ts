import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import math from '../../../public/assets/content/phase1-math-templates.json';
import science from '../../../public/assets/content/phase1-science.json';
import { ContentService } from './content.service';
import { ProgressService } from './progress.service';
import { parseGrade } from './grade-query';
import { MathQuest } from '../features/math-quest/math-quest';
import { ScienceLab } from '../features/science-lab/science-lab';
import { Sudoku } from '../features/sudoku/sudoku';

describe('practice route parameters', () => {
  beforeEach(() => localStorage.clear()); afterEach(() => localStorage.clear());
  it('accepts display and slug grades and ignores invalid grades', () => {
    expect(parseGrade('Class 2')).toBe('Class 2'); expect(parseGrade('class-2')).toBe('Class 2'); expect(parseGrade('bogus')).toBeUndefined();
  });
  it('loads the requested maths topic and grade', async () => {
    TestBed.configureTestingModule({ imports: [MathQuest], providers: [provideRouter([]), { provide: ActivatedRoute, useValue: { queryParamMap: of(convertToParamMap({ grade: 'Class 1', topic: 'cricket' })) } }, { provide: ContentService, useValue: { loading: signal(new Set()), errors: signal({}), load: () => Promise.resolve(math) } }] });
    const fixture = TestBed.createComponent(MathQuest); await fixture.whenStable();
    expect(TestBed.inject(ProgressService).selectedGrade()).toBe('Class 1'); expect((fixture.nativeElement as HTMLElement).textContent).toContain('cricket team');
  });
  it('loads the requested science round', async () => {
    TestBed.configureTestingModule({ imports: [ScienceLab], providers: [provideRouter([]), { provide: ActivatedRoute, useValue: { queryParamMap: of(convertToParamMap({ grade: 'Class 3', round: 'plants' })) } }, { provide: ContentService, useValue: { loading: signal(new Set()), errors: signal({}), load: () => Promise.resolve(science) } }] });
    const fixture = TestBed.createComponent(ScienceLab); await fixture.whenStable();
    expect(TestBed.inject(ProgressService).selectedGrade()).toBe('Class 3'); expect((fixture.nativeElement as HTMLElement).querySelector('#round-title')?.textContent).toContain('Plant Parts');
  });
  it('loads the requested sudoku grid and grade', async () => {
    TestBed.configureTestingModule({ imports: [Sudoku], providers: [provideRouter([]), { provide: ActivatedRoute, useValue: { queryParamMap: of(convertToParamMap({ grade: 'Class 4', grid: '4' })) } }] });
    const fixture = TestBed.createComponent(Sudoku); await fixture.whenStable();
    expect(TestBed.inject(ProgressService).selectedGrade()).toBe('Class 4'); expect((fixture.nativeElement as HTMLElement).querySelectorAll('.cell')).toHaveLength(16);
  });
});
