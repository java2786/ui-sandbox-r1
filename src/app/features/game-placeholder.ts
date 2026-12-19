import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

@Component({
  selector: 'app-game-placeholder',
  imports: [RouterLink],
  template: `<main><a routerLink="/">← Back to adventures</a><div class="content"><span aria-hidden="true">{{ icon }}</span><h1>{{ title }}</h1><p>This adventure is being built. Check back soon!</p><a class="button" routerLink="/">Back to home</a></div></main>`,
  styles: [`main { max-width: 900px; margin: auto; padding: 2rem 1.5rem; } a { color: #51418c; font-weight: 700; } .content { text-align: center; padding: 6rem 1rem; } .content span { font-size: 4rem; } h1 { font-size: 2.5rem; } p { color: #575766; margin-bottom: 2rem; } .button { display: inline-block; background: #5d4b9c; color: white; border-radius: 2rem; padding: .9rem 1.5rem; text-decoration: none; }`],
})
export class GamePlaceholder {
  private readonly route = inject(ActivatedRoute);
  protected readonly title: string = this.route.snapshot.data['title'];
  protected readonly icon: string = this.route.snapshot.data['icon'];
}
