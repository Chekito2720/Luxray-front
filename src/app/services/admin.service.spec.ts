import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { AdminService } from './admin.service';
import { environment } from '../../environments/environment';

describe('AdminService (asignación de profesores por clase)', () => {
  let service: AdminService;
  let httpMock: HttpTestingController;

  const CURSO = 'curso-admin-1';
  const PROFESOR_1 = 'profesor-1';
  const PROFESOR_2 = 'profesor-2';

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(AdminService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('consulta los profesores asignados a una clase', () => {
    service.listarProfesoresCurso(CURSO).subscribe();

    const req = httpMock.expectOne(`${environment.services.cursos}/admin/${CURSO}/profesores`);
    expect(req.request.method).toBe('GET');
    req.flush({ success: true, data: [PROFESOR_1], message: 'ok' });
  });

  it('reemplaza la asignación completa de profesores', () => {
    service.guardarProfesoresCurso(CURSO, [PROFESOR_1, PROFESOR_2]).subscribe();

    const req = httpMock.expectOne(`${environment.services.cursos}/admin/${CURSO}/profesores`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ profesorIds: [PROFESOR_1, PROFESOR_2] });
    req.flush({ success: true, data: [PROFESOR_1, PROFESOR_2], message: 'ok' });
  });
});
