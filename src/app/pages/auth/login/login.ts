import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './login.html',
  styleUrls: ['./login.scss']
})
export class LoginComponent {

  email = '';
  password = '';
  rememberMe = false;
  showPassword = false;
  loading = false;
  emailError = '';
  passwordError = '';
  errorGeneral = '';

  private readonly STORAGE_KEY_REMEMBER = 'luxray_remember';

  private auth  = inject(AuthService);
  private router = inject(Router);
  private route  = inject(ActivatedRoute);

  /**
   * Lee los params una vez al construir; si veníamos redirigidos por un guard
   * preservamos la URL destino.
   */
  private returnUrl = '';

  init(): void {
    this.returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') || '/';
  }

  ngOnInit(): void {
    this.init();
    if (this.auth.isLoggedIn()) {
      // Si ya está logueado, redirigir a su destino (returnUrl o dashboard según rol)
      const destino = this.returnUrl && this.returnUrl !== '/' ? this.returnUrl : this.auth.getRedirectUrl();
      this.router.navigateByUrl(destino);
    }

    // Restaurar email si eligió "Recordarme"
    try {
      const remembered = localStorage.getItem(this.STORAGE_KEY_REMEMBER);
      if (remembered) this.email = remembered;
    } catch {}
  }

  onLogin(): void {
    this.emailError = '';
    this.passwordError = '';
    this.errorGeneral = '';
    let valid = true;

    if (!this.email) {
      this.emailError = 'El correo es requerido.'; valid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email)) {
      this.emailError = 'Ingresa un correo válido.'; valid = false;
    }
    if (!this.password) {
      this.passwordError = 'La contraseña es requerida.'; valid = false;
    } else if (this.password.length < 8) {
      // Misma regla mínima que el backend (@Size(min = 8))
      this.passwordError = 'La contraseña debe tener al menos 8 caracteres.'; valid = false;
    }
    if (!valid) return;

    this.loading = true;

    // Si "Recordarme" está activo, guardamos el email; si no, lo limpiamos.
    try {
      if (this.rememberMe) {
        localStorage.setItem(this.STORAGE_KEY_REMEMBER, this.email);
      } else {
        localStorage.removeItem(this.STORAGE_KEY_REMEMBER);
      }
    } catch {}

    this.auth.login({ email: this.email, password: this.password, rememberMe: this.rememberMe }).subscribe({
      next: () => {
        this.loading = false;
        // Si venía de un returnUrl (guard), lo respetamos; si no, redirigimos según rol
        const destino = this.returnUrl && this.returnUrl !== '/' ? this.returnUrl : this.auth.getRedirectUrl();
        this.router.navigateByUrl(destino);
      },
      error: (err) => {
        this.loading = false;
        this.errorGeneral = this.mensajeErrorLogin(err);
      }
    });
  }

  private mensajeErrorLogin(err: any): string {
    const status = Number(err?.status ?? 0);
    if (status === 0 || [502, 503, 504].includes(status)) {
      return 'El servicio está despertando o no responde. Espera unos segundos e intenta de nuevo.';
    }
    return err?.error?.message || 'Credenciales incorrectas. Intenta de nuevo.';
  }
}
