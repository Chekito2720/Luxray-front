import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse } from '../models/curso.model';

export interface UsuarioAdmin {
  id: string;
  nombre: string;
  apellido: string;
  email: string;
  rol: string;
  activo: boolean;
  creadoEn?: string;
}

export interface UsuarioAdminRequest {
  nombre: string;
  apellido: string;
  email: string;
  password: string;
  rol: string;
}

export interface CursoAdmin {
  id: string;
  titulo: string;
  descripcion: string;
  nivel: string;
  nivelKey: string;
  semanas: number;
  lecciones: number;
  estudiantes: number;
  rating: number;
  instructor: string;
  icon: string;
  color: string;
  publicado: boolean;
  creadoEn?: string;
}

export type NivelCurso = 'BASICO' | 'INTERMEDIO' | 'AVANZADO';

export interface CursoAdminRequest {
  titulo: string;
  descripcion: string;
  nivel: NivelCurso;
  semanas?: number;
  lecciones?: number;
  instructor?: string;
  icon?: string;
  color?: string;
  publicado?: boolean;
}

@Injectable({ providedIn: 'root' })
export class AdminService {

  private readonly AUTH_BASE   = environment.services.auth;
  private readonly CURSOS_BASE = environment.services.cursos;

  constructor(private http: HttpClient) {}

  // ═══════════════ USUARIOS ═══════════════

  listarUsuarios(soloActivos = true): Observable<ApiResponse<UsuarioAdmin[]>> {
    const url = soloActivos
      ? `${this.AUTH_BASE}/admin/usuarios`
      : `${this.AUTH_BASE}/admin/usuarios/inactivos`;
    return this.http.get<ApiResponse<UsuarioAdmin[]>>(url);
  }

  crearUsuario(req: UsuarioAdminRequest): Observable<ApiResponse<UsuarioAdmin>> {
    return this.http.post<ApiResponse<UsuarioAdmin>>(`${this.AUTH_BASE}/admin/usuarios`, req);
  }

  actualizarUsuario(id: string, req: UsuarioAdminRequest): Observable<ApiResponse<UsuarioAdmin>> {
    return this.http.put<ApiResponse<UsuarioAdmin>>(`${this.AUTH_BASE}/admin/usuarios/${id}`, req);
  }

  /** Baja lógica: el usuario sigue en la BD pero activo=false. */
  desactivarUsuario(id: string): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.AUTH_BASE}/admin/usuarios/${id}`);
  }

  /** Reactiva un usuario dado de baja. */
  reactivarUsuario(id: string): Observable<ApiResponse<UsuarioAdmin>> {
    return this.http.patch<ApiResponse<UsuarioAdmin>>(`${this.AUTH_BASE}/admin/usuarios/${id}/reactivar`, null);
  }

  cambiarRolUsuario(id: string, rol: string): Observable<ApiResponse<UsuarioAdmin>> {
    let params = new HttpParams().set('rol', rol);
    return this.http.patch<ApiResponse<UsuarioAdmin>>(`${this.AUTH_BASE}/admin/usuarios/${id}/rol`, null, { params });
  }

  // ═══════════════ CURSOS ═══════════════

  listarCursos(): Observable<ApiResponse<CursoAdmin[]>> {
    return this.http.get<ApiResponse<CursoAdmin[]>>(`${this.CURSOS_BASE}/admin/todos`);
  }

  crearCurso(req: CursoAdminRequest): Observable<ApiResponse<CursoAdmin>> {
    return this.http.post<ApiResponse<CursoAdmin>>(`${this.CURSOS_BASE}/admin`, req);
  }

  actualizarCurso(id: string, req: CursoAdminRequest): Observable<ApiResponse<CursoAdmin>> {
    return this.http.put<ApiResponse<CursoAdmin>>(`${this.CURSOS_BASE}/admin/${id}`, req);
  }

  eliminarCurso(id: string): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.CURSOS_BASE}/admin/${id}`);
  }

  togglePublicado(id: string): Observable<ApiResponse<CursoAdmin>> {
    return this.http.patch<ApiResponse<CursoAdmin>>(`${this.CURSOS_BASE}/admin/${id}/publicado`, null);
  }

  // ═══════════════ PROFESORES POR CLASE ═══════════════

  listarProfesoresCurso(cursoId: string): Observable<ApiResponse<string[]>> {
    return this.http.get<ApiResponse<string[]>>(`${this.CURSOS_BASE}/admin/${cursoId}/profesores`);
  }

  guardarProfesoresCurso(cursoId: string, profesorIds: string[]): Observable<ApiResponse<string[]>> {
    return this.http.put<ApiResponse<string[]>>(`${this.CURSOS_BASE}/admin/${cursoId}/profesores`, {
      profesorIds
    });
  }
}
