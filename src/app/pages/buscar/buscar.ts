import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule, Router } from '@angular/router';
import { BusquedaService } from '../../services/busqueda.service';
import {
  BusquedaResponse,
  CursoHit,
  LeccionHit,
  ConceptoHit,
  FaqHit
} from '../../models/curso.model';

@Component({
  selector: 'app-buscar',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './buscar.html',
  styleUrls: ['./buscar.scss']
})
export class BuscarComponent implements OnInit {

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly busquedaSvc = inject(BusquedaService);

  readonly query = signal('');
  readonly loading = signal(false);
  readonly resultado = signal<BusquedaResponse | null>(null);

  ngOnInit(): void {
    this.route.queryParams.subscribe(p => {
      const q = (p['q'] ?? '').toString();
      this.query.set(q);
      this.ejecutar(q);
    });
  }

  ejecutar(q: string): void {
    const query = (q ?? '').trim();
    if (query.length < 2) {
      this.resultado.set(null);
      return;
    }
    this.loading.set(true);
    this.busquedaSvc.buscar(query).subscribe({
      next: res => {
        this.resultado.set(res);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  buscarDesdeInput(): void {
    const q = this.query().trim();
    this.router.navigate(['/buscar'], { queryParams: q ? { q } : {} });
  }

  nivelEtiqueta(nivelKey: string): string {
    return { basico: 'Básico', intermedio: 'Intermedio', avanzado: 'Avanzado' }[nivelKey]
      ?? nivelKey ?? '';
  }

  categoriaEtiqueta(cat: string): string {
    return {
      general: 'General',
      cursos: 'Cursos',
      pagos: 'Pagos',
      certificados: 'Certificados',
      tecnico: 'Técnico'
    }[cat] ?? cat ?? '';
  }

  tipoLeccion(tipo: string | null): string {
    if (!tipo) return '';
    return { VIDEO: 'Video', QUIZ: 'Quiz', LECTURA: 'Lectura' }[tipo] ?? tipo;
  }

  irACurso(curso: CursoHit): void {
    this.router.navigate(['/cursos/' + curso.id]);
  }

  irALeccion(leccion: LeccionHit): void {
    this.router.navigate(['/cursos/' + leccion.cursoId]);
  }

  irAFaq(): void {
    this.router.navigate(['/faq']);
  }

  /* Exponer tipos en template */
  get resultadoCursos(): CursoHit[] { return this.resultado()?.cursos ?? []; }
  get resultadoLecciones(): LeccionHit[] { return this.resultado()?.lecciones ?? []; }
  get resultadoConceptos(): ConceptoHit[] { return this.resultado()?.conceptos ?? []; }
  get resultadoFaqs(): FaqHit[] { return this.resultado()?.faqs ?? []; }
}
