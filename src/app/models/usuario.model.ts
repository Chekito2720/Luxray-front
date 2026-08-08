import { ApiResponse } from './curso.model';

export interface Usuario {
  id: string;
  nombre: string;
  apellido: string;
  email: string;
  avatar?: string;
  rol: string;
  creadoEn?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterRequest {
  nombre: string;
  apellido: string;
  email: string;
  password: string;
  /** Si true, el backend expone refresh token más largo (default true) */
  rememberMe?: boolean;
  /** Aceptación obligatoria para registrar */
  acceptTerms?: boolean;
}

/**
 * Coincide 1:1 con `com.luxray.auth.dto.AuthResponse` del backend.
 */
export interface AuthResponse {
  token: string;
  refreshToken: string;
  expiresInMs: number;
  usuario: Usuario;
}

export type AuthApiResponse = ApiResponse<AuthResponse>;
