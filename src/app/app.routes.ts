import { Routes } from '@angular/router';
import { Home } from './home/home';

export const routes: Routes = [
  { path: '', component: Home, title: 'Little Learners' },
  { path: 'parents', loadComponent: () => import('./features/parents/parents').then(m => m.Parents), title: 'Parents' },
  { path: 'rewards', loadComponent: () => import('./features/rewards/rewards').then(m => m.Rewards), title: 'Rewards & Badges' },
  { path: 'math-quest', loadComponent: () => import('./features/math-quest/math-quest').then((m) => m.MathQuest), title: 'Word Problem Quest' },
  { path: 'english', loadComponent: () => import('./shared/subject-hub/subject-hub').then(m => m.SubjectHubComponent), data: { subject: 'english' }, title: 'English' },
  { path: 'math', loadComponent: () => import('./shared/subject-hub/subject-hub').then(m => m.SubjectHubComponent), data: { subject: 'math' }, title: 'Maths' },
  { path: 'logic', loadComponent: () => import('./shared/subject-hub/subject-hub').then(m => m.SubjectHubComponent), data: { subject: 'logic' }, title: 'Logic' },
  { path: 'science', loadComponent: () => import('./shared/subject-hub/subject-hub').then(m => m.SubjectHubComponent), data: { subject: 'science' }, title: 'Science' },
  { path: 'english/:grade', loadComponent: () => import('./features/english/english-practice').then(m => m.EnglishPractice), title: 'English Practice' },
  { path: 'sudoku', loadComponent: () => import('./features/sudoku/sudoku').then((m) => m.Sudoku), title: 'Mini Sudoku' },
  { path: 'science-lab', loadComponent: () => import('./features/science-lab/science-lab').then((m) => m.ScienceLab), title: 'Science Sorter' },
  { path: 'shopkeeper', loadComponent: () => import('./features/shopkeeper/shopkeeper').then(m => m.Shopkeeper), title: 'Shopkeeper Cash' },
  { path: 'clock-master', loadComponent: () => import('./features/clock-master/clock-master').then(m => m.ClockMaster), title: 'Clock & Time Master' },
  { path: 'pattern-train', loadComponent: () => import('./features/pattern-train/pattern-train').then(m => m.PatternTrain), title: 'Pattern & Logic Train' },
  { path: 'word-builder', loadComponent: () => import('./features/word-builder/word-builder').then(m => m.WordBuilder), title: 'Word & Spelling Builder' },
  { path: 'fractions', loadComponent: () => import('./features/fractions/fractions').then(m => m.Fractions), title: 'Fractions' },
  { path: '**', redirectTo: '' },
];
