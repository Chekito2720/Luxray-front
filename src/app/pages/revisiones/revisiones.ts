import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { ToastModule } from 'primeng/toast';
import { ButtonModule } from 'primeng/button';
import { MessageService } from 'primeng/api';
import {
  EvidenciasService, EvidenciaDetalle, EstadoRevision
} from '../../services/evidencias.service';
import { AuthService } from '../../services/auth.service';

type Filtro = 'PENDIENTE' | 'APROBADA' | 'RECHAZADA' | 'TODAS';

/**
 * Panel de revisión docente: el profesor recibe las evidencias de práctica
 * subidas por los alumnos desde la app móvil, las revisa y marca la práctica
 * como completada (APROBADA) o la devuelve con retroalimentación (RECHAZADA).
 */
@Component({
  selector: 'app-revisiones',
  standalone: true,
  imports: [CommonModule, FormsModule, DialogModule, ToastModule, ButtonModule],
  providers: [MessageService],
  templateUrl: './revisiones.html',
  styleUrls: ['./revisiones.scss']
})
export class RevisionesComponent implements OnInit {

  private evidenciasSvc = inject(EvidenciasService);
  private auth = inject(AuthService);
  private msg = inject(MessageService);

  cargando = signal(true);
  evidencias = signal<EvidenciaDetalle[]>([]);
  filtro = signal<Filtro>('PENDIENTE');

  /** Mapa usuarioId → "Nombre Apellido" para los alumnos del panel. */
  private nombres = new Map<string, string>();

  // Estado del diálogo de revisión
  revisando = signal<EvidenciaDetalle | null>(null);
  retroInput = '';
  guardando = false;

  readonly pestanas: { label: string; value: Filtro; icon: string }[] = [
    { label: 'Pendientes', value: 'PENDIENTE', icon: 'pi pi-clock' },
    { label: 'Aprobadas', value: 'APROBADA',  icon: 'pi pi-check-circle' },
    { label: 'Rechazadas', value: 'RECHAZADA', icon: 'pi pi-times-circle' },
    { label: 'Todas',      value: 'TODAS',     icon: 'pi pi-list' }
  ];

  ngOnInit(): void { this.cargar(); }

  cambiarFiltro(f: Filtro): void {
    this.filtro.set(f);
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    const estado = this.filtro() === 'TODAS' ? undefined : this.filtro();
    this.evidenciasSvc.listarRevisiones(estado).subscribe({
      next: res => {
        this.evidencias.set(res.data ?? []);
        this.cargando.set(false);
        this.cargarNombres();
      },
      error: () => {
        this.cargando.set(false);
        this.msg.add({ severity: 'error', summary: 'Error', detail: 'No se pudieron cargar las evidencias' });
      }
    });
  }

  /** Resuelve los nombres de los alumnos que aún no están en el mapa. */
  private cargarNombres(): void {
    const ids = [...new Set(this.evidencias().map(e => e.usuarioId))]
      .filter(id => !this.nombres.has(id));
    if (!ids.length) return;
    const obs = this.auth.usuariosPorIds(ids);
    obs?.subscribe({
      next: res => {
        for (const u of res.data ?? []) {
          this.nombres.set(u.id, `${u.nombre} ${u.apellido}`.trim());
        }
      },
      error: () => { /* sin nombres: se muestra "Alumno" */ }
    });
  }

  nombreDe(id: string): string {
    return this.nombres.get(id) ?? 'Alumno';
  }

  // ── Diálogo de revisión ───────────────────────────────────────
  abrirRevision(e: EvidenciaDetalle): void {
    this.revisando.set(e);
    this.retroInput = e.retroalimentacion ?? '';
  }

  cerrarRevision(): void {
    this.revisando.set(null);
  }

  /** Registra la revisión: APROBADA (práctica completada) o RECHAZADA (con motivo). */
  enviar(estado: EstadoRevision): void {
    const e = this.revisando();
    if (!e || this.guardando) return;

    const retro = this.retroInput.trim();
    if (estado === 'RECHAZADA' && !retro) {
      this.msg.add({
        severity: 'warn',
        summary: 'Retroalimentación requerida',
        detail: 'Explica al alumno el motivo del rechazo.'
      });
      return;
    }

    this.guardando = true;
    this.evidenciasSvc.revisar(e.id, { estado, retroalimentacion: retro || undefined }).subscribe({
      next: () => {
        this.guardando = false;
        this.revisando.set(null);
        this.msg.add({
          severity: 'success',
          summary: 'Revisión registrada',
          detail: estado === 'APROBADA'
            ? 'Práctica marcada como completada'
            : 'Evidencia devuelta con retroalimentación'
        });
        this.cargar();
      },
      error: (err) => {
        this.guardando = false;
        this.msg.add({
          severity: 'error',
          summary: 'Error',
          detail: err?.error?.message || 'No se pudo registrar la revisión'
        });
      }
    });
  }

  // ── Helpers de vista ──────────────────────────────────────────
  esImagen(contentType: string): boolean {
    return contentType?.startsWith('image/');
  }

  formatearTamano(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  }

  formatearFecha(iso?: string | null): string {
    if (!iso) return '';
    return new Date(iso).toLocaleString('es-MX', {
      day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  }
}
