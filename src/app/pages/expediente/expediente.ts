import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { RouterLink } from '@angular/router';
import {
  EvidenciasService, EvidenciaDetalle
} from '../../services/evidencias.service';

interface GrupoCurso {
  cursoId: string;
  cursoTitulo: string;
  evidencias: EvidenciaDetalle[];
}

/**
 * Expediente del alumno: historial completo de sus evidencias de práctica,
 * con el estado de cada revisión y la retroalimentación del profesor,
 * para consulta en cualquier momento.
 */
@Component({
  selector: 'app-expediente',
  standalone: true,
  imports: [CommonModule, ToastModule, RouterLink],
  providers: [MessageService],
  templateUrl: './expediente.html',
  styleUrls: ['./expediente.scss']
})
export class ExpedienteComponent implements OnInit {

  private evidenciasSvc = inject(EvidenciasService);
  private msg = inject(MessageService);

  cargando = signal(true);
  grupos = signal<GrupoCurso[]>([]);
  total = signal(0);
  aprobadas = signal(0);

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.evidenciasSvc.expediente().subscribe({
      next: res => {
        const lista = res.data ?? [];
        this.total.set(lista.length);
        this.aprobadas.set(lista.filter(e => e.estado === 'APROBADA').length);
        this.grupos.set(this.agruparPorCurso(lista));
        this.cargando.set(false);
      },
      error: () => {
        this.cargando.set(false);
        this.msg.add({ severity: 'error', summary: 'Error', detail: 'No se pudo cargar tu expediente' });
      }
    });
  }

  private agruparPorCurso(lista: EvidenciaDetalle[]): GrupoCurso[] {
    const mapa = new Map<string, GrupoCurso>();
    for (const e of lista) {
      const clave = e.cursoId ?? e.cursoTitulo ?? 'otros';
      if (!mapa.has(clave)) {
        mapa.set(clave, {
          cursoId: e.cursoId ?? '',
          cursoTitulo: e.cursoTitulo ?? 'Curso',
          evidencias: []
        });
      }
      mapa.get(clave)!.evidencias.push(e);
    }
    return [...mapa.values()];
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
