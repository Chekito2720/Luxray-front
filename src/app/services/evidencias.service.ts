import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom, Observable } from 'rxjs';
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

export interface Evidencia {
  id: string;
  nombreArchivo: string;
  contentType: string;
  tamanoBytes: number;
  url: string;
  estado: string;
  creadoEn: string;
  /** Comentario del profesor sobre la práctica (null si aún no revisa). */
  retroalimentacion?: string | null;
  revisadaEn?: string | null;
}

/** Detalle ampliado: usado en el panel de revisión docente y el expediente. */
export interface EvidenciaDetalle extends Evidencia {
  usuarioId: string;
  leccionId: string;
  leccionTitulo: string;
  cursoId: string;
  cursoTitulo: string;
}

export type EstadoRevision = 'APROBADA' | 'RECHAZADA';

export interface RevisionRequest {
  estado: EstadoRevision;
  retroalimentacion?: string;
}

@Injectable({ providedIn: 'root' })
export class EvidenciasService {

  private readonly BASE = environment.services.cursos;

  constructor(private http: HttpClient) { }

  /** Paso 1: pedir al backend URLs prefirmadas para cada parte (multipart). */
  iniciar(leccionId: string, meta: { nombreArchivo: string; contentType: string; tamanoBytes: number })
    : Observable<ApiResponse<InitUploadResp>> {
    return this.http.post<ApiResponse<InitUploadResp>>(
      `${this.BASE}/lecciones/${leccionId}/uploads`, meta
    );
  }

  /** Paso 2: subir cada parte con PUT a su URL prefirmada (retorna el ETag). */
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

  /** Paso 3: confirmar la subida con los ETags de cada parte. */
  completar(leccionId: string, payload: {
    uploadId: string; clave: string; nombreArchivo: string;
    contentType: string; tamanoBytes: number; partes: ParteCompletada[];
  }): Observable<ApiResponse<Evidencia>> {
    return this.http.post<ApiResponse<Evidencia>>(
      `${this.BASE}/lecciones/${leccionId}/uploads/completar`, payload
    );
  }

  /** Cancela una subida en curso (libera las partes ya subidas en S3). */
  cancelar(leccionId: string, payload: { uploadId: string; clave: string }): Observable<ApiResponse<void>> {
    return this.http.post<ApiResponse<void>>(
      `${this.BASE}/lecciones/${leccionId}/uploads/cancelar`, payload
    );
  }

  /** Evidencias ya subidas por el usuario para esta lección. */
  listar(leccionId: string): Observable<ApiResponse<Evidencia[]>> {
    return this.http.get<ApiResponse<Evidencia[]>>(
      `${this.BASE}/lecciones/${leccionId}/uploads`
    );
  }

  // ── Revisión docente ────────────────────────────────────────────
  /** Cola de evidencias de todos los alumnos (filtro opcional por estado). */
  listarRevisiones(estado?: string): Observable<ApiResponse<EvidenciaDetalle[]>> {
    const params = estado ? `?estado=${estado}` : '';
    return this.http.get<ApiResponse<EvidenciaDetalle[]>>(
      `${this.BASE}/revisiones${params}`
    );
  }

  /** Registra la revisión del profesor: APROBADA o RECHAZADA con retroalimentación. */
  revisar(evidenciaId: string, req: RevisionRequest): Observable<ApiResponse<EvidenciaDetalle>> {
    return this.http.post<ApiResponse<EvidenciaDetalle>>(
      `${this.BASE}/revisiones/${evidenciaId}`, req
    );
  }

  // ── Expediente del alumno ───────────────────────────────────────
  /** Todas las evidencias del alumno autenticado, con la retroalimentación del profesor. */
  expediente(): Observable<ApiResponse<EvidenciaDetalle[]>> {
    return this.http.get<ApiResponse<EvidenciaDetalle[]>>(`${this.BASE}/expediente`);
  }

  /** Helper: recorta un archivo en partes del tamaño indicado. */
  partirBlob(blob: Blob, tamanoParte: number): Blob[] {
    const partes: Blob[] = [];
    for (let off = 0; off < blob.size; off += tamanoParte) {
      partes.push(blob.slice(off, Math.min(off + tamanoParte, blob.size)));
    }
    return partes;
  }

  /** Helper Promise para suscripciones puntuales. */
  primera<T>(obs: Observable<T>): Promise<T> {
    return firstValueFrom(obs);
  }
}
