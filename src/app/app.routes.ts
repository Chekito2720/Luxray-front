import { Routes } from '@angular/router';
import { authenticatedGuard, authGuard, guestGuard } from './guards/auth.guard';
import { adminGuard } from './guards/admin.guard';
import { profesorGuard } from './guards/profesor.guard';

export const routes: Routes = [
  {
    path: 'admin',
    loadComponent: () =>
      import('./components/admin-layout/admin-layout').then(m => m.AdminLayoutComponent),
    canActivate: [adminGuard],
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./pages/admin/dashboard/admin-dashboard').then(m => m.AdminDashboardComponent)
      },
      {
        path: 'usuarios',
        loadComponent: () =>
          import('./pages/admin/usuarios/admin-usuarios').then(m => m.AdminUsuariosComponent)
      },
      {
        path: 'cursos',
        loadComponent: () =>
          import('./pages/admin/cursos/admin-cursos').then(m => m.AdminCursosComponent)
      },
      {
        path: 'asignaciones',
        loadComponent: () =>
          import('./pages/admin/asignaciones/asignaciones').then(m => m.AdminAsignacionesComponent)
      },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: '**', redirectTo: 'dashboard' }
    ]
  },
  {
    path: '',
    loadComponent: () =>
      import('./components/layout/layout').then(m => m.LayoutComponent),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./pages/home/home').then(m => m.HomeComponent)
      },
      {
        path: 'cursos',
        loadComponent: () =>
          import('./pages/cursos/cursos').then(m => m.CursosComponent)
      },
      {
        path: 'buscar',
        loadComponent: () =>
          import('./pages/buscar/buscar').then(m => m.BuscarComponent)
      },
      {
        path: 'cursos/:id',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./pages/detalle-curso/detalle-curso').then(m => m.DetalleCursoComponent)
      },
      {
        path: 'mis-cursos',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./pages/mis-cursos/mis-cursos').then(m => m.MisCursosComponent)
      },
      {
        path: 'revisiones',
        canActivate: [profesorGuard],
        loadComponent: () =>
          import('./pages/revisiones/revisiones').then(m => m.RevisionesComponent)
      },
      {
        path: 'foro/:cursoId',
        canActivate: [authenticatedGuard],
        loadComponent: () =>
          import('./pages/foro/foro').then(m => m.ForoComponent)
      },
      {
        path: 'expediente',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./pages/expediente/expediente').then(m => m.ExpedienteComponent)
      },
      {
        path: 'dashboard',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./pages/dashboard/dashboard').then(m => m.DashboardComponent)
      },
      {
        path: 'auth',
        children: [
          {
            path: 'login',
            canActivate: [guestGuard],
            loadComponent: () =>
              import('./pages/auth/login/login').then(m => m.LoginComponent)
          },
          {
            path: 'registro',
            canActivate: [guestGuard],
            loadComponent: () =>
              import('./pages/auth/registro/registro').then(m => m.RegistroComponent)
          },
          { path: '', redirectTo: 'login', pathMatch: 'full' }
        ]
      },
      {
        path: 'contacto',
        loadComponent: () =>
          import('./pages/contacto/contacto').then(m => m.ContactoComponent)
      },
      {
        path: 'terminos',
        loadComponent: () =>
          import('./pages/terminos/terminos').then(m => m.TerminosComponent)
      },
      {
        path: 'privacidad',
        loadComponent: () =>
          import('./pages/privacidad/privacidad').then(m => m.PrivacidadComponent)
      },
      {
        path: 'acerca-de',
        loadComponent: () =>
          import('./pages/acerca-de/acerca-de').then(m => m.AcercaDeComponent)
      },
      {
        path: 'faq',
        loadComponent: () =>
          import('./pages/faq/faq').then(m => m.FaqComponent)
      },
      { path: '**', redirectTo: '' }
    ]
  }
];
