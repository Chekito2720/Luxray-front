import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, Subject, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  LoginRequest,
  RegisterRequest,
  AuthResponse,
  Usuario
} from '../models/usuario.model';
import { ApiResponse } from '../models/curso.model';
export interface UsuarioAdmin {
  id: string;
  nombre: string;
  apellido: string;
  email: string;
  avatar?: string;
  rol: string;
  creadoEn?: string;
}

export interface CursoAdmin {
  id: string;
  titulo: string;
  descripcion: string;
  nivel: string;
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

export type CambioSesion = 'LOGIN' | 'LOGOUT';

@Injectable({ providedIn: 'root' })
export class AuthService {

  private readonly BASE              = environment.services.auth;
  private readonly TOKEN_KEY         = 'luxray_token';
  private readonly USER_KEY          = 'luxray_usuario';
  private readonly sesionCambiadaSubject = new Subject<CambioSesion>();

  /** Permite a servicios con cache invalidarla al cambiar la cuenta activa. */
  readonly sesionCambiada$ = this.sesionCambiadaSubject.asObservable();

  // Signal reactivo con el usuario actual
  private _usuario = signal<Usuario | null>(this.cargarUsuarioLocal());

  // Expuesto como readonly
  readonly usuario   = this._usuario.asReadonly();
  readonly isLoggedIn = computed(() => !!this._usuario());
  readonly isAdmin     = computed(() => this._usuario()?.rol === 'ADMIN');
  /** El profesor revisa las evidencias de práctica de los alumnos. */
  readonly isProfesor = computed(() => this._usuario()?.rol === 'PROFESOR');

  constructor(private http: HttpClient) {}

  // Devuelve la ruta de redirección según el rol
  getRedirectUrl(): string {
    return this.isAdmin() ? '/admin/dashboard' : '/';
  }

  // ── POST /auth/login ──────────────────────────────────────────
  login(payload: LoginRequest): Observable<ApiResponse<AuthResponse>> {
    return this.http.post<ApiResponse<AuthResponse>>(`${this.BASE}/login`, payload).pipe(
      tap((res) => {
        if (res.success && res.data) this.guardarSesion(res.data);
      })
    );
  }

  // ── POST /auth/registro ───────────────────────────────────────
  registro(payload: RegisterRequest): Observable<ApiResponse<AuthResponse>> {
    return this.http.post<ApiResponse<AuthResponse>>(`${this.BASE}/registro`, payload).pipe(
      tap((res) => {
        if (res.success && res.data) this.guardarSesion(res.data);
      })
    );
  }

  // ── GET /auth/me ─────────────────────────────────────────────
  getPerfil(): Observable<ApiResponse<Usuario>> {
    return this.http.get<ApiResponse<Usuario>>(`${this.BASE}/me`);
  }

  // ── Admin endpoints ───────────────────────────────────────────
  getUsuariosAdmin(): Observable<ApiResponse<UsuarioAdmin[]>> {
    return this.http.get<ApiResponse<UsuarioAdmin[]>>(`${this.BASE}/admin/usuarios`);
  }

  // ── Revisión docente ──────────────────────────────────────────
  /** Resumen de alumnos por ids: nombra a los usuarios del panel de revisión. */
  usuariosPorIds(ids: string[]): Observable<ApiResponse<Usuario[]>> | null {
    if (!ids.length) return null;
    return this.http.get<ApiResponse<Usuario[]>>(
      `${this.BASE}/usuarios`, { params: { ids: ids.join(',') } }
    );
  }

  getCursosAdmin(): Observable<ApiResponse<CursoAdmin[]>> {
    return this.http.get<ApiResponse<CursoAdmin[]>>(`${environment.services.cursos}/admin/todos`);
  }

  // ── Cliente logout ───────────────────────────────────────────
  logout(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    this._usuario.set(null);
    // Se notifica incluso si el estado local ya estaba incompleto: puede haber
    // una caché del foro de una sesión anterior que deba descartarse.
    this.sesionCambiadaSubject.next('LOGOUT');
  }

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  // ─────────────────────────────────────────────────────────────
  private guardarSesion(res: AuthResponse): void {
    localStorage.setItem(this.TOKEN_KEY, res.token);
    localStorage.setItem(this.USER_KEY, JSON.stringify(res.usuario));
    this._usuario.set(res.usuario);
    // Cualquier inicio de sesión invalida datos WebSocket y HTTP del usuario anterior.
    this.sesionCambiadaSubject.next('LOGIN');
  }

  private cargarUsuarioLocal(): Usuario | null {
    try {
      const raw = localStorage.getItem(this.USER_KEY);
      if (!raw) return null;
      const u = JSON.parse(raw) as Usuario;
      // Si el usuario cacheado no tiene rol (sesión vieja), forzar logout
      if (!u.rol) {
        localStorage.removeItem(this.TOKEN_KEY);
        localStorage.removeItem(this.USER_KEY);
        return null;
      }
      return u;
    } catch {
      return null;
    }
  }
}
