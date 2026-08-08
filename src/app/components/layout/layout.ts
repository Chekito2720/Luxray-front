import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NavbarComponent } from '../navbar/navbar';
import { FooterComponent } from '../footer/footer';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [RouterOutlet, NavbarComponent, FooterComponent],
  template: `
    <app-navbar />
    <main class="lr-main">
      <router-outlet />
    </main>
    <app-footer />
  `,
  styles: [`
    :host { display: block; min-height: 100vh; display: flex; flex-direction: column; }
    .lr-main { flex: 1 0 auto; }
  `]
})
export class LayoutComponent {}
