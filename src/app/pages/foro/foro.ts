import { Component, ElementRef, OnDestroy, OnInit, ViewChild, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { Subscription } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { ForoService, MensajeForo } from '../../services/foro.service';
import { CursosService } from '../../services/cursos.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-foro',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, ButtonModule],
  templateUrl: './foro.html',
  styleUrls: ['./foro.scss']
})
export class ForoComponent implements OnInit, OnDestroy {

  private route = inject(ActivatedRoute);
  private foroSvc = inject(ForoService);
  private cursosSvc = inject(CursosService);
  private auth = inject(AuthService);

  @ViewChild('listaMensajes') listaMensajes?: ElementRef<HTMLElement>;

  cursoId = '';
  cursoTitulo = 'Foro de la clase';
  cargando = signal(true);
  mensaje = '';
  enviando = signal(false);
  error = signal('');

  readonly mensajes = this.foroSvc.mensajes;
  readonly conexion = this.foroSvc.conexion;
  readonly errorConexion = this.foroSvc.error;

  private paramSubscription?: Subscription;
  private apertura = 0;

  ngOnInit(): void {
    this.paramSubscription = this.route.paramMap.subscribe(params => {
      this.abrirCurso(params.get('cursoId') ?? '');
    });
  }

  ngOnDestroy(): void {
    this.paramSubscription?.unsubscribe();
    this.foroSvc.desconectar();
  }

  private abrirCurso(cursoId: string): void {
    const generacion = ++this.apertura;
    this.foroSvc.desconectar();
    this.foroSvc.activarCurso(cursoId);
    this.cursoId = cursoId;
    this.cursoTitulo = 'Foro de la clase';
    this.error.set('');
    this.cargando.set(true);

    if (!cursoId) {
      this.error.set('No se pudo identificar la clase.');
      this.cargando.set(false);
      return;
    }

    this.cargarCurso(cursoId, generacion);
    this.foroSvc.cargarHistorial(cursoId).subscribe({
      next: res => {
        if (generacion !== this.apertura) return;
        this.foroSvc.establecerHistorial(cursoId, res.data ?? []);
        this.cargando.set(false);
        this.desplazarAlFinal();
      },
      error: err => {
        if (generacion !== this.apertura) return;
        this.cargando.set(false);
        this.error.set(err?.error?.message ?? 'No se pudo abrir el foro de esta clase.');
      }
    });
    this.foroSvc.conectar(cursoId);
  }

  private cargarCurso(cursoId: string, generacion: number): void {
    this.cursosSvc.getCursoPorId(cursoId).subscribe({
      next: res => {
        if (generacion !== this.apertura) return;
        const data: any = res.data;
        this.cursoTitulo = data?.curso?.titulo ?? data?.titulo ?? 'Foro de la clase';
      }
    });
  }

  enviar(): void {
    const contenido = this.mensaje.trim();
    if (!contenido || this.enviando()) return;
    this.enviando.set(true);
    this.error.set('');

    const resultado = this.foroSvc.enviar(contenido);
    if (resultado) {
      resultado.subscribe({
        next: res => {
          if (res.data) this.foroSvc.agregarPorHttp(this.cursoId, res.data);
          this.mensaje = '';
          this.enviando.set(false);
          this.desplazarAlFinal();
        },
        error: err => {
          this.enviando.set(false);
          this.error.set(err?.error?.message ?? 'No se pudo enviar el mensaje.');
        }
      });
    } else {
      this.mensaje = '';
      this.enviando.set(false);
      this.desplazarAlFinal();
    }
  }

  esMio(mensaje: MensajeForo): boolean {
    return mensaje.usuarioId === this.auth.usuario()?.id;
  }

  rutaVolver(): string {
    if (this.auth.isAdmin()) return '/admin/dashboard';
    if (this.auth.isProfesor()) return '/revisiones';
    return '/mis-cursos';
  }

  textoVolver(): string {
    if (this.auth.isAdmin()) return 'Panel administrativo';
    if (this.auth.isProfesor()) return 'Revisiones';
    return 'Mis cursos';
  }

  rolEtiqueta(rol: string): string {
    if (rol === 'PROFESOR') return 'Profesor';
    if (rol === 'ADMIN') return 'Administrador';
    return 'Alumno';
  }

  private desplazarAlFinal(): void {
    setTimeout(() => {
      const elemento = this.listaMensajes?.nativeElement;
      if (elemento) elemento.scrollTop = elemento.scrollHeight;
    }, 0);
  }
}
