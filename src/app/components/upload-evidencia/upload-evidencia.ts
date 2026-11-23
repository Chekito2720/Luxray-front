import { Component, ElementRef, Input, OnChanges, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Capacitor } from '@capacitor/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import {
  Evidencia, EvidenciasService, InitUploadResp, ParteCompletada
} from '../../services/evidencias.service';

@Component({
  selector: 'app-upload-evidencia',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './upload-evidencia.html',
  styleUrls: ['./upload-evidencia.scss']
})
export class UploadEvidenciaComponent implements OnInit, OnChanges {

  @Input({ required: true }) leccionId = '';
  @Input() leccionTitulo = '';

  esNativo = false;   // corriendo dentro de la app nativa (Capacitor)
  esMovil = false;    // cualquier móvil: navegador o app nativa

  // Estado de la subida en curso
  subiendo = false;
  progreso = 0;
  estadoTexto = '';
  error = '';

  // ── Validación de entradas (espejo de las reglas del backend) ──
  /** Tope por evidencia: 500 MB (misma regla que EvidenciasService.java). */
  private readonly MAX_ARCHIVO = 500 * 1024 * 1024;
  /** Únicos tipos MIME aceptados (misma lista blanca que el backend). */
  private readonly TIPOS_PERMITIDOS: ReadonlySet<string> = new Set([
    'image/jpeg', 'image/png', 'image/webp',
    'video/mp4', 'video/webm', 'video/quicktime'
  ]);

  listaEvidencias: Evidencia[] = [];

  // Inputs de archivo (PWA: respaldo cuando no hay getUserMedia)
  @ViewChild('fileFoto') fileFoto!: ElementRef<HTMLInputElement>;
  @ViewChild('fileGaleria') fileGaleria!: ElementRef<HTMLInputElement>;
  @ViewChild('videoCamara') videoCamara!: ElementRef<HTMLVideoElement>;

  // Cámara web (getUserMedia)
  camaraAbierta = false;
  private stream: MediaStream | null = null;

  constructor(private evidencias: EvidenciasService) { }

  ngOnInit(): void {
    this.esNativo = Capacitor.isNativePlatform();
    this.esMovil = this.esNativo || this.detectarMovil();
    if (this.esMovil && this.leccionId) this.cargarEvidencias();
  }

  ngOnChanges(): void {
    if (this.esMovil && this.leccionId) this.cargarEvidencias();
  }

  /** Detecta móvil por user-agent o pantalla táctil pequeña (navegador). */
  private detectarMovil(): boolean {
    const ua = navigator.userAgent;
    const uaMovil = /Android|iPhone|iPad|iPod|Opera Mini|IEMobile|Mobile/i.test(ua);
    const tablet = /iPad|Tablet|PlayBook|Silk/i.test(ua)
      || (/Android/i.test(ua) && !/Mobile/i.test(ua));
    const touch = (navigator.maxTouchPoints ?? 0) > 1 && window.innerWidth <= 1024;
    return uaMovil || tablet || touch;
  }

  cargarEvidencias(): void {
    this.evidencias.listar(this.leccionId).subscribe({
      next: (resp) => (this.listaEvidencias = resp.data ?? []),
      error: () => { /* silencioso */ }
    });
  }

  // ── Captura de foto con la cámara del móvil ─────────────────────
  tomarFoto(): void {
    if (this.esNativo) {
      this.tomarFotoNativo();
      return;
    }
    // Cámara web real (requiere contexto seguro: localhost o HTTPS)
    if (window.isSecureContext && !!navigator.mediaDevices?.getUserMedia) {
      this.abrirCamaraWeb();
      return;
    }
    // Respaldo: el selector del sistema con la cámara como opción directa
    this.resetEstado();
    this.fileFoto?.nativeElement.click();
  }

  /** Abre la cámara trasera del teléfono dentro de la app. */
  private async abrirCamaraWeb(): Promise<void> {
    this.resetEstado();
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false
      });
      this.camaraAbierta = true;
      // El <video> aparece con el *ngIf; espera un ciclo para enganchar el stream
      setTimeout(() => {
        if (this.videoCamara?.nativeElement) {
          this.videoCamara.nativeElement.srcObject = this.stream;
          this.videoCamara.nativeElement.play().catch(() => { });
        }
      }, 50);
    } catch (e: any) {
      // Permiso denegado o sin cámara → respaldo con el selector del sistema
      this.camaraAbierta = false;
      this.fileFoto?.nativeElement.click();
    }
  }

  /** Congela el frame actual del video y lo sube. */
  async capturarFoto(): Promise<void> {
    const video = this.videoCamara?.nativeElement;
    if (!video || !video.videoWidth) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0);

    const blob = await new Promise<Blob | null>(res => canvas.toBlob(res, 'image/jpeg', 0.9));
    this.cerrarCamara();
    if (!blob) { this.fallar('No se pudo procesar la foto'); return; }

    await this.subirMultipart(blob, {
      nombreArchivo: `practica-${Date.now()}.jpeg`,
      contentType: 'image/jpeg'
    });
  }

  cerrarCamara(): void {
    this.stream?.getTracks().forEach(t => t.stop());
    this.stream = null;
    this.camaraAbierta = false;
  }

  private async tomarFotoNativo(): Promise<void> {
    try {
      this.resetEstado();
      const foto = await Camera.getPhoto({
        quality: 85,
        resultType: CameraResultType.Uri,
        source: CameraSource.Camera,
        width: 1920
      });
      const blob = await this.urlABlob(foto.webPath ?? '');
      const ext = foto.format ?? 'jpeg';
      await this.subirMultipart(blob, {
        nombreArchivo: `practica-${Date.now()}.${ext}`,
        contentType: `image/${ext === 'png' ? 'png' : 'jpeg'}`
      });
    } catch (e: any) {
      // 'User cancelled' no es un error real
      if (e?.message?.toLowerCase().includes('cancel')) { this.resetEstado(); return; }
      this.fallar(e?.message ?? 'No se pudo capturar la foto');
    }
  }

  // ── Elegir imagen de la galería ─────────────────────────────────
  elegirDeGaleria(): void {
    if (this.esNativo) {
      this.elegirDeGaleriaNativo();
    } else {
      this.resetEstado();
      this.fileGaleria?.nativeElement.click();
    }
  }

  private async elegirDeGaleriaNativo(): Promise<void> {
    try {
      this.resetEstado();
      const fotos = await Camera.pickImages({ limit: 1, quality: 85, width: 1920 });
      if (!fotos.photos?.length) return;
      const blob = await this.urlABlob(fotos.photos[0].webPath ?? '');
      await this.subirMultipart(blob, {
        nombreArchivo: `practica-${Date.now()}.jpeg`,
        contentType: 'image/jpeg'
      });
    } catch (e: any) {
      if (e?.message?.toLowerCase().includes('cancel')) { this.resetEstado(); return; }
      this.fallar(e?.message ?? 'No se pudo elegir la imagen');
    }
  }

  // ── Handler común de los input[type=file] (PWA) ─────────────────
  abrirSelectorArchivo(event: Event): void {
    this.resetEstado();
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    // Validación de entrada ANTES de tocar la red: tipo MIME conocido y permitido.
    let contentType = file.type;
    if (!contentType) {
      // Fallback por extensión si el navegador no reporta el tipo
      const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
      if (['jpg', 'jpeg'].includes(ext)) contentType = 'image/jpeg';
      else if (ext === 'png') contentType = 'image/png';
      else if (ext === 'webp') contentType = 'image/webp';
      else if (['mp4', 'm4v'].includes(ext)) contentType = 'video/mp4';
      else if (ext === 'webm') contentType = 'video/webm';
      else if (['mov', 'qt'].includes(ext)) contentType = 'video/quicktime';
    }

    // Rechazo explícito de archivos no permitidos (antes: cualquier tipo
    // desconocido se mandaba etiquetado como image/jpeg — hueco de validación)
    if (!this.TIPOS_PERMITIDOS.has(contentType)) {
      this.fallar('Tipo de archivo no permitido. Usa JPG, PNG, WebP, MP4, WebM o MOV.');
      input.value = '';
      return;
    }
    if (file.size > this.MAX_ARCHIVO) {
      this.fallar('El archivo supera el límite de 500 MB.');
      input.value = '';
      return;
    }

    this.subirMultipart(file, {
      nombreArchivo: this.generarNombre(file.name),
      contentType
    });
    input.value = '';
  }

  /**
   * Nombre corto y único: timestamp compacto (base36) + nombre original
   * recortado a 24 caracteres. Evita nombres kilométricos que rompen el layout.
   */
  private generarNombre(original: string): string {
    const corto = original.length > 24
      ? original.slice(0, 20) + '.' + (original.split('.').pop() ?? 'bin')
      : original;
    return `p-${Date.now().toString(36)}-${corto}`;
  }

  // ── Subida Multipart con URLs prefirmadas ────────────────────────
  /** Esperas entre reintentos de una parte (segundos). */
  private readonly reintentos = [3, 7, 15, 30, 60];

  /**
   * Sube una parte con reintentos automáticos: si se pierde la conexión,
   * espera y reintenta SOLO esa parte — las partes ya subidas no se repiten
   * (esa es la ventaja del multipart: no se reenvía el archivo completo).
   */
  private async subirParteConReintentos(
    indice: number, total: number, url: string, blob: Blob,
    onParteProgreso: (pct: number) => void
  ): Promise<string> {
    let ultimoError: any = null;

    for (let intento = 0; intento <= this.reintentos.length; intento++) {
      try {
        const etag = await this.evidencias.subirParte(url, blob, onParteProgreso);
        if (intento > 0) this.estadoTexto = `Conexión restablecida ✓ parte ${indice + 1}/${total}`;
        return etag;
      } catch (e: any) {
        ultimoError = e;
        if (intento === this.reintentos.length) break;
        const espera = this.reintentos[intento];
        this.estadoTexto = `⚠ Sin conexión. Reintentando parte ${indice + 1}/${total} en ${espera}s (intento ${intento + 1}/${this.reintentos.length})…`;
        await this.esperar(espera * 1000);
        this.estadoTexto = `Reintentando parte ${indice + 1}/${total}…`;
      }
    }
    throw ultimoError ?? new Error('La parte no pudo subirse');
  }

  private esperar(ms: number): Promise<void> {
    return new Promise(res => setTimeout(res, ms));
  }

  private async subirMultipart(blob: Blob, meta: { nombreArchivo: string; contentType: string })
    : Promise<void> {
    this.subiendo = true;
    this.estadoTexto = 'Solicitando URL de subida…';
    this.error = '';
    let init: InitUploadResp | null = null;

    // Defensa en profundidad: también aquí se validan tipo y tamaño (cubre
    // las rutas de cámara nativa y captura web, no solo el selector de archivos)
    if (!this.TIPOS_PERMITIDOS.has(meta.contentType)) {
      this.fallar('Tipo de archivo no permitido.');
      return;
    }
    if (blob.size <= 0 || blob.size > this.MAX_ARCHIVO) {
      this.fallar(`El archivo supera el límite de 500 MB.`);
      return;
    }

    try {
      // 1. Iniciar: backend crea el multipart y devuelve URLs prefirmadas
      const resp = await this.evidencias.primera(
        this.evidencias.iniciar(this.leccionId, {
          nombreArchivo: meta.nombreArchivo,
          contentType: meta.contentType,
          tamanoBytes: blob.size
        })
      );
      if (!resp.success || !resp.data) throw new Error(resp.message ?? 'No se pudo iniciar la subida');
      init = resp.data;
      const info = init;

      const chunks = this.evidencias.partirBlob(blob, info.tamanoParte);
      const partes: ParteCompletada[] = [];
      this.estadoTexto = `Subiendo 0/${chunks.length} partes…`;

      // 2. Subir cada parte a su URL prefirmada (con reintentos ante fallos de red)
      for (let i = 0; i < chunks.length; i++) {
        const def = info.partes[i];
        const etag = await this.subirParteConReintentos(
          i, chunks.length, def.url, chunks[i],
          (pct) => this.progreso = Math.round(((i + pct) / chunks.length) * 100)
        );
        partes.push({ numeroParte: def.numeroParte, etag });
        this.estadoTexto = `Subiendo ${i + 1}/${chunks.length} partes…`;
        this.progreso = Math.round(((i + 1) / chunks.length) * 100);
      }

      // 3. Completar: backend une las partes en S3 y registra la evidencia
      this.estadoTexto = 'Finalizando…';
      const done = await this.evidencias.primera(
        this.evidencias.completar(this.leccionId, {
          uploadId: info.uploadId,
          clave: info.clave,
          nombreArchivo: meta.nombreArchivo,
          contentType: meta.contentType,
          tamanoBytes: blob.size,
          partes
        })
      );
      if (!done.success) throw new Error(done.message ?? 'No se pudo registrar la evidencia');

      this.estadoTexto = 'Evidencia registrada';
      this.progreso = 100;
      this.cargarEvidencias();
      setTimeout(() => this.resetEstado(), 2500);
    } catch (e: any) {
      // Si ya se inició, intentamos abortar para no dejar partes huérfanas
      if (init !== null) {
        const abort = init;
        this.evidencias.cancelar(this.leccionId, {
          uploadId: abort.uploadId, clave: abort.clave
        }).subscribe({ error: () => { } });
      }
      this.fallar(this.mensajeSeguro(e));
    }
  }

  // ── Helpers ─────────────────────────────────────────────────────
  /**
   * Mensaje de error SEGURO para la UI: solo se propagan mensajes de negocio
   * del backend (ApiError) o mensajes propios del cliente; los detalles
   * técnicos de red/excepciones nunca se muestran al usuario.
   */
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

  private fallar(msg: string): void {
    this.error = msg;
    this.subiendo = false;
    this.progreso = 0;
    this.estadoTexto = '';
  }

  private resetEstado(): void {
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

  iconoDe(contentType: string): string {
    if (contentType.startsWith('image/')) return '📷';
    if (contentType.startsWith('video/')) return '🎬';
    return '📎';
  }

  /** Etiqueta legible del estado de revisión docente. */
  estadoEtiqueta(estado: string): string {
    switch (estado) {
      case 'PENDIENTE': return 'En revisión';
      case 'APROBADA':  return 'Completada ✓';
      case 'RECHAZADA': return 'Rechazada';
      default:          return estado;
    }
  }
}
