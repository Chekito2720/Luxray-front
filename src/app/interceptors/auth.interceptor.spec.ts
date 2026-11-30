import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse, HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';

import { authInterceptor } from './auth.interceptor';
import { AuthService } from '../services/auth.service';

/**
 * Verifica que el interceptor (glue frontend ↔ backend) funciona:
 *  - Inyecta `Authorization: Bearer <token>` si hay sesión.
 *  - Deja la request intacta si no hay token.
 *  - En 401 con token previo: logout + redirect a /auth/login.
 *  - En 401 sin token: NO redirige (evita loop en login).
 *  - En 500: propaga el error sin tocar la sesión.
 */
describe('authInterceptor (frontend ↔ backend glue)', () => {
  let httpMock: HttpTestingController;
  let http: HttpClient;
  let auth: AuthService;
  let router: Router;
  const TOKEN = 'jwt.interceptor.token';

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    });
    httpMock = TestBed.inject(HttpTestingController);
    http = TestBed.inject(HttpClient);
    auth = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('añade Authorization: Bearer <token> cuando hay sesión', () => {
    localStorage.setItem('luxray_token', TOKEN);

    http.get('/api/auth/me').subscribe({ error: () => {} });

    const req = httpMock.expectOne('/api/auth/me');
    expect(req.request.headers.get('Authorization')).toBe(`Bearer ${TOKEN}`);
    req.flush({});
  });

  it('NO añade Authorization cuando no hay token', () => {
    http.get('/api/auth/me').subscribe({ error: () => {} });

    const req = httpMock.expectOne('/api/auth/me');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('en 401 con token previo: hace logout limpia localStorage y redirige a /auth/login', () => {
    localStorage.setItem('luxray_token', TOKEN);
    localStorage.setItem('luxray_usuario', JSON.stringify({ id: '1', nombre: 'X' }));
    const navigateSpy = vi.spyOn(router, 'navigate');

    http.get('/api/cursos/mis-cursos').subscribe({
      error: (err: HttpErrorResponse) => expect(err.status).toBe(401)
    });

    const req = httpMock.expectOne('/api/cursos/mis-cursos');
    req.flush('Unauthorized', { status: 401, statusText: 'Unauthorized' });

    expect(localStorage.getItem('luxray_token')).toBeNull();
    expect(localStorage.getItem('luxray_usuario')).toBeNull();
    expect(navigateSpy).toHaveBeenCalledOnce();
    expect(navigateSpy.mock.calls[0][0]).toEqual(['/auth/login']);
  });

  it('en 401 SIN token previo: NO hace logout ni redirige (evita loop en login)', () => {
    const navigateSpy = vi.spyOn(router, 'navigate');

    http.post('/api/auth/login', {}).subscribe({
      next: () => {},
      error: (e: HttpErrorResponse) => expect(e.status).toBe(401)
    });

    const req = httpMock.expectOne('/api/auth/login');
    req.flush('Unauthorized', { status: 401, statusText: 'Unauthorized' });

    expect(navigateSpy).not.toHaveBeenCalled();
    expect(auth.isLoggedIn()).toBe(false);
  });

  it('en 403 de revalidación de cuenta: cierra la sesión y redirige', () => {
    localStorage.setItem('luxray_token', TOKEN);
    localStorage.setItem('luxray_usuario', JSON.stringify({ id: '1', nombre: 'X' }));
    const navigateSpy = vi.spyOn(router, 'navigate');

    http.get('/api/cursos/mis-cursos').subscribe({ error: () => {} });

    const req = httpMock.expectOne('/api/cursos/mis-cursos');
    req.flush(
      {
        success: false,
        code: 'ACCOUNT_REVALIDATION_FAILED',
        message: 'La cuenta ya no está activa o su rol cambió'
      },
      { status: 403, statusText: 'Forbidden' }
    );

    expect(localStorage.getItem('luxray_token')).toBeNull();
    expect(localStorage.getItem('luxray_usuario')).toBeNull();
    expect(navigateSpy).toHaveBeenCalledOnce();
  });

  it('en 403 de autorización normal: no cierra la sesión', () => {
    localStorage.setItem('luxray_token', TOKEN);
    const navigateSpy = vi.spyOn(router, 'navigate');

    http.get('/api/cursos/revisiones').subscribe({ error: () => {} });

    const req = httpMock.expectOne('/api/cursos/revisiones');
    req.flush(
      { success: false, message: 'No gestionas esta clase' },
      { status: 403, statusText: 'Forbidden' }
    );

    expect(localStorage.getItem('luxray_token')).toBe(TOKEN);
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('reintenta una lectura ante 502 sin cerrar la sesión', async () => {
    vi.useFakeTimers();
    try {
      localStorage.setItem('luxray_token', TOKEN);
      let exitoso = false;

      http.get('/api/cursos').subscribe({ next: () => { exitoso = true; } });

      httpMock.expectOne('/api/cursos').flush('bad', { status: 502, statusText: 'Bad Gateway' });
      await vi.advanceTimersByTimeAsync(5000);
      httpMock.expectOne('/api/cursos').flush({ success: true, data: [] });

      expect(exitoso).toBe(true);
      expect(localStorage.getItem('luxray_token')).toBe(TOKEN);
    } finally {
      vi.useRealTimers();
    }
  });

  it('reintenta el login ante 502 porque es idempotente', async () => {
    vi.useFakeTimers();
    try {
      let exitoso = false;

      http.post('/api/auth/login', { email: 'a@b.com', password: '12345678' })
        .subscribe({ next: () => { exitoso = true; } });

      httpMock.expectOne('/api/auth/login').flush('bad', { status: 502, statusText: 'Bad Gateway' });
      await vi.advanceTimersByTimeAsync(5000);
      httpMock.expectOne('/api/auth/login').flush({ success: true, data: { token: 't' } });

      expect(exitoso).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it('no reintenta escrituras ante 502', async () => {
    vi.useFakeTimers();
    try {
      let errores = 0;

      http.post('/api/cursos', {}).subscribe({ error: () => { errores++; } });

      httpMock.expectOne('/api/cursos').flush('bad', { status: 502, statusText: 'Bad Gateway' });
      await vi.advanceTimersByTimeAsync(20000);

      expect(errores).toBe(1);
      httpMock.expectNone('/api/cursos');
    } finally {
      vi.useRealTimers();
    }
  });

  it('en 500 propaga el error sin tocar la sesión', () => {
    localStorage.setItem('luxray_token', TOKEN);
    const navigateSpy = vi.spyOn(router, 'navigate');

    http.get('/api/cursos').subscribe({
      error: (e: HttpErrorResponse) => expect(e.status).toBe(500)
    });

    const req = httpMock.expectOne('/api/cursos');
    req.flush('boom', { status: 500, statusText: 'Server Error' });

    expect(localStorage.getItem('luxray_token')).toBe(TOKEN);
    expect(navigateSpy).not.toHaveBeenCalled();
  });
});
