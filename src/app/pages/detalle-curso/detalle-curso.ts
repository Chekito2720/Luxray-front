import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import { RouterModule, ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';
import { CursosService } from '../../services/cursos.service';
import { CambioEntrega, UploadEvidenciaComponent } from '../../components/upload-evidencia/upload-evidencia';

export interface Pregunta {
  id: string;
  texto: string;
  opciones: string[];
  respuestaCorrecta: string;
}

export interface LeccionDetalle {
  id: string;
  titulo: string;
  duracion: string;
  tipo: 'video' | 'quiz' | 'lectura';
  completada: boolean;
  descripcion?: string;
  contenido?: string;
  videoUrl?: string;
  preguntas?: Pregunta[];
  /** La última versión fue aprobada por el profesor. */
  puedeCompletarEntrega?: boolean;
  /** La última versión tiene foto y PDF y espera revisión docente. */
  entregaEnRevision?: boolean;
}

export interface Seccion {
  id: string;
  titulo: string;
  lecciones: LeccionDetalle[];
}

@Component({
  selector: 'app-detalle-curso',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, UploadEvidenciaComponent],
  templateUrl: './detalle-curso.html',
  styleUrls: ['./detalle-curso.scss']
})
export class DetalleCursoComponent implements OnInit, OnDestroy {

  cursoId = '';
  curso: any = null;
  loading = true;
  error = '';
  avisoEntrega = '';
  sincronizandoProgreso = false;

  searchLeccion = '';
  secciones: Seccion[] = [];
  seccionesFiltradas: Seccion[] = [];
  leccionActiva: LeccionDetalle | null = null;

  progreso = {
    leccionesCompletadas: 0,
    totalLecciones: 0,
    porcentaje: 0
  };

  sidebarOpen = false;

  // Quiz state
  respuestasUsuario: Record<string, string> = {};
  quizEnviado = false;
  quizAprobado = false;
  puntajeObtenido = 0;

  private paramSubscription?: Subscription;
  private cargaSeq = 0;
  private progresoSeq = 0;

  constructor(
    private route: ActivatedRoute,
    private cursosService: CursosService,
    private sanitizer: DomSanitizer
  ) {}

  ngOnInit(): void {
    this.paramSubscription = this.route.paramMap.subscribe(params => {
      this.cursoId = params.get('id') ?? '';
      this.cargarCurso();
    });
  }

  ngOnDestroy(): void {
    this.paramSubscription?.unsubscribe();
    this.cargaSeq++;
    this.progresoSeq++;
  }

  cargarCurso(): void {
    const secuencia = ++this.cargaSeq;
    const cursoId = this.cursoId;
    this.loading = true;
    this.error = '';
    this.avisoEntrega = '';

    this.cursosService.getCursoPorId(cursoId).subscribe({
      next: (resp) => {
        if (secuencia !== this.cargaSeq || cursoId !== this.cursoId) return;
        if (!resp.success || !resp.data) {
          this.error = resp.message ?? 'No se pudo cargar el curso';
          this.loading = false;
          return;
        }
        // La respuesta puede venir envuelta en { curso, lecciones } o plana
        const detalle = (resp.data as any).curso
          ? resp.data
          : { curso: resp.data, lecciones: [] };
        this.curso = detalle.curso;
        this.secciones = this.agruparEnSecciones(detalle.lecciones ?? []);
        this.seccionesFiltradas = [...this.secciones];
        this.leccionActiva = this.getPrimeraLeccionPendiente();
        this.cargarProgreso(cursoId);
        this.loading = false;
      },
      error: (err) => {
        if (secuencia !== this.cargaSeq || cursoId !== this.cursoId) return;
        this.error = err?.error?.message ?? 'Error al cargar el curso';
        this.loading = false;
      }
    });
  }

  /** Agrupa lecciones en secciones basándose en seccion_id del backend. */
  private agruparEnSecciones(lecciones: any[]): Seccion[] {
    const mapa = new Map<string, Seccion>();
    for (const l of lecciones) {
      const sid = l.seccionId ?? l.seccion_id ?? 's1';
      const stitulo = l.seccionTitulo ?? l.seccion_titulo ?? 'Contenido';
      if (!mapa.has(sid)) {
        mapa.set(sid, { id: sid, titulo: stitulo, lecciones: [] });
      }
      mapa.get(sid)!.lecciones.push({
        id: l.id,
        titulo: l.titulo,
        duracion: l.duracion,
        tipo: (l.tipo ?? 'VIDEO').toLowerCase(),
        completada: !!l.completada,
        descripcion: l.descripcion,
        contenido: l.contenido,
        videoUrl: l.videoUrl ?? l.video_url
      });
    }
    // Ordena por aparición (ya vienen en orden de la BD)
    return Array.from(mapa.values());
  }

  /** Carga el progreso real del usuario desde /mis-cursos. */
  private cargarProgreso(cursoId = this.cursoId): void {
    const secuencia = ++this.progresoSeq;
    this.sincronizandoProgreso = true;
    this.cursosService.getMisCursos().subscribe({
      next: (resp) => {
        if (secuencia !== this.progresoSeq || cursoId !== this.cursoId) return;
        const m = resp.data?.find((x: any) => x.cursoId === cursoId);
        if (m) {
          this.progreso = {
            leccionesCompletadas: m.leccionesCompletadas ?? 0,
            totalLecciones: m.totalLecciones ?? this.contarLecciones(),
            porcentaje: m.porcentaje ?? 0
          };
        }
        this.sincronizandoProgreso = false;
      },
      error: () => {
        if (secuencia !== this.progresoSeq || cursoId !== this.cursoId) return;
        this.sincronizandoProgreso = false;
      }
    });
  }

  private contarLecciones(): number {
    return this.secciones.reduce((acc, s) => acc + s.lecciones.length, 0);
  }

  // ── Sidebar: filtrar lecciones ─────────────────────────────────
  filtrarLecciones(): void {
    if (!this.searchLeccion.trim()) {
      this.seccionesFiltradas = [...this.secciones];
      return;
    }
    const q = this.searchLeccion.toLowerCase();
    this.seccionesFiltradas = this.secciones
      .map(s => ({
        ...s,
        lecciones: s.lecciones.filter(l => l.titulo.toLowerCase().includes(q))
      }))
      .filter(s => s.lecciones.length > 0);
  }

  toggleSidebar(): void {
    this.sidebarOpen = !this.sidebarOpen;
  }

  closeSidebar(): void {
    this.sidebarOpen = false;
  }

  seleccionarLeccion(leccion: LeccionDetalle): void {
    this.leccionActiva = leccion;
    this.avisoEntrega = '';
    this.reiniciarQuiz();
  }

  /** Actualiza únicamente la lección que originó el evento de entrega. */
  actualizarRequisitosEntrega(cambio: CambioEntrega): void {
    const leccion = this.secciones.flatMap(seccion => seccion.lecciones)
      .find(item => item.id === cambio.leccionId);
    let cambioDeEstado = false;
    if (leccion) {
      cambioDeEstado = leccion.completada !== cambio.completada;
      leccion.puedeCompletarEntrega = cambio.puedeCompletar;
      leccion.entregaEnRevision = cambio.enRevision;
      // La aprobación docente completa la lección en el backend de forma
      // atómica. El frontend sólo refleja ese estado; no lo vuelve a escribir.
      leccion.completada = cambio.completada;
    }
    if (this.leccionActiva?.id === cambio.leccionId) {
      this.avisoEntrega = cambio.puedeCompletar
        ? ''
        : cambio.enRevision
          ? 'La entrega está en revisión docente. Podrás completar la actividad cuando sea aprobada.'
          : '';
    }
    // El agregado también se recalcula en el servidor al aprobar o reemplazar.
    if (cambioDeEstado) this.cargarProgreso();
  }

  textoBotonCompletar(): string {
    if (!this.leccionActiva) return 'ACTIVIDAD SIN ARCHIVOS';
    if (this.leccionActiva.completada) return '✓ COMPLETADO';
    if (this.leccionActiva.entregaEnRevision) return 'ESPERA LA REVISIÓN DOCENTE';
    if (!this.leccionActiva.puedeCompletarEntrega) return 'SUBE FOTO Y PDF PARA COMPLETAR';
    return 'SINCRONIZANDO APROBACIÓN…';
  }

  // ── Reconciliar el progreso ya guardado por el servidor ──────
  marcarCompletado(): void {
    if (!this.leccionActiva || this.leccionActiva.completada || this.sincronizandoProgreso) return;
    if (!this.leccionActiva.puedeCompletarEntrega) {
      this.avisoEntrega = this.leccionActiva.entregaEnRevision
        ? 'La entrega está en revisión docente. Podrás completar la actividad cuando sea aprobada.'
        : 'Primero sube la foto y el PDF de la práctica y espera la aprobación del profesor.';
      return;
    }
    // El endpoint de completar ya no se usa: al aprobar, el backend marca la
    // lección y recalcula el progreso dentro de la misma transacción.
    this.leccionActiva.completada = true;
    this.avisoEntrega = '';
    this.cargarProgreso();
  }

  // ── Quiz ───────────────────────────────────────────────────────
  seleccionarRespuesta(preguntaId: string, opcion: string): void {
    this.respuestasUsuario[preguntaId] = opcion;
  }

  todasRespondidas(): boolean {
    if (!this.leccionActiva) return false;
    return this.obtenerPreguntas(this.leccionActiva).every(p => !!this.respuestasUsuario[p.id]);
  }

  enviarQuiz(): void {
    if (!this.leccionActiva?.preguntas) return;
    this.puntajeObtenido = this.leccionActiva.preguntas.filter(
      p => this.respuestasUsuario[p.id] === p.respuestaCorrecta
    ).length;
    const total = this.leccionActiva.preguntas.length;
    this.quizAprobado = this.puntajeObtenido >= Math.ceil(total * 0.7);
    this.quizEnviado = true;
    if (this.quizAprobado && !this.leccionActiva.completada) {
      if (!this.leccionActiva.puedeCompletarEntrega) {
        this.avisoEntrega = this.leccionActiva.entregaEnRevision
          ? 'Aprobaste el cuestionario; la entrega está en revisión docente.'
          : 'Aprobaste el cuestionario, pero falta subir la foto y el PDF y obtener la aprobación del profesor.';
        return;
      }
      // La entrega aprobada ya completó la lección en el servidor. Evitamos
      // una segunda escritura local o un POST que pudiera duplicar avance.
      this.avisoEntrega = '';
      this.leccionActiva.completada = true;
      this.cargarProgreso();
    }
  }

  reiniciarQuiz(): void {
    this.respuestasUsuario = {};
    this.quizEnviado = false;
    this.quizAprobado = false;
    this.puntajeObtenido = 0;
  }

  // ── Helpers ───────────────────────────────────────────────────
  private getPrimeraLeccionPendiente(): LeccionDetalle | null {
    for (const s of this.secciones) {
      const pendiente = s.lecciones.find(l => !l.completada);
      if (pendiente) return pendiente;
    }
    return this.secciones[0]?.lecciones[0] ?? null;
  }

  // Preguntas genéricas para lecciones tipo QUIZ que no traigan preguntas.
  // Sirve para que el quiz siga funcionando aunque el backend aún no exponga
  // el banco de preguntas por lección.
  generarPreguntasDemo(leccionTitulo: string): Pregunta[] {
    return [
      {
        id: 'q1',
        texto: `¿Cuál es el objetivo principal de la lección "${leccionTitulo}"?`,
        opciones: [
          'Comprender los conceptos fundamentales del tema',
          'Memorizar datos sin aplicación práctica',
          'Evitar el uso de herramientas especializadas',
          'Ninguno de los anteriores'
        ],
        respuestaCorrecta: 'Comprender los conceptos fundamentales del tema'
      },
      {
        id: 'q2',
        texto: '¿Por qué es importante la seguridad eléctrica en este tema?',
        opciones: [
          'Para evitar accidentes y cumplir con la NOM-001-SEDE',
          'No es relevante',
          'Solo aplica en instalaciones industriales',
          'Únicamente para electricistas certificados'
        ],
        respuestaCorrecta: 'Para evitar accidentes y cumplir con la NOM-001-SEDE'
      },
      {
        id: 'q3',
        texto: '¿Qué herramienta es indispensable para esta lección?',
        opciones: [
          'Multímetro calibrado',
          'Martillo',
          'Llave stilson',
          'Pinzas de presión'
        ],
        respuestaCorrecta: 'Multímetro calibrado'
      }
    ];
  }

  obtenerPreguntas(leccion: LeccionDetalle): Pregunta[] {
    // Usa preguntas del backend si existen, si no genera demo
    if (leccion.preguntas && leccion.preguntas.length > 0) return leccion.preguntas;
    return this.generarPreguntasDemo(leccion.titulo);
  }

  /**
   * Renderiza el contenido markdown de una lectura como HTML seguro.
   * Soporta: # / ## / ###, **negrita**, *cursiva*, `código`, listas -, > citas,
   * tablas básicas con | y fórmulas LaTeX $$...$$ se renderizan tal cual.
   * NO usa [innerHTML] con contenido del usuario; sanitiza etiquetas permitidas.
   */
  renderContenido(md: string | undefined): string {
    if (!md) return '';
    const escapeHtml = (s: string) =>
      s.replace(/&/g, '&').replace(/</g, '<').replace(/>/g, '>');

    const lines = md.split('\n');
    const out: string[] = [];
    let inTable = false;
    let tableHeader = false;
    let inList = false;
    let inOl = false;

    const closeLists = () => {
      if (inList) { out.push('</ul>'); inList = false; }
      if (inOl)   { out.push('</ol>'); inOl = false; }
    };

    for (let raw of lines) {
      const line = raw.trimEnd();

      // Bloques de código fenced ```
      if (line.startsWith('```')) { continue; }

      // Tablas markdown
      if (line.startsWith('|') && line.endsWith('|')) {
        if (!inTable) { inTable = true; tableHeader = true; out.push('<table class="md-table"><thead>'); }
        const cells = line.split('|').slice(1, -1).map(c => c.trim());
        if (cells.every(c => /^-+$/.test(c))) { out.push('</thead><tbody>'); tableHeader = false; continue; }
        out.push('<tr>' + cells.map(c => {
          const tag = tableHeader ? 'th' : 'td';
          return `<${tag}>${this.inline(escapeHtml(c))}</${tag}>`;
        }).join('') + '</tr>');
        continue;
      } else if (inTable) {
        out.push('</tbody></table>'); inTable = false;
      }

      // Encabezados
      const h = line.match(/^(#{1,4})\s+(.+)$/);
      if (h) {
        closeLists();
        out.push(`<h${h[1].length}>${this.inline(escapeHtml(h[2]))}</h${h[1].length}>`);
        continue;
      }

      // Citas
      if (line.startsWith('> ')) {
        closeLists();
        out.push(`<blockquote>${this.inline(escapeHtml(line.slice(2)))}</blockquote>`);
        continue;
      }

      // Lista desordenada
      if (/^[-*]\s+/.test(line)) {
        if (!inList) { closeLists(); out.push('<ul>'); inList = true; }
        out.push(`<li>${this.inline(escapeHtml(line.replace(/^[-*]\s+/, '')))}</li>`);
        continue;
      }

      // Lista ordenada
      if (/^\d+\.\s+/.test(line)) {
        if (!inOl) { closeLists(); out.push('<ol>'); inOl = true; }
        out.push(`<li>${this.inline(escapeHtml(line.replace(/^\d+\.\s+/, '')))}</li>`);
        continue;
      }

      // Línea vacía: párrafo / cierre listas
      if (line.trim() === '') { closeLists(); continue; }

      // Párrafo normal
      closeLists();
      out.push(`<p>${this.inline(escapeHtml(line))}</p>`);
    }

    closeLists();
    if (inTable) out.push('</tbody></table>');
    return out.join('\n');
  }

  /** Aplica negrita, cursiva, código, latex inline a una línea ya escapada. */
  private inline(text: string): string {
    return text
      // **negrita**
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      // *cursiva* (no dentro de **)
      .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
      // `código`
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      // $$ ... $$ (LaTeX inline; se renderiza tal cual con KaTeX si está disponible)
      .replace(/\$\$([^$]+)\$\$/g, '<code class="latex">$$$1$$</code>');
  }

  /**
   * Extrae el ID de un video de YouTube de varias formas de URL.
   * Soporta:
   *   https://www.youtube.com/watch?v=ID
   *   https://youtu.be/ID
   *   https://www.youtube.com/embed/ID
   *   ID crudo (11 caracteres)
   */
  extraerYoutubeId(url: string | undefined): string | null {
    if (!url) return null;
    const s = url.trim();
    let m = s.match(/[?&]v=([A-Za-z0-9_-]{11})/);
    if (m) return m[1];
    m = s.match(/youtu\.be\/([A-Za-z0-9_-]{11})/);
    if (m) return m[1];
    m = s.match(/embed\/([A-Za-z0-9_-]{11})/);
    if (m) return m[1];
    if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
    return null;
  }

  /** Devuelve la URL embed sanitizada para iframe de YouTube. */
  youtubeEmbed(url: string | undefined): SafeResourceUrl | null {
    const id = this.extraerYoutubeId(url);
    if (!id) return null;
    return this.sanitizer.bypassSecurityTrustResourceUrl(
      `https://www.youtube.com/embed/${id}`
    );
  }
}
