import { Component, inject, signal, HostListener, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../../services/auth.service';

interface MenuItem {
  label: string;
  ruta: string;
  icono: string;
}

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './admin-layout.html',
  styleUrls: ['./admin-layout.scss']
})
export class AdminLayoutComponent implements OnDestroy {
  public router = inject(Router);
  private auth = inject(AuthService);

  readonly drawerVisible = signal(false);
  readonly usuario = this.auth.usuario;

  readonly menuItems: MenuItem[] = [
    { label: 'Dashboard', ruta: '/admin/dashboard', icono: 'pi pi-chart-bar' },
    { label: 'Usuarios', ruta: '/admin/usuarios', icono: 'pi pi-users' },
    { label: 'Cursos', ruta: '/admin/cursos', icono: 'pi pi-book' },
    { label: 'Profesores por clase', ruta: '/admin/asignaciones', icono: 'pi pi-user-edit' }
  ];

  private sub = this.router.events.pipe(
    filter(e => e instanceof NavigationEnd)
  ).subscribe(() => this.drawerVisible.set(false));

  ngOnDestroy(): void { this.sub.unsubscribe(); }

  toggleDrawer(): void { this.drawerVisible.update(v => !v); }
  closeDrawer(): void { this.drawerVisible.set(false); }

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/']);
    this.closeDrawer();
  }

  @HostListener('window:keydown.escape')
  onEscape(): void { if (this.drawerVisible()) this.closeDrawer(); }

  @HostListener('document:click', ['$event'])
  onDocumentClick(ev: MouseEvent): void {
    const t = ev.target as HTMLElement | null;
    if (t && !t.closest('.lr-admin-sidebar') && !t.closest('.lr-admin-toggle')) {
      this.closeDrawer();
    }
  }
}