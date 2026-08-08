import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Router, ActivatedRoute } from '@angular/router';
import { CursosService } from '../../services/cursos.service';
import { AuthService } from '../../services/auth.service';
import { Curso } from '../../models/curso.model';

@Component({
  selector: 'app-cursos',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './cursos.html',
  styleUrls: ['./cursos.scss']
})
export class CursosComponent implements OnInit {

  /** Etiquetas UI en español que ve el usuario en los chips. */
  readonly etiquetasUI = ['Todos', 'Básico', 'Intermedio', 'Avanzado'];
  /** Mapeo UI → backend (lo que espera Spring como `enum.name()`). */
  private readonly uiToBackend: Record<string, string> = {
    'Básico':     'BASICO',
    'Intermedio': 'INTERMEDIO',
    'Avanzado':   'AVANZADO'
  };

  searchTerm = '';
  /** Nivel activo en formato UI ('Básico', 'Intermedio', 'Avanzado' o 'Todos'). */
  nivelActivoUI: string = 'Todos';

  cursos: Curso[] = [];
  cursosFiltrados: Curso[] = [];
  loading = true;
  error = '';

  constructor(
    private cursosService: CursosService,
    public authService: AuthService,
    public router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      if (params['q']) this.searchTerm = params['q'];
      this.cargarCursos();
    });
  }

  cargarCursos(): void {
    this.loading = true;
    this.error = '';
    this.cursosService
      .getCursos({ nivel: this.uiToBackend[this.nivelActivoUI] ?? this.nivelActivoUI, q: this.searchTerm })
      .subscribe({
        next: (res) => {
          this.cursos = res.data ?? [];
          this.cursosFiltrados = [...this.cursos];
          this.loading = false;
        },
        error: () => {
          this.error = 'No se pudieron cargar los cursos. Intenta más tarde.';
          this.loading = false;
        }
      });
  }

  setNivel(nivelUI: string): void {
    this.nivelActivoUI = nivelUI;
    this.cargarCursos();
  }

  filtrar(): void {
    const q = this.searchTerm.toLowerCase().trim();
    this.cursosFiltrados = this.cursos.filter(c =>
      c.titulo.toLowerCase().includes(q) ||
      c.descripcion.toLowerCase().includes(q) ||
      c.nivel.toLowerCase().includes(q) ||
      (c.instructor ?? '').toLowerCase().includes(q)
    );
  }

  inscribirse(curso: Curso): void {
    if (!this.authService.isLoggedIn()) {
      this.router.navigate(['/auth/login'], { queryParams: { returnUrl: this.router.url } });
      return;
    }
    this.cursosService.inscribir(curso.id).subscribe({
      next: () => this.router.navigate(['/mis-cursos']),
      error: (err: any) => {
        if (err.status === 401) {
          this.router.navigate(['/auth/login'], { queryParams: { returnUrl: this.router.url } });
        }
      }
    });
  }

  /** Helper para los ngFor: traduce los nombres UI (cambia undefined → vacío). */
  get niveles() { return this.etiquetasUI; }
}
