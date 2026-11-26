import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const auth   = inject(AuthService);
  const token  = auth.getToken();

  // Clonar la request e inyectar el token si existe
  const authReq = token
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(authReq).pipe(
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
