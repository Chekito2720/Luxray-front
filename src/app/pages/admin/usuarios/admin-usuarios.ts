import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { AdminService, UsuarioAdmin, UsuarioAdminRequest } from '../../../services/admin.service';

type Vista = 'activos' | 'inactivos';

@Component({
  selector: 'app-admin-usuarios',
  standalone: true,
  imports: [
    CommonModule, FormsModule, ReactiveFormsModule,
    DialogModule, ConfirmDialogModule, ToastModule,
    ButtonModule, InputTextModule, SelectModule
  ],
  providers: [ConfirmationService, MessageService],
  templateUrl: './admin-usuarios.html',
  styleUrls: ['./admin-usuarios.scss']
})
export class AdminUsuariosComponent implements OnInit {

  private admin      = inject(AdminService);
  private fb         = inject(FormBuilder);
  private confirmSvc = inject(ConfirmationService);
  private msg        = inject(MessageService);

  cargando       = signal(true);
  usuarios       = signal<UsuarioAdmin[]>([]);
  vista          = signal<Vista>('activos');
  countActivos   = signal(0);
  countInactivos = signal(0);

  readonly vistas: { label: string; value: Vista; icon: string }[] = [
    { label: 'Activos',   value: 'activos',   icon: 'pi pi-users' },
    { label: 'Inactivos', value: 'inactivos', icon: 'pi pi-user-minus' }
  ];

  modalVisible   = signal(false);
  guardando      = signal(false);
  editandoId     = signal<string | null>(null);
  editandoActual = signal<UsuarioAdmin | null>(null);

  readonly roles: { label: string; value: string }[] = [
    { label: 'Usuario',   value: 'USER'     },
    { label: 'Profesor',  value: 'PROFESOR' },
    { label: 'Admin',     value: 'ADMIN'    }
  ];

  form = this.fb.group({
    nombre:    ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
    apellido:  ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
    email:     ['', [Validators.required, Validators.email]],
    password:  ['', [Validators.minLength(8), Validators.maxLength(64)]],
    rol:       ['USER', Validators.required]
  });

  ngOnInit(): void { this.cargar(); }

  cambiarVista(v: Vista): void {
    this.vista.set(v);
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    const soloActivos = this.vista() === 'activos';

    // Carga la lista que se va a mostrar
    this.admin.listarUsuarios(soloActivos).subscribe({
      next: (res) => {
        this.usuarios.set(res.data ?? []);
        this.cargando.set(false);
      },
      error: () => {
        this.cargando.set(false);
        this.msg.add({ severity: 'error', summary: 'Error', detail: 'No se pudieron cargar los usuarios' });
      }
    });

    // Siempre actualiza los conteos de ambos tabs (en segundo plano)
    this.admin.listarUsuarios(true).subscribe({
      next: (r) => this.countActivos.set(r.data?.length ?? 0),
      error: () => {}
    });
    this.admin.listarUsuarios(false).subscribe({
      next: (r) => this.countInactivos.set(r.data?.length ?? 0),
      error: () => {}
    });
  }

  nuevoUsuario(): void {
    this.editandoId.set(null);
    this.editandoActual.set(null);
    this.form.reset({ nombre: '', apellido: '', email: '', password: '', rol: 'USER' });
    this.form.get('password')!.setValidators([Validators.required, Validators.minLength(8), Validators.maxLength(64)]);
    this.form.get('password')!.updateValueAndValidity();
    this.modalVisible.set(true);
  }

  editarUsuario(u: UsuarioAdmin): void {
    this.editandoId.set(u.id);
    this.editandoActual.set(u);
    this.form.reset({
      nombre: u.nombre,
      apellido: u.apellido,
      email: u.email,
      password: '',
      rol: u.rol
    });
    this.form.get('password')!.setValidators([Validators.minLength(8), Validators.maxLength(64)]);
    this.form.get('password')!.updateValueAndValidity();
    this.modalVisible.set(true);
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.value;
    const req: UsuarioAdminRequest = {
      nombre:   v.nombre!,
      apellido: v.apellido!,
      email:    v.email!,
      password: v.password || '',
      rol:      v.rol!
    };

    this.guardando.set(true);
    const obs = this.editandoId()
      ? this.admin.actualizarUsuario(this.editandoId()!, req)
      : this.admin.crearUsuario(req);

    obs.subscribe({
      next: (res) => {
        this.guardando.set(false);
        if (res.success) {
          this.modalVisible.set(false);
          this.msg.add({
            severity: 'success',
            summary: this.editandoId() ? 'Usuario actualizado' : 'Usuario creado',
            detail: `${res.data?.nombre} ${res.data?.apellido}`
          });
          this.cargar();
        } else {
          this.msg.add({ severity: 'error', summary: 'Error', detail: res.message ?? 'Operación fallida' });
        }
      },
      error: (err) => {
        this.guardando.set(false);
        const detail = err?.error?.message ?? err?.message ?? 'Error desconocido';
        this.msg.add({ severity: 'error', summary: 'Error', detail });
      }
    });
  }

  confirmarDesactivar(u: UsuarioAdmin): void {
    this.confirmSvc.confirm({
      header: 'Dar de baja',
      message: `¿Dar de baja a "${u.nombre} ${u.apellido}" (${u.email})? No podrá iniciar sesión hasta reactivarlo.`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Dar de baja',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-warning',
      accept: () => this.desactivar(u.id, u.email)
    });
  }

  desactivar(id: string, email: string): void {
    this.admin.desactivarUsuario(id).subscribe({
      next: (res) => {
        if (res.success) {
          this.msg.add({ severity: 'success', summary: 'Usuario dado de baja', detail: email });
          // Actualizar contadores inmediatamente
          this.countActivos.update(n => Math.max(0, n - 1));
          this.countInactivos.update(n => n + 1);
          this.cargar();
        }
      },
      error: (err) => {
        this.msg.add({
          severity: 'error', summary: 'No se pudo dar de baja',
          detail: err?.error?.message ?? 'Error desconocido'
        });
      }
    });
  }

  confirmarReactivar(u: UsuarioAdmin): void {
    this.confirmSvc.confirm({
      header: 'Reactivar usuario',
      message: `¿Reactivar a "${u.nombre} ${u.apellido}" (${u.email})? Volverá a poder iniciar sesión.`,
      icon: 'pi pi-question-circle',
      acceptLabel: 'Reactivar',
      rejectLabel: 'Cancelar',
      accept: () => this.reactivar(u.id, u.email)
    });
  }

  reactivar(id: string, email: string): void {
    this.admin.reactivarUsuario(id).subscribe({
      next: (res) => {
        if (res.success) {
          this.msg.add({ severity: 'success', summary: 'Usuario reactivado', detail: email });
          // Actualizar contadores inmediatamente
          this.countInactivos.update(n => Math.max(0, n - 1));
          this.countActivos.update(n => n + 1);
          this.cargar();
        }
      },
      error: (err) => {
        this.msg.add({
          severity: 'error', summary: 'No se pudo reactivar',
          detail: err?.error?.message ?? 'Error desconocido'
        });
      }
    });
  }

  confirmarCambiarRol(u: UsuarioAdmin): void {
    const nuevoRol = u.rol === 'ADMIN' ? 'USER' : 'ADMIN';
    this.confirmSvc.confirm({
      header: 'Cambiar rol',
      message: `¿Cambiar el rol de "${u.nombre} ${u.apellido}" a ${nuevoRol}?`,
      icon: 'pi pi-question-circle',
      acceptLabel: `Sí, cambiar a ${nuevoRol}`,
      rejectLabel: 'Cancelar',
      accept: () => this.cambiarRol(u.id, nuevoRol)
    });
  }

  cambiarRol(id: string, rol: string): void {
    this.admin.cambiarRolUsuario(id, rol).subscribe({
      next: (res) => {
        if (res.success) {
          this.msg.add({
            severity: 'success', summary: 'Rol actualizado',
            detail: `${res.data?.nombre} ahora es ${res.data?.rol}`
          });
          this.cargar();
        }
      },
      error: () => this.msg.add({ severity: 'error', summary: 'Error', detail: 'No se pudo cambiar el rol' })
    });
  }

  initials(u: UsuarioAdmin): string {
    return ((u.nombre?.[0] ?? '') + (u.apellido?.[0] ?? '')).toUpperCase() || '?';
  }
}
