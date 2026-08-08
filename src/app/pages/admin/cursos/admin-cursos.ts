import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { SelectModule } from 'primeng/select';
import { InputNumberModule } from 'primeng/inputnumber';
import { CheckboxModule } from 'primeng/checkbox';
import { ColorPickerModule } from 'primeng/colorpicker';
import { AdminService, CursoAdmin, CursoAdminRequest, NivelCurso } from '../../../services/admin.service';

@Component({
  selector: 'app-admin-cursos',
  standalone: true,
  imports: [
    CommonModule, FormsModule, ReactiveFormsModule,
    DialogModule, ConfirmDialogModule, ToastModule,
    ButtonModule, InputTextModule, TextareaModule,
    SelectModule, InputNumberModule, CheckboxModule, ColorPickerModule
  ],
  providers: [ConfirmationService, MessageService],
  templateUrl: './admin-cursos.html',
  styleUrls: ['./admin-cursos.scss']
})
export class AdminCursosComponent implements OnInit {

  private admin      = inject(AdminService);
  private fb         = inject(FormBuilder);
  private confirmSvc = inject(ConfirmationService);
  private msg        = inject(MessageService);

  cargando = signal(true);
  cursos   = signal<CursoAdmin[]>([]);

  modalVisible = signal(false);
  guardando    = signal(false);
  editandoId   = signal<string | null>(null);

  readonly niveles: { label: string; value: NivelCurso }[] = [
    { label: 'Básico',      value: 'BASICO' },
    { label: 'Intermedio',  value: 'INTERMEDIO' },
    { label: 'Avanzado',    value: 'AVANZADO' }
  ];

  readonly iconos: { label: string; value: string }[] = [
    { label: '⚡ Rayo',           value: 'pi-bolt' },
    { label: '🔧 Herramienta',    value: 'pi-wrench' },
    { label: '💡 Bombilla',       value: 'pi-lightbulb' },
    { label: '🛡 Escudo',         value: 'pi-shield' },
    { label: '🏠 Hogar',          value: 'pi-home' },
    { label: '🏭 Industria',      value: 'pi-cog' },
    { label: '☀ Solar',           value: 'pi-sun' },
    { label: '📘 Libro',          value: 'pi-book' }
  ];

  form = this.fb.group({
    titulo:      ['', [Validators.required, Validators.minLength(3), Validators.maxLength(160)]],
    descripcion: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(500)]],
    nivel:       ['BASICO' as NivelCurso, Validators.required],
    semanas:     [12, [Validators.min(1), Validators.max(104)]],
    lecciones:   [0,  [Validators.min(0), Validators.max(500)]],
    instructor:  ['Por asignar', Validators.maxLength(120)],
    icon:        ['pi-bolt'],
    color:       ['#1565c0'],
    publicado:   [true]
  });

  ngOnInit(): void { this.cargar(); }

  cargar(): void {
    this.cargando.set(true);
    this.admin.listarCursos().subscribe({
      next: (res) => {
        this.cursos.set(res.data ?? []);
        this.cargando.set(false);
      },
      error: () => {
        this.cargando.set(false);
        this.msg.add({ severity: 'error', summary: 'Error', detail: 'No se pudieron cargar los cursos' });
      }
    });
  }

  nuevoCurso(): void {
    this.editandoId.set(null);
    this.form.reset({
      titulo: '', descripcion: '', nivel: 'BASICO',
      semanas: 12, lecciones: 0, instructor: 'Por asignar',
      icon: 'pi-bolt', color: '#1565c0', publicado: true
    });
    this.modalVisible.set(true);
  }

  editarCurso(c: CursoAdmin): void {
    this.editandoId.set(c.id);
    this.form.reset({
      titulo:      c.titulo,
      descripcion: c.descripcion,
      nivel:       (c.nivelKey?.toUpperCase() as NivelCurso) ?? 'BASICO',
      semanas:     c.semanas ?? 12,
      lecciones:   c.lecciones ?? 0,
      instructor:  c.instructor ?? 'Por asignar',
      icon:        c.icon ?? 'pi-bolt',
      color:       c.color ?? '#1565c0',
      publicado:   c.publicado ?? true
    });
    this.modalVisible.set(true);
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const req = this.form.value as CursoAdminRequest;
    this.guardando.set(true);

    const obs = this.editandoId()
      ? this.admin.actualizarCurso(this.editandoId()!, req)
      : this.admin.crearCurso(req);

    obs.subscribe({
      next: (res) => {
        this.guardando.set(false);
        if (res.success) {
          this.modalVisible.set(false);
          this.msg.add({
            severity: 'success',
            summary: this.editandoId() ? 'Curso actualizado' : 'Curso creado',
            detail: res.data?.titulo ?? ''
          });
          this.cargar();
        } else {
          this.msg.add({ severity: 'error', summary: 'Error', detail: res.message ?? 'Operación fallida' });
        }
      },
      error: (err) => {
        this.guardando.set(false);
        const detail = err?.error?.message ?? err?.message ?? 'Error desconocido';
        this.msg.add({ severity: 'error', summary: 'Error', detail });
      }
    });
  }

  confirmarEliminar(c: CursoAdmin): void {
    this.confirmSvc.confirm({
      header: 'Eliminar curso',
      message: `¿Seguro que quieres eliminar "${c.titulo}"? Esta acción no se puede deshacer.`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => this.eliminar(c.id)
    });
  }

  eliminar(id: string): void {
    this.admin.eliminarCurso(id).subscribe({
      next: (res) => {
        if (res.success) {
          this.msg.add({ severity: 'success', summary: 'Curso eliminado', detail: '' });
          this.cargar();
        }
      },
      error: (err) => {
        this.msg.add({
          severity: 'error', summary: 'No se pudo eliminar',
          detail: err?.error?.message ?? 'Error desconocido'
        });
      }
    });
  }

  togglePublicado(c: CursoAdmin): void {
    this.admin.togglePublicado(c.id).subscribe({
      next: (res) => {
        if (res.success) {
          this.msg.add({
            severity: 'info', summary: 'Estado actualizado',
            detail: `"${c.titulo}" ahora está ${res.data?.publicado ? 'publicado' : 'en borrador'}.`
          });
          this.cargar();
        }
      },
      error: () => this.msg.add({ severity: 'error', summary: 'Error', detail: 'No se pudo cambiar el estado' })
    });
  }

  // Helpers UI
  nivelLabel(key: string | undefined): string {
    if (!key) return '';
    return { basico: 'Básico', intermedio: 'Intermedio', avanzado: 'Avanzado' }[key.toLowerCase()] ?? key;
  }
}
