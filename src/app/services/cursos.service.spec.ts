import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { CursosService } from './cursos.service';
import { environment } from '../../environments/environment';
import { ApiResponse, Inscripcion } from '../models/curso.model';

/**
 * Verifica el contrato HTTP entre CursosService (frontend) y
 * CursosController (cursos-service) expuesto vía gateway.
 *
 * Endpoints esperados (vía gateway /api/cursos):
 *   GET    /cursos                            ?nivel=...&q=...
 *   GET    /cursos/{id}
 *   POST   /cursos/{id}/inscripcion           (auth, sin body)
 *   GET    /cursos/mis-cursos                 (auth)
 *   POST   /cursos/lecciones/{id}/completar   (auth, sin body)
 */
describe('CursosService ↔ backend (contrato HTTP)', () => {
  let service: CursosService;
  let httpMock: HttpTestingController;

  const TOKEN = 'jwt.curso.token';

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('luxray_token', TOKEN);
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(CursosService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  function wrap<T>(data: T): ApiResponse<T> {
    return { success: true, data, message: 'ok' };
  }

  it('GET /cursos sin filtros no añade query params', () => {
    service.getCursos().subscribe();

    const req = httpMock.expectOne(`${environment.services.cursos}`);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.keys().length).toBe(0);

    req.flush(wrap([]));
  });

  it('GET /cursos?nivel=Intermedio añade query param nivel', () => {
    service.getCursos({ nivel: 'Intermedio' }).subscribe();

    const req = httpMock.expectOne(
      r => r.url === environment.services.cursos && r.params.get('nivel') === 'Intermedio'
    );
    expect(req.request.method).toBe('GET');

    req.flush(wrap([]));
  });

  it('GET /cursos?nivel=Todos NO añade el query param nivel', () => {
    service.getCursos({ nivel: 'Todos' }).subscribe();

    const req = httpMock.expectOne(environment.services.cursos);
    expect(req.request.params.has('nivel')).toBe(false);

    req.flush(wrap([]));
  });

  it('GET /cursos?q=java añade query param q', () => {
    service.getCursos({ q: 'java' }).subscribe();

    const req = httpMock.expectOne(
      r => r.url === environment.services.cursos && r.params.get('q') === 'java'
    );
    expect(req.request.method).toBe('GET');

    req.flush(wrap([]));
  });

  it('GET /cursos/{id} usa el id en el path y método GET', () => {
    const id = '123e4567-e89b-12d3-a456-426614174000';
    service.getCursoPorId(id).subscribe();

    const req = httpMock.expectOne(`${environment.services.cursos}/${id}`);
    expect(req.request.method).toBe('GET');

    req.flush(wrap({ id, titulo: 'Curso demo' }));
  });

  it('POST /cursos/{id}/inscripcion envía body vacío (backend resuelve usuario vía JWT)', () => {
    const cursoId = 'aaa-bbb-ccc';
    service.inscribir(cursoId).subscribe();

    const req = httpMock.expectOne(`${environment.services.cursos}/${cursoId}/inscripcion`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({});

    const insc: Inscripcion = {
      id: 'insc-1',
      cursoId,
      porcentaje: 0,
      leccionesCompletadas: 0,
      totalLecciones: 5,
      proximaLeccion: 'Lección 1'
    };
    req.flush(wrap(insc));
  });

  it('GET /cursos/mis-cursos usa path top-level (no /cursos/:id)', () => {
    service.getMisCursos().subscribe();

    const req = httpMock.expectOne(`${environment.services.cursos}/mis-cursos`);
    expect(req.request.method).toBe('GET');

    req.flush(wrap([]));
  });

  it('POST /cursos/lecciones/{leccionId}/completar envía body vacío y path de lección', () => {
    const cursoId = 'curso-x';
    const leccionId = 'leccion-y';
    service.marcarLeccionCompletada(cursoId, leccionId).subscribe();

    const req = httpMock.expectOne(
      `${environment.services.cursos}/lecciones/${leccionId}/completar`
    );
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({});

    req.flush(wrap(null));
  });
});
