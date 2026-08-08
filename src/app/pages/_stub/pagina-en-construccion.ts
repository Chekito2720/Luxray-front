import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-pagina-en-construccion',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="stub">
      <i class="pi pi-tools stub-icon"></i>
      <h1 class="stub-title">{{ titulo }}</h1>
      <p class="stub-msg">{{ mensaje }}</p>
      <a routerLink="/" class="stub-link">Volver al inicio</a>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .stub {
      max-width: 620px;
      margin: 5rem auto;
      padding: 3rem 1.5rem;
      text-align: center;
      background: #fff;
      border-radius: 16px;
      box-shadow: var(--lr-shadow-md, 0 4px 12px rgba(0,0,0,.08));
    }
    .stub-icon { font-size: 3.5rem; color: var(--lr-blue-primary, #1565c0); }
    .stub-title { font-size: 1.75rem; margin: 1rem 0 0.5rem; color: var(--lr-gray-900, #0f172a); }
    .stub-msg { color: var(--lr-gray-500, #64748b); margin-bottom: 1.5rem; }
    .stub-link {
      display: inline-block;
      padding: 0.65rem 1.5rem;
      background: var(--lr-blue-primary, #1565c0);
      color: #fff;
      border-radius: 999px;
      font-weight: 600;
    }
    .stub-link:hover { background: var(--lr-blue-dark, #0d47a1); color: #fff; }
  `]
})
export class PaginaEnConstruccionComponent {
  @Input() titulo = 'En construcción';
  @Input() mensaje = 'Esta sección estará disponible muy pronto.';
}
