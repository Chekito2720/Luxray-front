import { Component, inject, signal, computed, HostListener, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';
import { DrawerModule } from 'primeng/drawer';
import { AuthService } from '../../services/auth.service';
import { BusquedaService } from '../../services/busqueda.service';
import { BusquedaResponse } from '../../models/curso.model';
import { Subject, Subscription } from 'rxjs';

interface EnlaceNavegacion {
  label: string;
  ruta: string;
  icono: string;
  requiereAuth?: boolean;
}

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, DrawerModule],
  templateUrl: './navbar.html',
  styleUrls: ['./navbar.scss']
})
export class NavbarComponent implements OnDestroy {

  private router = inject(Router);
  private auth   = inject(AuthService);
  private busquedaSvc = inject(BusquedaService);

  readonly drawerVisible = signal(false);
  readonly searchTerm    = signal('');
  readonly authState     = this.auth.isLoggedIn;
  readonly isAdminState  = this.auth.isAdmin;

  readonly dropdownAbierto = signal(false);
  readonly cargando        = signal(false);
  readonly resultado       = signal<BusquedaResponse | null>(null);

  private qSubject = new Subject<string>();
  private subs: Subscription[] = [];

  constructor() {
    this.subs.push(
      this.busquedaSvc.buscar$(this.qSubject.asObservable(), 220).subscribe({
        next: res => {
          this.resultado.set(res);
          this.cargando.set(false);
        },
        error: () => this.cargando.set(false)
      })
    );
  }

  ngOnDestroy(): void {
    this.subs.forEach(s => s.unsubscribe());
  }

  readonly enlacesPrincipales = computed<EnlaceNavegacion[]>(() => {
    const base: EnlaceNavegacion[] = [
      { label: 'Inicio', ruta: '/',       icono: 'pi pi-home' },
      { label: 'Cursos', ruta: '/cursos', icono: 'pi pi-book' }
    ];
    if (this.auth.isAdmin()) {
      return [
        ...base,
        { label: 'Dashboard',  ruta: '/admin/dashboard', icono: 'pi pi-chart-line', requiereAuth: true },
        { label: 'Revisión',   ruta: '/revisiones',      icono: 'pi pi-verify',    requiereAuth: true }
      ];
    }
    if (this.auth.isProfesor()) {
      return [
        ...base,
        { label: 'Revisión docente', ruta: '/revisiones', icono: 'pi pi-verify', requiereAuth: true }
      ];
    }
    return [
      ...base,
      { label: 'Mis Cursos',  ruta: '/mis-cursos', icono: 'pi pi-user',   requiereAuth: true },
      { label: 'Dashboard',   ruta: '/dashboard',  icono: 'pi pi-chart-line', requiereAuth: true },
      { label: 'Expediente',  ruta: '/expediente', icono: 'pi pi-folder-open', requiereAuth: true }
    ];
  });

  toggleDrawer(): void {
    this.drawerVisible.update(v => !v);
  }

  closeDrawer(): void {
    this.drawerVisible.set(false);
  }

  /** Onchange del input: alimenta el dropdown en vivo. */
  onInputChange(valor: string): void {
    this.searchTerm.set(valor);
    const q = valor.trim();
    if (q.length < 2) {
      this.dropdownAbierto.set(false);
      this.resultado.set(null);
      return;
    }
    this.dropdownAbierto.set(true);
    this.cargando.set(true);
    this.qSubject.next(q);
  }

  /** Enter: navega a página completa de resultados. */
  onSearch(): void {
    const q = this.searchTerm().trim();
    if (q.length < 2) return;
    this.dropdownAbierto.set(false);
    this.router.navigate(['/buscar'], { queryParams: { q } });
    this.searchTerm.set('');
    this.closeDrawer();
  }

  /** Click en un resultado: navega a la ruta correspondiente sin salir. */
  irACurso(id: string): void {
    this.cerrarDropdown();
    this.router.navigate(['/cursos/' + id]);
    this.searchTerm.set('');
  }
  irALeccion(cursoId: string): void {
    this.cerrarDropdown();
    this.router.navigate(['/cursos/' + cursoId]);
    this.searchTerm.set('');
  }
  irAFaq(): void {
    this.cerrarDropdown();
    this.router.navigate(['/faq']);
    this.searchTerm.set('');
  }

  verTodosResultados(): void {
    this.onSearch();
  }

  cerrarDropdown(): void {
    this.dropdownAbierto.set(false);
  }

  ir(ruta: string): void {
    this.router.navigateByUrl(ruta);
    this.closeDrawer();
  }

  cerrarSesion(): void {
    this.auth.logout();
    this.router.navigate(['/']);
    this.closeDrawer();
  }

  @HostListener('window:keydown.escape')
  onEscape(): void {
    if (this.dropdownAbierto()) { this.cerrarDropdown(); return; }
    if (this.drawerVisible()) this.closeDrawer();
  }

  /** Clic fuera del componente cierra dropdown. */
  @HostListener('document:click', ['$event'])
  onDocumentClick(ev: MouseEvent): void {
    const t = ev.target as HTMLElement | null;
    if (t && !t.closest('.lr-navbar-search-wrap')) {
      this.cerrarDropdown();
    }
  }

  nivelEtiqueta(nivelKey: string): string {
    return { basico: 'Básico', intermedio: 'Intermedio', avanzado: 'Avanzado' }[nivelKey] ?? nivelKey ?? '';
  }

  categoriaEtiqueta(cat: string): string {
    return {
      general: 'General', cursos: 'Cursos', pagos: 'Pagos',
      certificados: 'Certificados', tecnico: 'Técnico'
    }[cat] ?? cat ?? '';
  }

  tipoLeccion(tipo: string | null): string {
    if (!tipo) return '';
    return { VIDEO: 'Video', QUIZ: 'Quiz', LECTURA: 'Lectura' }[tipo] ?? tipo;
  }
}
