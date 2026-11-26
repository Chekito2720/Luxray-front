import {
  Component, ElementRef, EventEmitter, Input, OnChanges, OnDestroy, OnInit, Output,
  SimpleChanges, ViewChild
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Capacitor } from '@capacitor/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import {
  ArchivoEntrega, Entrega, EvidenciasService, InitUploadResp,
  ListaCotejoItem, ParteCompletada, TipoArchivo
} from '../../services/evidencias.service';
import { AuthService } from '../../services/auth.service';

export interface CambioEntrega {
  leccionId: string;
  puedeCompletar: boolean;
  enRevision: boolean;
  /** El servidor ya completó la lección al aprobarse la entrega vigente. */
  completada: boolean;
}

export interface ArchivoPendiente {
  blob: Blob;
  meta: { nombreArchivo: string; contentType: string };
  tipo: TipoArchivo;
  /** Ya fue registrado en el servidor; no se vuelve a subir al reintentar. */
  registrado?: boolean;
}

@Component({
  selector: 'app-upload-evidencia',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './upload-evidencia.html',
  styleUrls: ['./upload-evidencia.scss']
})
export class UploadEvidenciaComponent implements OnInit, OnChanges, OnDestroy {

  @Input({ required: true }) leccionId = '';
  @Input() leccionTitulo = '';
  @Output() entregaCambiada = new EventEmitter<CambioEntrega>();

  esNativo = false;
  esMovil = false;
  esAlumno = false;

  subiendo = false;
  progreso = 0;
  estadoTexto = '';
  error = '';

  private readonly MAX_FOTO = 100 * 1024 * 1024;
  private readonly MAX_PDF = 100 * 1024 * 1024;
  private readonly MAX_VIDEO = 500 * 1024 * 1024;

  listaEntregas: Entrega[] = [];
  listaCotejo: ListaCotejoItem[] = [];

  /** Archivos preparados localmente; no crean otra versión hasta confirmar. */
  pendientesReemplazo: ArchivoPendiente[] = [];
  confirmandoReemplazo = false;

  @ViewChild('fileFoto') fileFoto!: ElementRef<HTMLInputElement>;
  @ViewChild('fileGaleria') fileGaleria!: ElementRef<HTMLInputElement>;
  @ViewChild('filePdf') filePdf!: ElementRef<HTMLInputElement>;
  @ViewChild('videoCamara') videoCamara?: ElementRef<HTMLVideoElement>;

  camaraAbierta = false;
  private stream: MediaStream | null = null;
  private initialized = false;
  private cargaSeq = 0;
  private checklistSeq = 0;
  private operacionSeq = 0;
  private camaraSeq = 0;
  private estadoTimer?: ReturnType<typeof setTimeout>;
  private revisionTimer?: ReturnType<typeof setTimeout>;
  private readonly INTERVALO_REVISION_MS = 15_000;

  constructor(private evidencias: EvidenciasService, private auth: AuthService) { }

  ngOnInit(): void {
    this.esNativo = Capacitor.isNativePlatform();
    this.esMovil = this.esNativo || this.detectarMovil();
    this.esAlumno = this.auth.usuario()?.rol === 'USER';
    this.initialized = true;
    if (this.leccionId) this.cargarActividad();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (!this.initialized || !changes['leccionId'] || changes['leccionId'].firstChange) return;
    this.camaraSeq++;
    this.cerrarCamara(false);
    this.listaEntregas = [];
    this.listaCotejo = [];
    this.pendientesReemplazo = [];
    this.confirmandoReemplazo = false;
    this.operacionSeq++;
    if (this.revisionTimer) clearTimeout(this.revisionTimer);
    this.subiendo = false;
    this.progreso = 0;
    this.estadoTexto = '';
    this.error = '';
    this.entregaCambiada.emit({
      leccionId: this.leccionId,
      puedeCompletar: false,
      enRevision: false,
      completada: false
    });
    this.cargarActividad();
  }

  ngOnDestroy(): void {
    this.operacionSeq++;
    this.camaraSeq++;
    this.cargaSeq++;
    this.checklistSeq++;
    if (this.estadoTimer) clearTimeout(this.estadoTimer);
    if (this.revisionTimer) clearTimeout(this.revisionTimer);
    this.cerrarCamara();
  }

  private cargarActividad(): void {
    if (!this.leccionId) return;
    this.cargarEvidencias(this.leccionId);
    this.cargarListaCotejo(this.leccionId);
  }

  private detectarMovil(): boolean {
    const ua = navigator.userAgent;
    const uaMovil = /Android|iPhone|iPad|iPod|Opera Mini|IEMobile|Mobile/i.test(ua);
    const tablet = /iPad|Tablet|PlayBook|Silk/i.test(ua)
      || (/Android/i.test(ua) && !/Mobile/i.test(ua));
    const touch = (navigator.maxTouchPoints ?? 0) > 1 && window.innerWidth <= 1024;
    return uaMovil || tablet || touch;
  }

  cargarEvidencias(leccionId = this.leccionId): void {
    const secuencia = ++this.cargaSeq;
    this.evidencias.listar(leccionId).subscribe({
      next: (resp) => {
        if (secuencia !== this.cargaSeq || leccionId !== this.leccionId) return;
        this.listaEntregas = resp.data ?? [];
        this.emitirEstadoEntrega(leccionId);
        this.programarRevisionEntrega();
      },
      error: () => {
        if (secuencia !== this.cargaSeq || leccionId !== this.leccionId) return;
        // Un fallo de red no debe convertir una entrega aprobada en pendiente.
        if (!this.listaEntregas.length) {
          this.listaEntregas = [];
          this.emitirEstadoEntrega(leccionId);
        } else {
          // Conserva la entrega conocida y vuelve a programar la consulta.
          this.programarRevisionEntrega();
        }
      }
    });
  }

  private emitirEstadoEntrega(leccionId: string): void {
    const aprobada = this.puedeCompletar;
    this.entregaCambiada.emit({
      leccionId,
      puedeCompletar: aprobada,
      enRevision: this.enRevision,
      completada: aprobada
    });
  }

  /** Consulta periódicamente una entrega pendiente para detectar la aprobación. */
  private programarRevisionEntrega(): void {
    if (this.revisionTimer) clearTimeout(this.revisionTimer);
    this.revisionTimer = undefined;
    const leccionId = this.leccionId;
    if (!leccionId || !this.enRevision || this.subiendo) return;
    this.revisionTimer = setTimeout(() => {
      this.revisionTimer = undefined;
      if (leccionId === this.leccionId) this.cargarEvidencias();
    }, this.INTERVALO_REVISION_MS);
  }

  cargarListaCotejo(leccionId = this.leccionId): void {
    const secuencia = ++this.checklistSeq;
    this.evidencias.obtenerListaCotejo(leccionId).subscribe({
      next: (resp) => {
        if (secuencia !== this.checklistSeq || leccionId !== this.leccionId) return;
        this.listaCotejo = resp.data ?? [];
      },
      error: () => {
        if (secuencia !== this.checklistSeq || leccionId !== this.leccionId) return;
        this.listaCotejo = [];
      }
    });
  }

  /** Entrega vigente: la versión más alta que aún no fue reemplazada. */
  get entregaVigente(): Entrega | null {
    return this.listaEntregas
      .filter(entrega => entrega.estado !== 'SUPERADA')
      .sort((a, b) => b.version - a.version)[0] ?? null;
  }

  get ultimaEntrega(): Entrega | null {
    return this.entregaVigente;
  }

  /** Una entrega completa requiere confirmación antes de crear otra versión. */
  get esReemplazo(): boolean {
    const entrega = this.entregaVigente;
    return !!entrega && this.tieneTipo(entrega, 'FOTO') && this.tieneTipo(entrega, 'PDF');
  }

  get hayReemplazoPreparado(): boolean {
    return this.pendientesReemplazo.length > 0;
  }

  get puedeConfirmarReemplazo(): boolean {
    if (this.subiendo || this.confirmandoReemplazo) return false;
    const pendiente = (tipo: TipoArchivo) =>
      this.pendientesReemplazo.some(archivo => archivo.tipo === tipo);
    return pendiente('FOTO') && pendiente('PDF');
  }

  get puedeCancelarReemplazo(): boolean {
    return !this.subiendo
      && !this.confirmandoReemplazo
      && this.pendientesReemplazo.some(archivo => !archivo.registrado);
  }

  pendienteDe(tipo: TipoArchivo): ArchivoPendiente | undefined {
    return this.pendientesReemplazo.find(archivo => archivo.tipo === tipo);
  }

  get puedeCompletar(): boolean {
    const entrega = this.ultimaEntrega;
    return !!entrega
      && entrega.estado === 'APROBADA'
      && this.tieneTipo(entrega, 'FOTO')
      && this.tieneTipo(entrega, 'PDF');
  }

  get enRevision(): boolean {
    const entrega = this.ultimaEntrega;
    return !!entrega
      && entrega.estado === 'PENDIENTE'
      && this.tieneTipo(entrega, 'FOTO')
      && this.tieneTipo(entrega, 'PDF');
  }

  tieneTipo(entrega: Entrega, tipo: TipoArchivo): boolean {
    return (entrega.archivos ?? []).some(a => a.tipoArchivo === tipo);
  }

  archivoDe(entrega: Entrega, tipo: TipoArchivo): ArchivoEntrega | undefined {
    return (entrega.archivos ?? []).find(a => a.tipoArchivo === tipo);
  }

  /* ── Captura de foto ── */
  tomarFoto(): void {
    if (this.esNativo) {
      this.tomarFotoNativo();
      return;
    }
    if (window.isSecureContext && !!navigator.mediaDevices?.getUserMedia) {
      this.abrirCamaraWeb();
      return;
    }
    this.resetEstado();
    this.fileFoto?.nativeElement.click();
  }

  private async abrirCamaraWeb(): Promise<void> {
    this.resetEstado();
    const leccionId = this.leccionId;
    const secuencia = ++this.camaraSeq;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false
      });
      if (secuencia !== this.camaraSeq || leccionId !== this.leccionId) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      this.stream = stream;
      this.camaraAbierta = true;
      setTimeout(() => {
        if (secuencia !== this.camaraSeq || leccionId !== this.leccionId) return;
        if (this.videoCamara?.nativeElement) {
          this.videoCamara.nativeElement.srcObject = this.stream;
          this.videoCamara.nativeElement.play().catch(() => { });
        }
      }, 50);
    } catch {
      if (secuencia !== this.camaraSeq || leccionId !== this.leccionId) return;
      this.camaraAbierta = false;
      this.fileFoto?.nativeElement.click();
    }
  }

  async capturarFoto(): Promise<void> {
    const video = this.videoCamara?.nativeElement;
    if (!video || !video.videoWidth) return;

    const leccionId = this.leccionId;
    const secuencia = this.camaraSeq;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0);

    const blob = await new Promise<Blob | null>(res => canvas.toBlob(res, 'image/jpeg', 0.9));
    this.cerrarCamara(false);
    if (secuencia !== this.camaraSeq || leccionId !== this.leccionId) return;
    if (!blob) { this.fallar('No se pudo procesar la foto'); return; }

    await this.prepararArchivo(blob, {
      nombreArchivo: `practica-${Date.now()}.jpeg`,
      contentType: 'image/jpeg'
    }, 'FOTO', leccionId);
  }

  cerrarCamara(invalidate = true): void {
    if (invalidate) this.camaraSeq++;
    this.stream?.getTracks().forEach(t => t.stop());
    this.stream = null;
    this.camaraAbierta = false;
  }

  private async tomarFotoNativo(): Promise<void> {
    const leccionId = this.leccionId;
    try {
      this.resetEstado();
      const foto = await Camera.getPhoto({
        quality: 85,
        resultType: CameraResultType.Uri,
        source: CameraSource.Camera,
        width: 1920
      });
      if (leccionId !== this.leccionId) return;
      const blob = await this.urlABlob(foto.webPath ?? '');
      if (leccionId !== this.leccionId) return;
      const ext = foto.format ?? 'jpeg';
      await this.prepararArchivo(blob, {
        nombreArchivo: `practica-${Date.now()}.${ext}`,
        contentType: `image/${ext === 'png' ? 'png' : 'jpeg'}`
      }, 'FOTO', leccionId);
    } catch (e: any) {
      if (leccionId !== this.leccionId) return;
      if (e?.message?.toLowerCase().includes('cancel')) { this.resetEstado(); return; }
      this.fallar(e?.message ?? 'No se pudo capturar la foto');
    }
  }

  elegirDeGaleria(): void {
    if (this.esNativo) {
      this.elegirDeGaleriaNativo();
    } else {
      this.resetEstado();
      this.fileGaleria?.nativeElement.click();
    }
  }

  private async elegirDeGaleriaNativo(): Promise<void> {
    const leccionId = this.leccionId;
    try {
      this.resetEstado();
      const fotos = await Camera.pickImages({ limit: 1, quality: 85, width: 1920 });
      if (!fotos.photos?.length || leccionId !== this.leccionId) return;
      const blob = await this.urlABlob(fotos.photos[0].webPath ?? '');
      if (leccionId !== this.leccionId) return;
      await this.prepararArchivo(blob, {
        nombreArchivo: `practica-${Date.now()}.jpeg`,
        contentType: 'image/jpeg'
      }, 'FOTO', leccionId);
    } catch (e: any) {
      if (leccionId !== this.leccionId) return;
      if (e?.message?.toLowerCase().includes('cancel')) { this.resetEstado(); return; }
      this.fallar(e?.message ?? 'No se pudo elegir la imagen');
    }
  }

  abrirSelectorFoto(event: Event): void {
    this.resetEstado();
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    const contentType = this.tipoMIMEArchivo(file);
    const tipo: TipoArchivo = contentType.startsWith('video/') ? 'VIDEO' : 'FOTO';
    if (!this.tipoPermitido(tipo, contentType)) {
      this.fallar('Usa JPG, PNG, WebP, MP4, WebM o MOV.');
      input.value = '';
      return;
    }
    this.prepararArchivo(file, {
      nombreArchivo: this.generarNombre(file.name, tipo),
      contentType
    }, tipo);
    input.value = '';
  }

  abrirSelectorPdf(event: Event): void {
    this.resetEstado();
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    const extension = (file.name.split('.').pop() ?? '').toLowerCase();
    const mimePdf = file.type === 'application/pdf'
      || file.type === 'application/octet-stream'
      || file.type === '';
    if (!mimePdf || extension !== 'pdf') {
      this.fallar('El documento de la práctica debe ser un archivo PDF válido.');
      input.value = '';
      return;
    }
    if (file.size > this.MAX_PDF) {
      this.fallar('El PDF supera el límite de 100 MB.');
      input.value = '';
      return;
    }

    this.prepararArchivo(file, {
      nombreArchivo: this.generarNombre(file.name, 'PDF'),
      contentType: 'application/pdf'
    }, 'PDF');
    input.value = '';
  }

  private tipoMIMEArchivo(file: File): string {
    if (file.type) return file.type;
    const ext = (file.name.split('.').pop() ?? '').toLowerCase();
    if (['jpg', 'jpeg'].includes(ext)) return 'image/jpeg';
    if (ext === 'png') return 'image/png';
    if (ext === 'webp') return 'image/webp';
    if (['mp4', 'm4v'].includes(ext)) return 'video/mp4';
    if (ext === 'webm') return 'video/webm';
    if (['mov', 'qt'].includes(ext)) return 'video/quicktime';
    return '';
  }

  private tipoPermitido(tipo: TipoArchivo, contentType: string): boolean {
    if (tipo === 'FOTO') return ['image/jpeg', 'image/png', 'image/webp'].includes(contentType);
    if (tipo === 'PDF') return contentType === 'application/pdf';
    return ['video/mp4', 'video/webm', 'video/quicktime'].includes(contentType);
  }

  private generarNombre(original: string, tipo: TipoArchivo): string {
    const corto = original.length > 24
      ? original.slice(0, 20) + '.' + (original.split('.').pop() ?? 'bin')
      : original;
    const prefijo = tipo === 'PDF' ? 'pdf' : tipo === 'VIDEO' ? 'video' : 'foto';
    return `${prefijo}-${Date.now().toString(36)}-${corto}`;
  }

  /**
   * Prepara un archivo. En una entrega completa sólo queda en memoria hasta
   * que el usuario confirma el reemplazo; aún no se solicita ninguna URL de
   * subida ni se crea otra versión.
   */
  private async prepararArchivo(
    blob: Blob,
    meta: { nombreArchivo: string; contentType: string },
    tipoArchivo: TipoArchivo,
    leccionId = this.leccionId
  ): Promise<void> {
    if (!leccionId || leccionId !== this.leccionId) {
      this.fallar('No se pudo identificar la actividad.');
      return;
    }
    const errorArchivo = this.validarArchivo(blob, meta.contentType, tipoArchivo);
    if (errorArchivo) {
      this.fallar(errorArchivo);
      return;
    }

    if (this.esReemplazo || this.hayReemplazoPreparado) {
      const yaRegistrado = this.pendientesReemplazo.find(
        archivo => archivo.tipo === tipoArchivo && archivo.registrado
      );
      if (yaRegistrado) {
        this.error = 'Ese archivo ya fue registrado en la nueva versión; no se volverá a subir.';
        return;
      }
      const pendiente: ArchivoPendiente = { blob, meta, tipo: tipoArchivo };
      this.pendientesReemplazo = [
        ...this.pendientesReemplazo.filter(archivo => archivo.tipo !== tipoArchivo),
        pendiente
      ];
      this.error = '';
      this.progreso = 0;
      this.subiendo = false;
      this.estadoTexto = this.esReemplazo
        ? 'Archivo preparado. Completa foto y PDF y confirma el reemplazo.'
        : 'Archivo preparado. Falta registrar el resto del reemplazo.';
      return;
    }

    await this.subirMultipart(blob, meta, tipoArchivo, leccionId);
  }

  /** Confirma explícitamente el reemplazo y registra todos los archivos pendientes. */
  async confirmarReemplazo(): Promise<void> {
    if (!this.puedeConfirmarReemplazo || this.confirmandoReemplazo) return;
    const leccionId = this.leccionId;
    const operacion = ++this.operacionSeq;
    this.confirmandoReemplazo = true;
    this.subiendo = true;
    this.error = '';
    this.estadoTexto = 'Confirmando reemplazo…';

    const prioridad: TipoArchivo[] = ['FOTO', 'PDF', 'VIDEO'];
    const archivos = [...this.pendientesReemplazo].sort(
      (a, b) => prioridad.indexOf(a.tipo) - prioridad.indexOf(b.tipo)
    );

    try {
      for (const archivo of archivos) {
        if (archivo.registrado) continue;
        const resultado = await this.subirMultipart(
          archivo.blob,
          archivo.meta,
          archivo.tipo,
          leccionId,
          operacion,
          true
        );
        if (!resultado) {
          this.estadoTexto = 'El reemplazo quedó incompleto. Revisa el error y reintenta.';
          return;
        }
        archivo.registrado = true;
      }

      this.pendientesReemplazo = [];
      this.estadoTexto = 'Reemplazo enviado: la nueva versión está en revisión docente.';
      this.progreso = 100;
      this.evidencias.notificarCambio(leccionId, 'REEMPLAZO');
      this.cargarEvidencias(leccionId);
    } finally {
      this.confirmandoReemplazo = false;
      this.subiendo = false;
    }
  }

  /** Descarta archivos preparados antes de iniciar el reemplazo. */
  cancelarReemplazo(): void {
    if (!this.puedeCancelarReemplazo) return;
    this.pendientesReemplazo = [];
    this.resetEstado();
  }

  private validarArchivo(blob: Blob, contentType: string, tipo: TipoArchivo): string | null {
    const max = tipo === 'VIDEO'
      ? this.MAX_VIDEO
      : tipo === 'PDF' ? this.MAX_PDF : this.MAX_FOTO;
    if (!this.tipoPermitido(tipo, contentType)) return 'Tipo de archivo no permitido.';
    if (blob.size <= 0) return 'El archivo está vacío.';
    if (blob.size > max) {
      return `El archivo supera el límite de ${Math.round(max / (1024 * 1024))} MB.`;
    }
    return null;
  }

  /* ── Subida Multipart con URLs prefirmadas ── */
  private readonly reintentos = [3, 7, 15, 30, 60];

  private async subirParteConReintentos(
    indice: number, total: number, url: string, blob: Blob,
    onParteProgreso: (pct: number) => void,
    puedeActualizar: () => boolean = () => true
  ): Promise<string> {
    let ultimoError: any = null;
    for (let intento = 0; intento <= this.reintentos.length; intento++) {
      try {
        const etag = await this.evidencias.subirParte(url, blob, pct => {
          if (puedeActualizar()) onParteProgreso(pct);
        });
        if (intento > 0 && puedeActualizar()) {
          this.estadoTexto = `Conexión restablecida ✓ parte ${indice + 1}/${total}`;
        }
        return etag;
      } catch (e: any) {
        ultimoError = e;
        if (intento === this.reintentos.length) break;
        const espera = this.reintentos[intento];
        if (puedeActualizar()) {
          this.estadoTexto = `⚠ Sin conexión. Reintentando parte ${indice + 1}/${total} en ${espera}s…`;
        }
        await this.esperar(espera * 1000);
      }
    }
    throw ultimoError ?? new Error('La parte no pudo subirse');
  }

  private esperar(ms: number): Promise<void> {
    return new Promise(res => setTimeout(res, ms));
  }

  private async subirMultipart(
    blob: Blob,
    meta: { nombreArchivo: string; contentType: string },
    tipoArchivo: TipoArchivo,
    leccionId = this.leccionId,
    operacionExistente?: number,
    mantenerSubiendo = false
  ): Promise<Entrega | null> {
    const operacion = operacionExistente ?? ++this.operacionSeq;
    if (!leccionId || leccionId !== this.leccionId) {
      this.fallar('No se pudo identificar la actividad.');
      return null;
    }
    this.subiendo = true;
    this.estadoTexto = 'Solicitando URL de subida…';
    this.error = '';
    let init: InitUploadResp | null = null;

    const errorArchivo = this.validarArchivo(blob, meta.contentType, tipoArchivo);
    if (errorArchivo) {
      this.fallar(errorArchivo);
      return null;
    }

    try {
      const resp = await this.evidencias.primera(this.evidencias.iniciar(leccionId, {
        nombreArchivo: meta.nombreArchivo,
        contentType: meta.contentType,
        tamanoBytes: blob.size,
        tipoArchivo
      }));
      if (!resp.success || !resp.data) throw new Error(resp.message ?? 'No se pudo iniciar la subida');
      init = resp.data;
      const info = init;

      const chunks = this.evidencias.partirBlob(blob, info.tamanoParte);
      const partes: ParteCompletada[] = [];
      this.estadoTexto = `Subiendo 0/${chunks.length} partes…`;

      for (let i = 0; i < chunks.length; i++) {
        const def = info.partes[i];
        const etag = await this.subirParteConReintentos(
          i, chunks.length, def.url, chunks[i],
          (pct) => this.progreso = Math.round(((i + pct) / chunks.length) * 100),
          () => operacion === this.operacionSeq && leccionId === this.leccionId
        );
        partes.push({ numeroParte: def.numeroParte, etag });
        if (operacion === this.operacionSeq && leccionId === this.leccionId) {
          this.estadoTexto = `Subiendo ${i + 1}/${chunks.length} partes…`;
          this.progreso = Math.round(((i + 1) / chunks.length) * 100);
        }
      }

      if (operacion === this.operacionSeq && leccionId === this.leccionId) {
        this.estadoTexto = 'Finalizando…';
      }
      const done = await this.evidencias.primera(this.evidencias.completar(leccionId, {
        uploadId: info.uploadId,
        clave: info.clave,
        nombreArchivo: meta.nombreArchivo,
        contentType: meta.contentType,
        tamanoBytes: blob.size,
        tipoArchivo,
        partes
      }));
      if (!done.success || !done.data) throw new Error(done.message ?? 'No se pudo registrar la entrega');

      const versionActual = done.data;
      const archivosListos = this.tieneTipo(versionActual, 'FOTO')
        && this.tieneTipo(versionActual, 'PDF');
      const aprobada = versionActual.estado === 'APROBADA';
      this.entregaCambiada.emit({
        leccionId,
        puedeCompletar: aprobada && archivosListos,
        enRevision: archivosListos && !aprobada,
        completada: aprobada && archivosListos
      });

      if (operacion === this.operacionSeq && leccionId === this.leccionId) {
        this.listaEntregas = [
          versionActual,
          ...this.listaEntregas.filter(entrega => entrega.id !== versionActual.id)
        ];
        this.estadoTexto = archivosListos
          ? 'Foto y PDF registrados: actividad enviada a revisión docente'
          : 'Archivo registrado: aún falta el otro archivo obligatorio';
        this.progreso = 100;
      }

      if (!mantenerSubiendo) {
        this.subiendo = false;
        this.programarLimpiarEstado();
        this.evidencias.notificarCambio(leccionId, 'ENTREGA');
        if (operacion === this.operacionSeq && leccionId === this.leccionId) {
          this.cargarEvidencias(leccionId);
        }
      }
      return versionActual;
    } catch (e: any) {
      if (init !== null) {
        const abort = init;
        this.evidencias.cancelar(leccionId, {
          uploadId: abort.uploadId, clave: abort.clave
        }).subscribe({ error: () => { } });
      }
      if (operacion === this.operacionSeq && leccionId === this.leccionId) {
        this.fallar(this.mensajeSeguro(e));
      }
      return null;
    }
  }

  private mensajeSeguro(e: any): string {
    const msg = e?.error?.message ?? e?.message;
    return typeof msg === 'string' && msg.trim() && msg.length <= 200
      ? msg
      : 'Error durante la subida. Intenta de nuevo.';
  }

  private async urlABlob(url: string): Promise<Blob> {
    const r = await fetch(url);
    return r.blob();
  }

  private programarLimpiarEstado(): void {
    if (this.estadoTimer) clearTimeout(this.estadoTimer);
    this.estadoTimer = setTimeout(() => {
      this.estadoTexto = '';
      this.estadoTimer = undefined;
    }, 4000);
  }

  private fallar(msg: string): void {
    this.error = msg;
    this.subiendo = false;
    this.progreso = 0;
    this.estadoTexto = '';
  }

  private resetEstado(): void {
    if (this.estadoTimer) {
      clearTimeout(this.estadoTimer);
      this.estadoTimer = undefined;
    }
    this.subiendo = false;
    this.progreso = 0;
    this.estadoTexto = '';
    this.error = '';
  }

  formatearTamano(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  }

  iconoDe(tipo: TipoArchivo): string {
    if (tipo === 'PDF') return '📄';
    if (tipo === 'VIDEO') return '🎬';
    return '📷';
  }

  estadoEtiqueta(estado: string): string {
    switch (estado) {
      case 'INCOMPLETA': return 'Faltan archivos';
      case 'PENDIENTE': return 'En revisión';
      case 'APROBADA': return 'Completada ✓';
      case 'RECHAZADA': return 'Rechazada';
      case 'SUPERADA': return 'Reemplazada por una versión nueva';
      default: return estado;
    }
  }
}
