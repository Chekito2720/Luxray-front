import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { CursosService } from '../../services/cursos.service';
import { Inscripcion } from '../../models/curso.model';

@Component({
  selector: 'app-mis-cursos',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './mis-cursos.html',
  styleUrls: ['./mis-cursos.scss']
})
export class MisCursosComponent implements OnInit {

  misCursos: Inscripcion[] = [];
  loading = true;
  error = '';

  constructor(
    private cursosService: CursosService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.cursosService.getMisCursos().subscribe({
      next: (res) => {
        this.misCursos = res.data ?? [];
        this.loading = false;
      },
      error: () => {
        this.error = 'No se pudieron cargar tus cursos. Intenta más tarde.';
        this.loading = false;
      }
    });
  }

  continuar(inscripcion: Inscripcion): void {
    this.router.navigate(['/cursos', inscripcion.cursoId]);
  }
}
