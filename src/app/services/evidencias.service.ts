import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { firstValueFrom, Observable, Subject } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse } from '../models/curso.model';

export interface ParteUpload {
  numeroParte: number;
  url: string;
  tamanoBytes: number;
}

export interface InitUploadResp {
  uploadId: string;
  clave: string;
  tamanoParte: number;
  partes: ParteUpload[];
}

export interface ParteCompletada {
  numeroParte: number;
  etag: string;
}

export type TipoArchivo = 'FOTO' | 'PDF' | 'VIDEO';

export interface ArchivoEntrega {
  id: string;
  tipoArchivo: TipoArchivo;
  nombreArchivo: string;
  contentType: string;
  tamanoBytes: number;
  url: string;
  creadoEn: string;
}

export interface CriterioEvaluado {
  id: string;
  descripcion: string;
  puntos: number;
  cumplido: boolean;
}

export interface Entrega {
  id: string;
  usuarioId: string;
  leccionId: string;
  leccionTitulo: string;
  cursoId: string;
  cursoTitulo: string;
  version: number;
  estado: 'INCOMPLETA' | 'PENDIENTE' | 'APROBADA' | 'RECHAZADA' | 'SUPERADA';
  archivos: ArchivoEntrega[];
  retroalimentacion?: string | null;
  puntuacion?: number | null;
  criterios: CriterioEvaluado[];
  creadoEn: string;
  revisadaEn?: string | null;
}

export interface ListaCotejoItem {
  id: string;
  descripcion: string;
  puntos: number;
  orden: number;
}

export interface CriterioConfig {
  /** ID estable para actualizar el criterio sin romper evaluaciones previas. */
  id?: string;
  descripcion: string;
  puntos: number;
}

export interface ActividadRevision {
  leccionId: string;
  leccionTitulo: string;
  cursoId: string;
  cursoTitulo: string;
  tieneLista: boolean;
}

export interface CursoActividades {
  cursoId: string;
  cursoTitulo: string;
  actividades: ActividadRevision[];
}

export type EstadoRevision = 'APROBADA' | 'RECHAZADA';

export interface CambioEvidencias {
  leccionId: string;
  /** La entrega quedó registrada o fue reemplazada por una versión nueva. */
  tipo: 'ENTREGA' | 'REEMPLAZO';
}

export interface RevisionRequest {
  estado: EstadoRevision;
  retroalimentacion?: string;
  criterios: { itemId: string; cumplido: boolean }[];
}

@Injectable({ providedIn: 'root' })
export class EvidenciasService {

  private readonly BASE = environment.services.cursos;
  private readonly cambiosSubject = new Subject<CambioEvidencias>();

  /** Emisiones locales para refrescar expediente y cola docente sin recargar la app. */
  readonly cambios$ = this.cambiosSubject.asObservable();

  constructor(private http: HttpClient) { }

  /** Paso 1: URLs prefirmadas para cada parte del archivo. */
  iniciar(leccionId: string, meta: {
    nombreArchivo: string;
    contentType: string;
    tamanoBytes: number;
    tipoArchivo: TipoArchivo;
  }): Observable<ApiResponse<InitUploadResp>> {
    return this.http.post<ApiResponse<InitUploadResp>>(
      `${this.BASE}/lecciones/${leccionId}/uploads`, meta
    );
  }

  /** Paso 2: subida directa a S3; regresa el ETag de la parte. */
  subirParte(url: string, blob: Blob, onProgress?: (pct: number) => void): Promise<string> {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('PUT', url, true);
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable && onProgress) onProgress(e.loaded / e.total);
      };
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(xhr.getResponseHeader('ETag') ?? xhr.getResponseHeader('etag') ?? '');
        } else {
          reject(new Error(`HTTP ${xhr.status} al subir parte`));
        }
      };
      xhr.onerror = () => reject(new Error('Error de red al subir la parte'));
      xhr.send(blob);
    });
  }

  /** Paso 3: confirma la subida y registra el archivo en una versión. */
  completar(leccionId: string, payload: {
    uploadId: string; clave: string; nombreArchivo: string;
    contentType: string; tamanoBytes: number; tipoArchivo: TipoArchivo;
    partes: ParteCompletada[];
  }): Observable<ApiResponse<Entrega>> {
    return this.http.post<ApiResponse<Entrega>>(
      `${this.BASE}/lecciones/${leccionId}/uploads/completar`, payload
    );
  }

  /** Cancela una subida en curso y libera las partes ya subidas. */
  cancelar(leccionId: string, payload: { uploadId: string; clave: string }): Observable<ApiResponse<void>> {
    return this.http.post<ApiResponse<void>>(
      `${this.BASE}/lecciones/${leccionId}/uploads/cancelar`, payload
    );
  }

  /** Versiones del alumno autenticado para esta actividad. */
  listar(leccionId: string): Observable<ApiResponse<Entrega[]>> {
    return this.http.get<ApiResponse<Entrega[]>>(
      `${this.BASE}/lecciones/${leccionId}/uploads`
    );
  }

  /** Lista de cotejo visible para el alumno y el profesor. */
  obtenerListaCotejo(leccionId: string): Observable<ApiResponse<ListaCotejoItem[]>> {
    return this.http.get<ApiResponse<ListaCotejoItem[]>>(
      `${this.BASE}/lecciones/${leccionId}/lista-cotejo`
    );
  }

  /**
   * Guarda la lista conservando el ID de los criterios que ya existen.
   * El servidor puede actualizar esos registros en place; los criterios
   * nuevos se envían sin ID.
   */
  guardarListaCotejo(leccionId: string, items: CriterioConfig[]): Observable<ApiResponse<ListaCotejoItem[]>> {
    return this.http.put<ApiResponse<ListaCotejoItem[]>>(
      `${this.BASE}/lecciones/${leccionId}/lista-cotejo`, items
    );
  }

  /** Cola de entregas de las clases del profesor (filtro opcional). */
  listarRevisiones(estado?: string): Observable<ApiResponse<Entrega[]>> {
    let params = new HttpParams();
    if (estado) params = params.set('estado', estado);
    return this.http.get<ApiResponse<Entrega[]>>(`${this.BASE}/revisiones`, { params });
  }

  /** Actividades asignadas al profesor, aunque todavía no tengan entregas. */
  listarActividades(): Observable<ApiResponse<CursoActividades[]>> {
    return this.http.get<ApiResponse<CursoActividades[]>>(`${this.BASE}/revisiones/actividades`);
  }

  /** Califica una versión completa mediante la lista de cotejo. */
  revisar(entregaId: string, req: RevisionRequest): Observable<ApiResponse<Entrega>> {
    return this.http.post<ApiResponse<Entrega>>(`${this.BASE}/revisiones/${entregaId}`, req);
  }

  /** Expediente del alumno: versiones, archivos, lista y calificación. */
  expediente(): Observable<ApiResponse<Entrega[]>> {
    return this.http.get<ApiResponse<Entrega[]>>(`${this.BASE}/expediente`);
  }

  /** Recorta un archivo en partes del tamaño indicado. */
  partirBlob(blob: Blob, tamanoParte: number): Blob[] {
    const partes: Blob[] = [];
    for (let off = 0; off < blob.size; off += tamanoParte) {
      partes.push(blob.slice(off, Math.min(off + tamanoParte, blob.size)));
    }
    return partes;
  }

  /** Notifica a las vistas abiertas que el historial de una actividad cambió. */
  notificarCambio(leccionId: string, tipo: CambioEvidencias['tipo'] = 'ENTREGA'): void {
    this.cambiosSubject.next({ leccionId, tipo });
  }

  /** Helper Promise para suscripciones puntuales. */
  primera<T>(obs: Observable<T>): Promise<T> {
    return firstValueFrom(obs);
  }
}
