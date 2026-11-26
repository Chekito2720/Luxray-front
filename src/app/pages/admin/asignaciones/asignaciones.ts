import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ToastModule } from 'primeng/toast';
import { ButtonModule } from 'primeng/button';
import { MessageService } from 'primeng/api';
import { forkJoin } from 'rxjs';
import { AdminService, CursoAdmin, UsuarioAdmin } from '../../../services/admin.service';

@Component({
  selector: 'app-admin-asignaciones',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, ToastModule, ButtonModule],
  providers: [MessageService],
  templateUrl: './asignaciones.html',
  styleUrls: ['./asignaciones.scss']
})
export class AdminAsignacionesComponent implements OnInit {

  private admin = inject(AdminService);
  private msg = inject(MessageService);

  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly cursos = signal<CursoAdmin[]>([]);
  readonly profesores = signal<UsuarioAdmin[]>([]);
  readonly cursoId = signal('');
  readonly seleccionados = signal<string[]>([]);
  readonly cargaAsignacionOk = signal(false);
  readonly asignadosOcultos = signal<string[]>([]);

  private asignacionSeq = 0;

  ngOnInit(): void {
    this.cargarDatos();
  }

  private cargarDatos(): void {
    this.cargando.set(true);
    forkJoin({
      cursos: this.admin.listarCursos(),
      usuarios: this.admin.listarUsuarios(true)
    }).subscribe({
      next: ({ cursos, usuarios }) => {
        this.cursos.set(cursos.data ?? []);
        this.profesores.set((usuarios.data ?? []).filter(u => u.rol === 'PROFESOR'));
        const primero = cursos.data?.[0]?.id ?? '';
        this.cursoId.set(primero);
        if (primero) this.cargarAsignacion(primero);
        else this.cargando.set(false);
      },
      error: () => {
        this.cargando.set(false);
        this.msg.add({ severity: 'error', summary: 'Error', detail: 'No se pudieron cargar los datos de asignación' });
      }
    });
  }

  cambiarCurso(cursoId: string): void {
    this.cursoId.set(cursoId);
    this.seleccionados.set([]);
    this.asignadosOcultos.set([]);
    this.cargaAsignacionOk.set(false);
    this.cargarAsignacion(cursoId);
  }

  private cargarAsignacion(cursoId: string): void {
    const secuencia = ++this.asignacionSeq;
    this.cargando.set(true);
    this.cargaAsignacionOk.set(false);
    this.admin.listarProfesoresCurso(cursoId).subscribe({
      next: res => {
        if (secuencia !== this.asignacionSeq || cursoId !== this.cursoId()) return;
        const ids = res.data ?? [];
        const idsActivos = new Set(this.profesores().map(profesor => profesor.id));
        const ocultos = ids.filter(id => !idsActivos.has(id));
        this.seleccionados.set(ids.filter(id => idsActivos.has(id)));
        this.asignadosOcultos.set(ocultos);
        this.cargaAsignacionOk.set(true);
        this.cargando.set(false);
        if (ocultos.length > 0) {
          this.msg.add({
            severity: 'warn',
            summary: 'Asignación anterior',
            detail: `${ocultos.length} profesor(es) inactivo(s) o con otro rol no se conservan al guardar.`
          });
        }
      },
      error: err => {
        if (secuencia !== this.asignacionSeq || cursoId !== this.cursoId()) return;
        this.cargaAsignacionOk.set(false);
        this.cargando.set(false);
        this.msg.add({
          severity: 'error',
          summary: 'Error',
          detail: err?.error?.message ?? 'No se pudo consultar la asignación de la clase'
        });
      }
    });
  }

  alternarProfesor(id: string, seleccionado: boolean): void {
    if (seleccionado && !this.estaSeleccionado(id) && this.seleccionados().length >= 100) {
      this.msg.add({
        severity: 'warn',
        summary: 'Límite alcanzado',
        detail: 'Una clase admite hasta 100 profesores asignados.'
      });
      return;
    }
    this.seleccionados.update(actual => seleccionado
      ? [...new Set([...actual, id])]
      : actual.filter(profesorId => profesorId !== id));
  }

  estaSeleccionado(id: string): boolean {
    return this.seleccionados().includes(id);
  }

  guardar(): void {
    const cursoId = this.cursoId();
    if (!cursoId || this.guardando() || !this.cargaAsignacionOk()) return;

    this.guardando.set(true);
    this.admin.guardarProfesoresCurso(cursoId, this.seleccionados()).subscribe({
      next: res => {
        this.guardando.set(false);
        if (res.success) {
          this.seleccionados.set(res.data ?? []);
          this.msg.add({
            severity: 'success',
            summary: 'Asignación guardada',
            detail: 'Los profesores ya pueden revisar esta clase.'
          });
        } else {
          this.msg.add({ severity: 'error', summary: 'Error', detail: res.message ?? 'No se pudo guardar' });
        }
      },
      error: err => {
        this.guardando.set(false);
        this.msg.add({
          severity: 'error',
          summary: 'Error',
          detail: err?.error?.message ?? 'No se pudo guardar la asignación'
        });
      }
    });
  }

  nombreCurso(): string {
    return this.cursos().find(c => c.id === this.cursoId())?.titulo ?? 'la clase seleccionada';
  }
}
