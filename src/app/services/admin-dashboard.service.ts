import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse } from '../models/curso.model';

export interface AdminKpi {
  label: string;
  value: string;
  delta: number;
  icon: string;
  color: string;
}

export interface AdminTopCurso {
  titulo: string;
  nivel: string;
  inscritos: number;
  porcentajeCompletado: number;
}

export interface ChartDataPoint {
  labels: string[];
  data: number[];
}

export interface AdminDashboardResponse {
  kpis: AdminKpi[];
  inscripciones6m: ChartDataPoint;
  progresoNiveles: ChartDataPoint;
  distribucionNiveles: ChartDataPoint;
  tiempoPorModulo?: ChartDataPoint;
  topCursos: AdminTopCurso[];
}

@Injectable({ providedIn: 'root' })
export class AdminDashboardService {

  private readonly BASE = `${environment.apiUrl}/analytics`;

  constructor(private http: HttpClient) {}

  getDashboard(): Observable<ApiResponse<AdminDashboardResponse>> {
    return this.http.get<ApiResponse<AdminDashboardResponse>>(`${this.BASE}/dashboard`);
  }
}