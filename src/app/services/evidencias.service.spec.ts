import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { EvidenciasService } from './evidencias.service';
import { environment } from '../../environments/environment';
import { ApiResponse } from '../models/curso.model';

describe('EvidenciasService (contrato de entregas y cotejo)', () => {
  let service: EvidenciasService;
  let httpMock: HttpTestingController;

  const LECCION = '11111111-1111-1111-1111-111111111111';
  const ENTREGA = '22222222-2222-2222-2222-222222222222';
  const CRITERIO = '33333333-3333-3333-3333-333333333333';

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(EvidenciasService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  function wrap<T>(data: T): ApiResponse<T> {
    return { success: true, data, message: 'ok' };
  }

  it('inicia una subida multipart con foto, PDF o video tipado', () => {
    service.iniciar(LECCION, {
      nombreArchivo: 'practica.pdf',
      contentType: 'application/pdf',
      tamanoBytes: 2048,
      tipoArchivo: 'PDF'
    }).subscribe();

    const req = httpMock.expectOne(`${environment.services.cursos}/lecciones/${LECCION}/uploads`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      nombreArchivo: 'practica.pdf',
      contentType: 'application/pdf',
      tamanoBytes: 2048,
      tipoArchivo: 'PDF'
    });
    req.flush(wrap({
      uploadId: 'upload-1',
      clave: 'evidencias/alumno/leccion/practica.pdf',
      tamanoParte: 5_242_880,
      partes: [{ numeroParte: 1, url: 'https://storage/presigned', tamanoBytes: 2048 }]
    }));
  });

  it('confirma una parte y registra el archivo en una versión', () => {
    service.completar(LECCION, {
      uploadId: 'upload-1',
      clave: 'evidencias/alumno/leccion/practica.pdf',
      nombreArchivo: 'practica.pdf',
      contentType: 'application/pdf',
      tamanoBytes: 2048,
      tipoArchivo: 'PDF',
      partes: [{ numeroParte: 1, etag: 'etag-1' }]
    }).subscribe();

    const req = httpMock.expectOne(
      `${environment.services.cursos}/lecciones/${LECCION}/uploads/completar`
    );
    expect(req.request.method).toBe('POST');
    expect(req.request.body.tipoArchivo).toBe('PDF');
    expect(req.request.body.partes).toEqual([{ numeroParte: 1, etag: 'etag-1' }]);
    req.flush(wrap({}));
  });

  it('obtiene el historial versionado del alumno', () => {
    service.listar(LECCION).subscribe();

    const req = httpMock.expectOne(`${environment.services.cursos}/lecciones/${LECCION}/uploads`);
    expect(req.request.method).toBe('GET');
    req.flush(wrap([]));
  });

  it('obtiene y reemplaza la lista de cotejo por actividad', () => {
    service.obtenerListaCotejo(LECCION).subscribe();
    const get = httpMock.expectOne(
      `${environment.services.cursos}/lecciones/${LECCION}/lista-cotejo`
    );
    expect(get.request.method).toBe('GET');
    get.flush(wrap([]));

    service.guardarListaCotejo(LECCION, [
      { id: CRITERIO, descripcion: 'Montaje correcto', puntos: 30 },
      { descripcion: 'Cableado terminado', puntos: 70 }
    ]).subscribe();
    const put = httpMock.expectOne(
      `${environment.services.cursos}/lecciones/${LECCION}/lista-cotejo`
    );
    expect(put.request.method).toBe('PUT');
    expect(put.request.body).toEqual([
      { id: CRITERIO, descripcion: 'Montaje correcto', puntos: 30 },
      { descripcion: 'Cableado terminado', puntos: 70 }
    ]);
    put.flush(wrap([]));
  });

  it('filtra la cola docente por estado', () => {
    service.listarRevisiones('PENDIENTE').subscribe();

    const req = httpMock.expectOne(
      r => r.urlWithParams === `${environment.services.cursos}/revisiones?estado=PENDIENTE`
    );
    expect(req.request.method).toBe('GET');
    req.flush(wrap([]));
  });

  it('envía la evaluación de criterios al calificar una entrega', () => {
    service.revisar(ENTREGA, {
      estado: 'APROBADA',
      retroalimentacion: 'Buen trabajo',
      criterios: [{ itemId: CRITERIO, cumplido: true }]
    }).subscribe();

    const req = httpMock.expectOne(`${environment.services.cursos}/revisiones/${ENTREGA}`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body.criterios).toEqual([{ itemId: CRITERIO, cumplido: true }]);
    req.flush(wrap({}));
  });

  it('consulta el expediente del alumno autenticado', () => {
    service.expediente().subscribe();

    const req = httpMock.expectOne(`${environment.services.cursos}/expediente`);
    expect(req.request.method).toBe('GET');
    req.flush(wrap([]));
  });
});
