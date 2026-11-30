import { TestBed, inject } from '@angular/core/testing';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';

import { BusquedaService } from './busqueda.service';
import { environment } from '../../environments/environment';

describe('BusquedaService', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
  });

  it('devuelve un resultado vacío cuando la query tiene < 2 chars', inject(
    [BusquedaService],
    (svc: BusquedaService) => {
      svc.buscar('a').subscribe(r => {
        expect(r.total).toBe(0);
        expect(r.query).toBe('a');
      });
    }
  ));

  it('acepta hits planos de cursos-service y el formato histórico con source', inject(
    [BusquedaService, HttpTestingController],
    (svc: BusquedaService, httpMock: HttpTestingController) => {
      const apiResp = {
        data: {
          query: 'electricidad', total: 2, page: 0, size: 10,
          cursos: [{ id: 'c1', titulo: 'Fundamentos', nivelKey: 'basico' }],
          lecciones: [],
          conceptos: [{ id: 'x', score: 1, source: { termino: 'Voltaje' } }],
          faqs: []
        },
        success: true
      };

      svc.buscar('electricidad').subscribe(r => {
        expect(r.total).toBe(2);
        expect(r.cursos[0].nivelKey).toBe('basico');
        expect(r.conceptos[0].termino).toBe('Voltaje');
      });

      httpMock.expectOne(`${environment.services.busqueda}?q=electricidad`)
        .flush(apiResp);
      httpMock.verify();
    }
  ));

  it('llama a GET /search?q= para queries válidas', inject(
    [BusquedaService, HttpTestingController],
    (svc: BusquedaService, httpMock: HttpTestingController) => {
      const apiResp = {
        data: {
          query: 'ohm',
          total: 1,
          page: 0,
          size: 10,
          cursos: [],
          lecciones: [],
          conceptos: [
            {
              id: 'concepto-1',
              score: 1,
              source: {
                termino: 'Resistencia eléctrica',
                definicion: 'Oposición al paso de la corriente, medida en ohms (Ω).',
                sinonimos: ['ohm'],
                temas: ['ley de ohm'],
                snippet: ''
              }
            }
          ],
          faqs: []
        },
        message: 'ok',
        success: true
      };

      svc.buscar('ohm').subscribe(r => {
        expect(r.total).toBe(1);
        expect(r.conceptos[0].termino).toBe('Resistencia eléctrica');
      });

      const req = httpMock.expectOne(`${environment.services.busqueda}?q=ohm`);
      expect(req.request.method).toBe('GET');
      req.flush(apiResp);
      httpMock.verify();
    }
  ));
});
