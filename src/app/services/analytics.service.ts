import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse } from '../models/curso.model';

export interface Kpi {
  label: string;
  value: string;
  /** Deltas en backend son `double` (puntos porcentuales). Convierte a `+N%`. */
  delta: number;
  icon: string;
  color: string;
}

export interface SerieTiempo { labels: string[]; data: number[]; }
export interface Distribucion { labels: string[]; data: number[]; }

export interface TopCurso {
  titulo: string;
  nivel: string;
  inscritos: number;
  porcentajeCompletado: number;
}

export interface DatosDashboard {
  kpis: Kpi[];
  inscripciones6m: SerieTiempo;
  progresoNiveles: Distribucion;
  tiempoPorModulo: SerieTiempo;
  distribucionNiveles: Distribucion;
  topCursos: TopCurso[];
}

/** Respuesta cruda del backend antes del mapeo suave. */
interface BackendDashboard {
  kpis: Kpi[];
  inscripciones6m:  { labels: string[]; data: number[] };
  progresoNiveles:   { labels: string[]; data: number[] };
  tiempoPorModulo:   { labels: string[]; data: number[] };
  distribucionNiveles: { labels: string[]; data: number[] };
  topCursos:         { titulo: string; nivel: string; inscritos: number; porcentajeCompletado: number }[];
}

@Injectable({ providedIn: 'root' })
export class AnalyticsService {

  private readonly BASE = environment.services.analytics;

  constructor(private http: HttpClient) {}

  // ── GET /analytics/dashboard ────────────────────────────
  getDashboard(): Observable<ApiResponse<DatosDashboard>> {
    return this.http.get<ApiResponse<BackendDashboard>>(`${this.BASE}/dashboard`);
  }
}
