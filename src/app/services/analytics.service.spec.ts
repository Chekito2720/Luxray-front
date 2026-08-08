import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { AnalyticsService, DatosDashboard } from './analytics.service';
import { environment } from '../../environments/environment';
import { ApiResponse } from '../models/curso.model';

/**
 * Verifica el contrato HTTP entre AnalyticsService (frontend) y
 * AnalyticsController (analytics-service) expuesto vía gateway.
 *
 * Endpoint esperado (vía gateway /api/analytics):
 *   GET /analytics/dashboard  (auth: Authorization: Bearer <jwt>)
 */
describe('AnalyticsService ↔ backend (contrato HTTP)', () => {
  let service: AnalyticsService;
  let httpMock: HttpTestingController;

  const TOKEN = 'jwt.analytics.token';

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(AnalyticsService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('GET /analytics/dashboard apunta a la URL del gateway', () => {
    service.getDashboard().subscribe();

    const req = httpMock.expectOne(`${environment.services.analytics}/dashboard`);
    expect(req.request.method).toBe('GET');

    req.flush({ success: true, data: {} as DatosDashboard });
  });

  it('GET /analytics/dashboard mapea todos los bloques del DTO del backend', () => {
    const backendData: DatosDashboard = {
      kpis: [{ label: 'Estudiantes', value: '1.234', delta: 5, icon: 'pi-users', color: '#0d6efd' }],
      inscripciones6m: { labels: ['Ene', 'Feb'], data: [10, 20] },
      progresoNiveles: { labels: ['Basico', 'Avanzado'], data: [50, 30] },
      tiempoPorModulo: { labels: ['Mod1', 'Mod2'], data: [120, 90] },
      distribucionNiveles: { labels: ['Basico', 'Intermedio'], data: [40, 60] },
      topCursos: [{ titulo: 'Angular', nivel: 'Intermedio', inscritos: 42, porcentajeCompletado: 78 }]
    };

    service.getDashboard().subscribe(res => {
      expect(res.success).toBe(true);
      expect(res.data.kpis.length).toBe(1);
      expect(res.data.topCursos[0].titulo).toBe('Angular');
      expect(res.data.inscripciones6m.data).toEqual([10, 20]);
    });

    const req = httpMock.expectOne(`${environment.services.analytics}/dashboard`);
    const body: ApiResponse<DatosDashboard> = { success: true, data: backendData };
    req.flush(body);
  });
});
