import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GRADES, ProgressService } from '../core/progress.service';

@Component({
  selector: 'app-home',
  imports: [RouterLink],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  protected readonly progress = inject(ProgressService);
  protected readonly grades = GRADES;
  protected readonly games = [
    { icon: '📚', subject: 'ENGLISH', title: 'English Adventures', description: 'Explore letters, words, and grammar.', path: '/english', color: 'lavender' },
    { icon: '🍎', subject: 'MATH', title: 'Word Problem Quest', description: 'Solve little stories and become a maths explorer.', path: '/math', color: 'peach' },
    { icon: '🧩', subject: 'LOGIC', title: 'Mini Sudoku', description: 'Spot patterns and give your brain a playful puzzle.', path: '/logic', color: 'lavender' },
    { icon: '🌱', subject: 'SCIENCE', title: 'Science Sorter', description: 'Sort, discover, and learn about the world around you.', path: '/science', color: 'mint' },
    { icon: '🛍️', subject: 'MATHS', title: 'Shopkeeper Cash', description: 'Build bills with Indian coins and notes.', path: '/shopkeeper', color: 'peach' },
    { icon: '⏰', subject: 'TIME', title: 'Clock & Time Master', description: 'Set the clock, read the hands, and explore time.', path: '/clock-master', color: 'mint' },
  ];
  protected readonly previews = [
    { icon: '🚂', title: 'Pattern & Logic Train', description: 'Find out what comes next.' },
    { icon: '🍕', title: 'Fraction Pizza / Roti', description: 'Explore parts of a whole.' },
  ];
}
