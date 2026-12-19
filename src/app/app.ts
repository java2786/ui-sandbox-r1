import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AppHeader } from './shared/app-header';

@Component({ selector: 'app-root', imports: [RouterOutlet, AppHeader], template: '<app-header /><router-outlet />' })
export class App {}
