import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { DialogModule } from 'primeng/dialog';
import { ToastModule } from 'primeng/toast';
import { ButtonModule } from 'primeng/button';
import { MessageService } from 'primeng/api';
import { forkJoin, Subscription } from 'rxjs';
import {
  ArchivoEntrega, CriterioEvaluado, CursoActividades, Entrega, EstadoRevision,
  EvidenciasService, ListaCotejoItem
} from '../../services/evidencias.service';
import { AuthService } from '../../services/auth.service';

type Filtro = 'PENDIENTE' | 'APROBADA' | 'RECHAZADA' | 'INCOMPLETA' | 'TODAS';
type ModoRevision = 'CALIFICAR' | 'CONFIGURAR';

interface GrupoActividad {
  leccionId: string;
  titulo: string;
  tieneLista: boolean;
  entregas: Entrega[];
}

interface GrupoClase {
  cursoId: string;
  cursoTitulo: string;
  actividades: GrupoActividad[];
}

interface CriterioEditor {
  id?: string;
  descripcion: string;
  puntos: number;
  cumplido: boolean;
  /** Ya no forma parte de la lista vigente, pero se conserva para mostrar su evaluación. */
  historico?: boolean;
}

@Component({
  selector: 'app-revisiones',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, DialogModule, ToastModule, ButtonModule],
  providers: [MessageService],
  templateUrl: './revisiones.html',
  styleUrls: ['./revisiones.scss']
})
export class RevisionesComponent implements OnInit, OnDestroy {

  private evidenciasSvc = inject(EvidenciasService);
  private auth = inject(AuthService);
  private msg = inject(MessageService);

  cargando = signal(true);
  evidencias = signal<Entrega[]>([]);
  readonly actividadesCatalogo = signal<CursoActividades[]>([]);
  filtro = signal<Filtro>('PENDIENTE');
  cursoSeleccionado = signal('');

  readonly pestanas: { label: string; value: Filtro; icon: string }[] = [
    { label: 'Pendientes', value: 'PENDIENTE', icon: 'pi pi-clock' },
    { label: 'Incompletas', value: 'INCOMPLETA', icon: 'pi pi-file-excel' },
    { label: 'Aprobadas', value: 'APROBADA', icon: 'pi pi-check-circle' },
    { label: 'Rechazadas', value: 'RECHAZADA', icon: 'pi pi-times-circle' },
    { label: 'Todas', value: 'TODAS', icon: 'pi pi-list' }
  ];

  readonly cursosDisponibles = computed(() => {
    const map = new Map<string, string>();
    this.actividadesCatalogo().forEach(curso => map.set(curso.cursoId, curso.cursoTitulo));
    this.evidencias().forEach(e => map.set(e.cursoId, e.cursoTitulo));
    return [...map.entries()].map(([id, titulo]) => ({ id, titulo }));
  });

  readonly gruposClase = computed<GrupoClase[]>(() => {
    const filtradas = this.evidencias().filter(e =>
      !this.cursoSeleccionado() || e.cursoId === this.cursoSeleccionado());
    const clases = new Map<string, GrupoClase>();
    const actividades = new Map<string, Map<string, GrupoActividad>>();

    const obtenerClase = (cursoId: string, cursoTitulo: string): GrupoClase => {
      let clase = clases.get(cursoId);
      if (!clase) {
        clase = { cursoId, cursoTitulo, actividades: [] };
        clases.set(cursoId, clase);
        actividades.set(cursoId, new Map());
      }
      return clase;
    };

    // Primero se incluyen todas las actividades asignadas, aunque no tengan
    // entregas todavía; así el docente puede preparar su lista de cotejo.
    for (const curso of this.actividadesCatalogo()) {
      if (this.cursoSeleccionado() && curso.cursoId !== this.cursoSeleccionado()) continue;
      const clase = obtenerClase(curso.cursoId, curso.cursoTitulo);
      const mapa = actividades.get(curso.cursoId)!;
      for (const actividad of curso.actividades) {
        mapa.set(actividad.leccionId, {
          leccionId: actividad.leccionId,
          titulo: actividad.leccionTitulo,
          tieneLista: actividad.tieneLista,
          entregas: []
        });
      }
    }

    for (const entrega of filtradas) {
      const clase = obtenerClase(entrega.cursoId, entrega.cursoTitulo);
      const mapa = actividades.get(entrega.cursoId)!;
      let actividad = mapa.get(entrega.leccionId);
      if (!actividad) {
        actividad = {
          leccionId: entrega.leccionId,
          titulo: entrega.leccionTitulo,
          tieneLista: false,
          entregas: []
        };
        mapa.set(entrega.leccionId, actividad);
      }
      actividad.entregas.push(entrega);
    }

    for (const clase of clases.values()) {
      const mapa = actividades.get(clase.cursoId)!;
      clase.actividades = [...mapa.values()].sort((a, b) => a.titulo.localeCompare(b.titulo));
      for (const actividad of clase.actividades) {
        actividad.entregas.sort((a, b) => a.usuarioId.localeCompare(b.usuarioId)
          || b.version - a.version);
      }
    }
    return [...clases.values()].sort((a, b) => a.cursoTitulo.localeCompare(b.cursoTitulo));
  });

  private nombres = new Map<string, string>();
  private cargaSeq = 0;
  private criteriosSeq = 0;
  private configSeq = 0;
  private cambiosSubscription?: Subscription;

  revisando = signal<Entrega | null>(null);
  retroInput = '';
  guardando = false;
  guardandoLista = false;
  modo = signal<ModoRevision>('CALIFICAR');
  criterios: CriterioEditor[] = [];
  criteriosHistoricos: CriterioEditor[] = [];

  configVisible = signal(false);
  configLeccionId = signal('');
  configTitulo = signal('');
  configCriterios: CriterioEditor[] = [];

  ngOnInit(): void {
    this.cambiosSubscription = this.evidenciasSvc.cambios$.subscribe(() => this.cargar());
    this.cargar();
  }

  ngOnDestroy(): void {
    this.cambiosSubscription?.unsubscribe();
    this.cargaSeq++;
    this.criteriosSeq++;
    this.configSeq++;
  }

  cambiarFiltro(f: Filtro): void {
    this.filtro.set(f);
    this.cargar();
  }

  cargar(): void {
    const secuencia = ++this.cargaSeq;
    this.cargando.set(true);
    this.evidencias.set([]);
    const estado = this.filtro() === 'TODAS' ? undefined : this.filtro();
    forkJoin({
      entregas: this.evidenciasSvc.listarRevisiones(estado),
      actividades: this.evidenciasSvc.listarActividades()
    }).subscribe({
      next: ({ entregas, actividades }) => {
        if (secuencia !== this.cargaSeq) return;
        this.evidencias.set(entregas.data ?? []);
        this.actividadesCatalogo.set(actividades.data ?? []);
        const cursoSeleccionado = this.cursoSeleccionado();
        if (cursoSeleccionado && !this.cursosDisponibles().some(curso => curso.id === cursoSeleccionado)) {
          this.cursoSeleccionado.set('');
        }
        this.cargando.set(false);
        this.cargarNombres();
      },
      error: () => {
        if (secuencia !== this.cargaSeq) return;
        this.cargando.set(false);
        this.msg.add({ severity: 'error', summary: 'Error', detail: 'No se pudieron cargar las entregas' });
      }
    });
  }

  private cargarNombres(): void {
    const ids = [...new Set(this.evidencias().map(e => e.usuarioId))]
      .filter(id => !this.nombres.has(id));
    if (!ids.length) return;

    // Lotes pequeños para no exceder los límites de URI de proxies y gateways.
    // auth-service admite hasta 500 ids, pero 100 mantiene la URL segura.
    for (let i = 0; i < ids.length; i += 100) {
      const lote = ids.slice(i, i + 100);
      this.auth.usuariosPorIds(lote)?.subscribe({
        next: res => {
          for (const u of res.data ?? []) {
            this.nombres.set(u.id, `${u.nombre} ${u.apellido}`.trim());
          }
        },
        error: () => { /* se conserva el nombre genérico */ }
      });
    }
  }

  nombreDe(id: string): string {
    return this.nombres.get(id) ?? 'Alumno';
  }

  abrirRevision(e: Entrega): void {
    this.revisando.set(e);
    this.retroInput = e.retroalimentacion ?? '';
    this.modo.set('CALIFICAR');
    this.cargarCriterios(e);
  }

  cerrarRevision(): void {
    this.criteriosSeq++;
    this.revisando.set(null);
    this.criterios = [];
    this.criteriosHistoricos = [];
  }

  private cargarCriterios(entrega: Entrega): void {
    const secuencia = ++this.criteriosSeq;
    this.criterios = [];
    this.criteriosHistoricos = [];
    this.evidenciasSvc.obtenerListaCotejo(entrega.leccionId).subscribe({
      next: res => {
        if (secuencia !== this.criteriosSeq || this.revisando()?.id !== entrega.id) return;
        const historicos = entrega.criterios ?? [];
        const evaluados = new Map(historicos.map(c => [c.id, c.cumplido]));
        const idsVigentes = new Set((res.data ?? []).map(item => item.id));
        this.criterios = (res.data ?? []).map(item => ({
          id: item.id,
          descripcion: item.descripcion,
          puntos: item.puntos,
          cumplido: evaluados.get(item.id) ?? false
        }));
        // Si la lista cambió, los criterios ya evaluados no desaparecen del
        // historial. Se muestran aparte y no se reenvían como criterios nuevos.
        this.criteriosHistoricos = historicos
          .filter(c => !idsVigentes.has(c.id))
          .map(c => ({
            id: c.id,
            descripcion: c.descripcion,
            puntos: c.puntos,
            cumplido: c.cumplido,
            historico: true
          }));
      },
      error: () => {
        if (secuencia !== this.criteriosSeq || this.revisando()?.id !== entrega.id) return;
        this.criterios = [];
        this.criteriosHistoricos = (entrega.criterios ?? []).map(c => ({
          id: c.id,
          descripcion: c.descripcion,
          puntos: c.puntos,
          cumplido: c.cumplido,
          historico: true
        }));
        this.msg.add({ severity: 'warn', summary: 'Lista de cotejo', detail: 'No se pudo cargar la lista de la actividad' });
      }
    });
  }

  agregarCriterio(): void {
    this.criterios.push({ descripcion: '', puntos: 1, cumplido: false });
  }

  eliminarCriterio(indice: number): void {
    this.criterios.splice(indice, 1);
  }

  abrirConfiguracion(actividad: GrupoActividad): void {
    const secuencia = ++this.configSeq;
    this.configLeccionId.set(actividad.leccionId);
    this.configTitulo.set(actividad.titulo);
    this.configCriterios = [];
    this.configVisible.set(true);

    this.evidenciasSvc.obtenerListaCotejo(actividad.leccionId).subscribe({
      next: res => {
        if (secuencia !== this.configSeq || this.configLeccionId() !== actividad.leccionId) return;
        this.configCriterios = (res.data ?? []).map(item => ({
          id: item.id,
          descripcion: item.descripcion,
          puntos: item.puntos,
          cumplido: false
        }));
      },
      error: () => {
        if (secuencia !== this.configSeq || this.configLeccionId() !== actividad.leccionId) return;
        this.configCriterios = [];
        this.msg.add({ severity: 'warn', summary: 'Lista de cotejo', detail: 'No se pudo cargar la lista de la actividad' });
      }
    });
  }

  cerrarConfiguracion(): void {
    this.configSeq++;
    this.configVisible.set(false);
  }

  agregarCriterioConfig(): void {
    this.configCriterios.push({ descripcion: '', puntos: 1, cumplido: false });
  }

  eliminarCriterioConfig(indice: number): void {
    this.configCriterios.splice(indice, 1);
  }

  guardarConfiguracion(): void {
    const leccionId = this.configLeccionId();
    if (!leccionId || this.guardandoLista) return;
    if (!this.configCriterios.length) {
      this.msg.add({ severity: 'warn', summary: 'Lista vacía', detail: 'Agrega al menos un criterio.' });
      return;
    }
    const errorCriterios = this.validarCriterios(this.configCriterios);
    if (errorCriterios) {
      this.msg.add({ severity: 'warn', summary: 'Lista inválida', detail: errorCriterios });
      return;
    }

    this.guardandoLista = true;
    this.evidenciasSvc.guardarListaCotejo(leccionId, this.configCriterios.map(c => ({
      id: c.id,
      descripcion: c.descripcion.trim(), puntos: Number(c.puntos)
    }))).subscribe({
      next: res => {
        this.guardandoLista = false;
        this.configCriterios = (res.data ?? []).map(item => ({
          id: item.id, descripcion: item.descripcion, puntos: item.puntos, cumplido: false
        }));
        this.configVisible.set(false);
        this.marcarListaConfigurada(leccionId);
        this.msg.add({ severity: 'success', summary: 'Lista guardada', detail: 'La actividad ya tiene lista de cotejo.' });
      },
      error: err => {
        this.guardandoLista = false;
        this.msg.add({ severity: 'error', summary: 'Error', detail: err?.error?.message ?? 'No se pudo guardar la lista' });
      }
    });
  }

  private marcarListaConfigurada(leccionId: string): void {
    this.actividadesCatalogo.update(cursos => cursos.map(curso => ({
      ...curso,
      actividades: curso.actividades.map(actividad =>
        actividad.leccionId === leccionId
          ? { ...actividad, tieneLista: true }
          : actividad)
    })));
  }

  guardarLista(): void {
    const entrega = this.revisando();
    if (!entrega || this.guardandoLista) return;
    if (!this.criterios.length) {
      this.msg.add({ severity: 'warn', summary: 'Lista vacía', detail: 'Agrega al menos un criterio.' });
      return;
    }
    const errorCriterios = this.validarCriterios(this.criterios);
    if (errorCriterios) {
      this.msg.add({ severity: 'warn', summary: 'Lista inválida', detail: errorCriterios });
      return;
    }

    this.guardandoLista = true;
    this.evidenciasSvc.guardarListaCotejo(entrega.leccionId, this.criterios.map(c => ({
      id: c.id,
      descripcion: c.descripcion.trim(), puntos: Number(c.puntos)
    }))).subscribe({
      next: res => {
        this.guardandoLista = false;
        const items: ListaCotejoItem[] = res.data ?? [];
        this.criterios = items.map(item => ({
          id: item.id, descripcion: item.descripcion, puntos: item.puntos, cumplido: false
        }));
        this.modo.set('CALIFICAR');
        this.marcarListaConfigurada(entrega.leccionId);
        this.msg.add({ severity: 'success', summary: 'Lista guardada', detail: 'La actividad ya tiene lista de cotejo.' });
      },
      error: err => {
        this.guardandoLista = false;
        this.msg.add({ severity: 'error', summary: 'Error', detail: err?.error?.message ?? 'No se pudo guardar la lista' });
      }
    });
  }

  private validarCriterios(criterios: CriterioEditor[]): string | null {
    if (criterios.length > 50) return 'La lista admite hasta 50 criterios.';
    if (criterios.some(c =>
      c.descripcion.trim().length < 3 || c.descripcion.trim().length > 300
      || c.puntos <= 0 || c.puntos > 1000)) {
      return 'Cada criterio debe tener entre 3 y 300 caracteres y entre 1 y 1000 puntos.';
    }
    const total = criterios.reduce((sum, c) => sum + Number(c.puntos || 0), 0);
    if (total > 10000) return 'La suma de puntos no puede superar 10000.';
    return null;
  }

  get puntosTotales(): number {
    return this.criterios.reduce((sum, c) => sum + Number(c.puntos || 0), 0);
  }

  get puntosObtenidos(): number {
    return this.criterios.filter(c => c.cumplido)
      .reduce((sum, c) => sum + Number(c.puntos || 0), 0);
  }

  get calificacionActual(): number | null {
    const entrega = this.revisando();
    // La nota persistida es la fuente de verdad histórica. Recalcular con una
    // lista vigente diferente convertiría una evaluación válida en 0/100.
    if (entrega?.puntuacion !== null && entrega?.puntuacion !== undefined) {
      return entrega.puntuacion;
    }
    if (this.criteriosHistoricos.length) return null;
    if (!this.criterios.length || this.puntosTotales <= 0) return null;
    return Math.round(this.puntosObtenidos * 100 / this.puntosTotales);
  }

  enviar(estado: EstadoRevision): void {
    const entrega = this.revisando();
    if (!entrega || this.guardando) return;

    const retro = this.retroInput.trim();
    if (estado === 'RECHAZADA' && !retro) {
      this.msg.add({ severity: 'warn', summary: 'Retroalimentación requerida', detail: 'Explica al alumno el motivo del rechazo.' });
      return;
    }
    if (!this.tieneFotoYPdf(entrega)) {
      this.msg.add({ severity: 'warn', summary: 'Entrega incompleta', detail: 'La foto y el PDF son obligatorios para calificar.' });
      return;
    }
    if (estado === 'APROBADA' && this.criterios.length === 0) {
      this.msg.add({ severity: 'warn', summary: 'Falta la lista de cotejo', detail: 'Configura los criterios antes de aprobar y calificar.' });
      return;
    }
    if (this.criterios.some(c => !c.id)) {
      this.msg.add({ severity: 'warn', summary: 'Lista pendiente', detail: 'Guarda la lista de cotejo antes de calificar.' });
      return;
    }

    this.guardando = true;
    this.evidenciasSvc.revisar(entrega.id, {
      estado,
      retroalimentacion: retro || undefined,
      criterios: this.criterios.map(c => ({ itemId: c.id!, cumplido: c.cumplido }))
    }).subscribe({
      next: () => {
        this.guardando = false;
        this.revisando.set(null);
        this.msg.add({
          severity: 'success',
          summary: 'Revisión registrada',
          detail: estado === 'APROBADA' ? 'Actividad aprobada y calificada' : 'Entrega devuelta con retroalimentación'
        });
        this.cargar();
      },
      error: err => {
        this.guardando = false;
        this.msg.add({ severity: 'error', summary: 'Error', detail: err?.error?.message ?? 'No se pudo registrar la revisión' });
      }
    });
  }

  tieneFotoYPdf(entrega: Entrega): boolean {
    return (entrega.archivos ?? []).some(a => a.tipoArchivo === 'FOTO')
      && (entrega.archivos ?? []).some(a => a.tipoArchivo === 'PDF');
  }

  fotoDe(entrega: Entrega): ArchivoEntrega | undefined {
    return (entrega.archivos ?? []).find(a => a.tipoArchivo === 'FOTO');
  }

  pdfDe(entrega: Entrega): ArchivoEntrega | undefined {
    return (entrega.archivos ?? []).find(a => a.tipoArchivo === 'PDF');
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
