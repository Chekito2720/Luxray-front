import { TestBed, inject } from '@angular/core/testing';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';

import { BusquedaService } from './busqueda.service';
import { environment } from '../../environments/environment';
import { ApiResponse, BusquedaResponse } from '../models/curso.model';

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

  it('llama a GET /cursos/buscar?q= para queries válidas', inject(
    [BusquedaService, HttpTestingController],
    (svc: BusquedaService, httpMock: HttpTestingController) => {
      const esperado: BusquedaResponse = {
        query: 'ohm',
        total: 1,
        cursos: [],
        lecciones: [],
        conceptos: [
          {
            termino: 'Resistencia eléctrica',
            definicion: 'Oposición al paso de la corriente, medida en ohms (Ω).',
            sinonimos: ['ohm'],
            temas: ['ley de ohm'],
            snippet: ''
          }
        ],
        faqs: []
      };
      const apiResp: ApiResponse<BusquedaResponse> = {
        data: esperado,
        message: 'ok',
        success: true
      };

      svc.buscar('ohm').subscribe(r => {
        expect(r.total).toBe(1);
        expect(r.conceptos[0].termino).toBe('Resistencia eléctrica');
      });

      const req = httpMock.expectOne(`${environment.services.cursos}/buscar?q=ohm`);
      expect(req.request.method).toBe('GET');
      req.flush(apiResp);
      httpMock.verify();
    }
  ));
});
