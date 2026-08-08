import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse, Inscripcion } from '../models/curso.model';

@Injectable({ providedIn: 'root' })
export class CursosService {

  private readonly BASE = environment.services.cursos;

  constructor(private http: HttpClient) { }

  // ── GET /cursos ───────────────────────────────────────────────
  getCursos(filtros?: { nivel?: string; q?: string }): Observable<ApiResponse<any[]>> {
    let params = new HttpParams();
    if (filtros?.nivel && filtros.nivel !== 'Todos') params = params.set('nivel', filtros.nivel);
    if (filtros?.q) params = params.set('q', filtros.q);
    return this.http.get<ApiResponse<any[]>>(`${this.BASE}`, { params });
  }

  // ── GET /cursos/:id ───────────────────────────────────────────
  getCursoPorId(id: string): Observable<ApiResponse<any>> {
    return this.http.get<ApiResponse<any>>(`${this.BASE}/${id}`);
  }

  // ── POST /cursos/:id/inscripcion ──────────────────────────────
  // El backend resuelve el usuario a partir del JWT; no hace falta enviar body.
  inscribir(cursoId: string): Observable<ApiResponse<Inscripcion>> {
    return this.http.post<ApiResponse<Inscripcion>>(
      `${this.BASE}/${cursoId}/inscripcion`, {}
    );
  }
  // ── GET /cursos/mis-cursos (top-level, usuario via JWT) ──────
  getMisCursos(): Observable<ApiResponse<Inscripcion[]>> {
    return this.http.get<ApiResponse<Inscripcion[]>>(`${this.BASE}/mis-cursos`);
  }

  // ── POST /cursos/lecciones/:id/completar ──────────────────────
  marcarLeccionCompletada(cursoId: string, leccionId: string): Observable<ApiResponse<any>> {
    // El backend resuelve el curso implícitamente a partir de la lección.
    // Mantenemos cursoId en la firma por compatibilidad con el componente.
    return this.http.post<ApiResponse<any>>(
      `${this.BASE}/lecciones/${leccionId}/completar`, {}
    );
  }
}
