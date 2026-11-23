import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';
import { ApiResponse } from '../models/curso.model';
import { AuthResponse, LoginRequest, RegisterRequest, Usuario } from '../models/usuario.model';

/**
 * Verifica que AuthService construye las peticiones HTTP exactas que el
 * backend (auth-service via gateway) espera exponer. Valida método, URL,
 * body y cabeceras — sin levantar el backend real.
 */
describe('AuthService ↔ backend (contrato HTTP)', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  const TOKEN = 'jwt.fake.token';
  const USUARIO: Usuario = {
    id: '111-222',
    nombre: 'Demo',
    apellido: 'User',
    email: 'demo@luxray.com',
    rol: 'ESTUDIANTE'
  };
  const AUTH_RES: AuthResponse = {
    token: TOKEN,
    refreshToken: 'refresh.fake',
    expiresInMs: 3600000,
    usuario: USUARIO
  };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  function wrap<T>(data: T): ApiResponse<T> {
    return { success: true, data, message: 'ok' };
  }

  it('POST /auth/login usa la URL del gateway y envía el body LoginRequest', () => {
    const payload: LoginRequest = { email: 'demo@luxray.com', password: 'Demo1234!' };
    service.login(payload).subscribe();

    const req = httpMock.expectOne(`${environment.services.auth}/login`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);

    req.flush(wrap(AUTH_RES));
  });

  it('login guarda token y usuario en localStorage (sesión persistente)', () => {
    service.login({ email: 'demo@luxray.com', password: 'Demo1234!' }).subscribe();

    const req = httpMock.expectOne(`${environment.services.auth}/login`);
    req.flush(wrap(AUTH_RES));

    expect(localStorage.getItem('luxray_token')).toBe(TOKEN);
    expect(JSON.parse(localStorage.getItem('luxray_usuario')!).id).toBe(USUARIO.id);
    expect(service.isLoggedIn()).toBe(true);
    expect(service.usuario()?.email).toBe(USUARIO.email);
  });

  it('POST /auth/registro usa /auth/registro y persiste la sesión si success', () => {
    const payload: RegisterRequest = {
      nombre: 'Otro',
      apellido: 'Usuario',
      email: 'otro@luxray.com',
      password: 'Otro1234!',
      acceptTerms: true
    };
    service.registro(payload).subscribe();

    const req = httpMock.expectOne(`${environment.services.auth}/registro`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);

    req.flush(wrap(AUTH_RES));
    expect(service.isLoggedIn()).toBe(true);
  });

  it('GET /auth/me usa método GET y no envía body (el header Authorization lo añade el interceptor)', () => {
    // El header Bearer lo inyecta authInterceptor (ver auth.interceptor.spec.ts),
    // no el service; aquí verificamos sólo el contrato del servicio.
    service.getPerfil().subscribe();

    const req = httpMock.expectOne(`${environment.services.auth}/me`);
    expect(req.request.method).toBe('GET');
    expect(req.request.body).toBeNull();

    req.flush(wrap(USUARIO));
  });

  it('logout limpia token, usuario y signal', () => {
    localStorage.setItem('luxray_token', TOKEN);
    localStorage.setItem('luxray_usuario', JSON.stringify(USUARIO));

    service.logout();

    expect(localStorage.getItem('luxray_token')).toBeNull();
    expect(localStorage.getItem('luxray_usuario')).toBeNull();
    expect(service.isLoggedIn()).toBe(false);
    expect(service.usuario()).toBeNull();
  });

  it('si login responde success=false NO guarda sesión', () => {
    service.login({ email: 'x@x.com', password: 'wrong' }).subscribe();

    const req = httpMock.expectOne(`${environment.services.auth}/login`);
    req.flush({ success: false, data: null, message: 'credenciales inválidas' } as any);

    expect(service.isLoggedIn()).toBe(false);
    expect(localStorage.getItem('luxray_token')).toBeNull();
  });
});
