import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { ForoService, MensajeForo } from './foro.service';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';

describe('ForoService (historial por clase y persistencia HTTP)', () => {
  let service: ForoService;
  let auth: AuthService;
  let httpMock: HttpTestingController;

  const CURSO = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(ForoService);
    auth = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('carga el historial persistente del canal de una clase', () => {
    service.cargarHistorial(CURSO).subscribe();

    const req = httpMock.expectOne(`${environment.services.cursos}/${CURSO}/foro`);
    expect(req.request.method).toBe('GET');
    req.flush({
      success: true,
      message: 'ok',
      data: [{
        id: 'mensaje-1',
        cursoId: CURSO,
        usuarioId: 'alumno-1',
        autorNombre: 'Ana',
        autorRol: 'USER',
        contenido: 'Hola',
        creadoEn: '2026-11-23T10:00:00'
      }]
    });
  });

  it('ordena el historial del más antiguo al más reciente', () => {
    service.activarCurso(CURSO);
    service.establecerHistorial(CURSO, [
      mensaje('mensaje-2', '2026-11-23T11:00:00', 'Segundo'),
      mensaje('mensaje-1', '2026-11-23T10:00:00', 'Primero')
    ]);

    expect(service.mensajes().map(m => m.id)).toEqual(['mensaje-1', 'mensaje-2']);
  });

  it('usa REST para confirmar la persistencia del mensaje', () => {
    service.cargarHistorial(CURSO).subscribe();
    httpMock.expectOne(`${environment.services.cursos}/${CURSO}/foro`)
      .flush({ success: true, data: [], message: 'ok' });

    const resultado = service.enviar('  pregunta del alumno  ');
    expect(resultado).toBeTruthy();
    if (!resultado) throw new Error('Se esperaba el fallback HTTP');
    resultado.subscribe();

    const req = httpMock.expectOne(`${environment.services.cursos}/${CURSO}/foro`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ contenido: 'pregunta del alumno' });
    req.flush({ success: true, data: mensaje('mensaje-3', '2026-11-23T12:00:00', 'pregunta del alumno'), message: 'ok' });
  });

  it('no duplica un mensaje recibido por WebSocket y HTTP', () => {
    service.activarCurso(CURSO);
    const original = mensaje('mensaje-1', '2026-11-23T10:00:00', 'Hola');
    service.establecerHistorial(CURSO, [original]);
    service.agregarPorHttp(CURSO, { ...original, contenido: 'Hola actualizado' });

    expect(service.mensajes()).toHaveLength(1);
    expect(service.mensajes()[0].contenido).toBe('Hola actualizado');
  });

  it('mantiene separado el historial de dos clases', () => {
    const otroCurso = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
    service.establecerHistorial(CURSO, [mensaje('mensaje-1', '2026-11-23T10:00:00', 'Clase A')]);
    service.activarCurso(otroCurso);

    expect(service.mensajes()).toEqual([]);

    service.establecerHistorial(otroCurso, [mensaje('mensaje-2', '2026-11-23T11:00:00', 'Clase B')]);
    expect(service.mensajes().map(m => m.id)).toEqual(['mensaje-2']);
  });

  it('descarta la cache al cerrar sesión', () => {
    service.establecerHistorial(CURSO, [mensaje('mensaje-1', '2026-11-23T10:00:00', 'Privado')]);

    auth.logout();

    expect(service.mensajes()).toEqual([]);
    service.activarCurso(CURSO);
    expect(service.mensajes()).toEqual([]);
  });

  it('descarta la cache cuando inicia otra sesión', () => {
    service.establecerHistorial(CURSO, [mensaje('mensaje-1', '2026-11-23T10:00:00', 'Privado')]);

    auth.login({ email: 'otro@luxray.com', password: 'Demo1234!' }).subscribe();
    const req = httpMock.expectOne(`${environment.services.auth}/login`);
    req.flush({
      success: true,
      data: {
        token: 'otro-token',
        refreshToken: 'otro-refresh',
        expiresInMs: 3600000,
        usuario: {
          id: 'otro-alumno',
          nombre: 'Otro',
          apellido: 'Alumno',
          email: 'otro@luxray.com',
          rol: 'USER'
        }
      },
      message: 'ok'
    });

    expect(service.mensajes()).toEqual([]);
  });

  function mensaje(id: string, creadoEn: string, contenido: string): MensajeForo {
    return {
      id,
      cursoId: CURSO,
      usuarioId: 'alumno-1',
      autorNombre: 'Ana',
      autorRol: 'USER',
      contenido,
      creadoEn
    };
  }
});
