import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-legal-shell',
  standalone: true,
  imports: [RouterLink],
  template: `
    <article class="lr-legal">
      <header class="lr-legal-header">
        <div class="lr-container">
          <span class="lr-legal-tag"><i class="pi pi-shield"></i> {{ tag }}</span>
          <h1 class="lr-legal-title">{{ titulo }}</h1>
          <p class="lr-legal-meta">Última actualización: {{ actualizacion }}</p>
        </div>
      </header>

      <div class="lr-container lr-legal-body">
        <ng-content></ng-content>

        <nav class="lr-legal-nav">
          <p>¿Tienes dudas sobre este documento?</p>
          <a routerLink="/contacto" class="lr-legal-cta">
            <i class="pi pi-envelope"></i> Contáctanos
          </a>
        </nav>
      </div>
    </article>
  `,
  styleUrls: ['./legal-shell.scss']
})
export class LegalShellComponent {
  @Input() tag = 'Documento legal';
  @Input() titulo = '';
  @Input() actualizacion = '1 de enero de 2026';
}
