import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

// Protege rutas que requieren estar autenticado y deben quedar disponibles
// para cualquier rol, incluido ADMIN (por ejemplo, el foro de una clase).
export const authenticatedGuard: CanActivateFn = (route, state) => {
  const auth   = inject(AuthService);
  const router = inject(Router);

  if (!auth.isLoggedIn()) {
    router.navigate(['/auth/login'], { queryParams: { returnUrl: state.url } });
    return false;
  }

  return true;
};

// Protege rutas de usuario (ej: /mis-cursos, /dashboard).
// Si es ADMIN, redirige a su panel admin.
export const authGuard: CanActivateFn = (route, state) => {
  const auth   = inject(AuthService);
  const router = inject(Router);

  if (!auth.isLoggedIn()) {
    router.navigate(['/auth/login'], { queryParams: { returnUrl: state.url } });
    return false;
  }

  // Admin no accede a rutas de usuario → redirige a su dashboard
  if (auth.isAdmin()) {
    router.navigate(['/admin/dashboard']);
    return false;
  }

  return true;
};

// Protege rutas de auth cuando ya hay sesión (ej: /auth/login)
export const guestGuard: CanActivateFn = () => {
  const auth   = inject(AuthService);
  const router = inject(Router);

  if (!auth.isLoggedIn()) return true;

  // Redirige según rol
  router.navigate([auth.getRedirectUrl()]);
  return false;
};
