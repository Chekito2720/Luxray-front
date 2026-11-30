import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, retry, throwError, timer } from 'rxjs';
import { AuthService } from '../services/auth.service';

const METODOS_IDEMPOTENTES = new Set(['GET', 'HEAD', 'OPTIONS']);
const ESTADOS_REINTENTABLES = new Set([502, 503, 504]);

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const auth   = inject(AuthService);
  const token  = auth.getToken();

  // Clonar la request e inyectar el token si existe
  const authReq = token
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(authReq).pipe(
    // Los servicios gratuitos de Render se duermen tras 15 minutos. La
    // primera petición puede devolver 502 mientras despierta; sólo se
    // reintentan lecturas, nunca altas o cambios.
    retry({
      count: 3,
      delay: (error: unknown, intento: number) => {
        const metodo = req.method.toUpperCase();
        const esLoginIdempotente = metodo === 'POST' && req.url.endsWith('/auth/login');
        if (error instanceof HttpErrorResponse
            && (METODOS_IDEMPOTENTES.has(metodo) || esLoginIdempotente)
            && ESTADOS_REINTENTABLES.has(error.status)) {
          return timer(intento * 5000);
        }
        throw error;
      }
    }),
    catchError((error: HttpErrorResponse) => {
      const cuentaInvalida = error.status === 403
        && error.error?.code === 'ACCOUNT_REVALIDATION_FAILED';
      if (token && (error.status === 401 || cuentaInvalida)) {
        // Cierra una sesión que el backend ya no reconoce (token expirado,
        // cuenta desactivada o cambio de rol) y evita un bucle de errores.
        auth.logout();
        router.navigate(['/auth/login'], { queryParams: { returnUrl: router.url } });
      }
      return throwError(() => error);
    })
  );
};
