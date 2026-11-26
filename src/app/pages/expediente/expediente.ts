import { Component, OnDestroy, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { Subscription } from 'rxjs';
import {
  ArchivoEntrega, Entrega, EvidenciasService, TipoArchivo
} from '../../services/evidencias.service';

interface GrupoCurso {
  cursoId: string;
  cursoTitulo: string;
  entregas: Entrega[];
}

/** Expediente del alumno: versiones, archivos, lista de cotejo y calificación. */
@Component({
  selector: 'app-expediente',
  standalone: true,
  imports: [CommonModule, ToastModule],
  providers: [MessageService],
  templateUrl: './expediente.html',
  styleUrls: ['./expediente.scss']
})
export class ExpedienteComponent implements OnInit, OnDestroy {

  private evidenciasSvc = inject(EvidenciasService);
  private msg = inject(MessageService);
  private cambiosSubscription?: Subscription;
  private cargaSeq = 0;

  cargando = signal(true);
  grupos = signal<GrupoCurso[]>([]);
  total = signal(0);
  aprobadas = signal(0);

  ngOnInit(): void {
    this.cambiosSubscription = this.evidenciasSvc.cambios$.subscribe(() => this.cargar());
    this.cargar();
  }

  ngOnDestroy(): void {
    this.cambiosSubscription?.unsubscribe();
    this.cargaSeq++;
  }

  cargar(): void {
    const secuencia = ++this.cargaSeq;
    this.cargando.set(true);
    this.evidenciasSvc.expediente().subscribe({
      next: res => {
        if (secuencia !== this.cargaSeq) return;
        const lista = res.data ?? [];
        const vigentes = this.versionesVigentes(lista);
        // Los KPI resumen prácticas actuales, no cada versión histórica.
        this.total.set(vigentes.length);
        this.aprobadas.set(vigentes.filter(e => e.estado === 'APROBADA').length);
        this.grupos.set(this.agruparPorCurso(lista));
        this.cargando.set(false);
      },
      error: () => {
        if (secuencia !== this.cargaSeq) return;
        this.cargando.set(false);
        this.msg.add({ severity: 'error', summary: 'Error', detail: 'No se pudo cargar tu expediente' });
      }
    });
  }

  /** Devuelve sólo la versión vigente de cada actividad y excluye SUPERADA. */
  private versionesVigentes(lista: Entrega[]): Entrega[] {
    const porActividad = new Map<string, Entrega>();
    for (const entrega of lista) {
      if (entrega.estado === 'SUPERADA') continue;
      const clave = `${entrega.usuarioId}:${entrega.leccionId}`;
      const actual = porActividad.get(clave);
      if (!actual || entrega.version > actual.version) {
        porActividad.set(clave, entrega);
      }
    }
    return [...porActividad.values()];
  }

  private agruparPorCurso(lista: Entrega[]): GrupoCurso[] {
    const mapa = new Map<string, GrupoCurso>();
    for (const e of lista) {
      const clave = e.cursoId ?? e.cursoTitulo ?? 'otros';
      if (!mapa.has(clave)) {
        mapa.set(clave, { cursoId: e.cursoId ?? '', cursoTitulo: e.cursoTitulo ?? 'Curso', entregas: [] });
      }
      mapa.get(clave)!.entregas.push(e);
    }
    return [...mapa.values()];
  }

  archivoDe(entrega: Entrega, tipo: TipoArchivo): ArchivoEntrega | undefined {
    return (entrega.archivos ?? []).find(a => a.tipoArchivo === tipo);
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
