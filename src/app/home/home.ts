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
    { icon: '🚂', subject: 'LOGIC', title: 'Pattern & Logic Train', description: 'Complete the carriage pattern and discover the rule.', path: '/pattern-train', color: 'lavender' },
    { icon: '🔤', subject: 'ENGLISH', title: 'Word & Spelling Builder', description: 'Build words and put ideas in order, one tile at a time.', path: '/word-builder', color: 'lavender' },
    { icon: '🥧', subject: 'MATHS', title: 'Fractions', description: 'Share roti, pizza, grids, and groups into equal parts.', path: '/fractions', color: 'peach' },
  ];
}
