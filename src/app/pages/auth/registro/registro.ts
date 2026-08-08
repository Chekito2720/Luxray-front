import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-registro',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './registro.html',
  styleUrls: ['./registro.scss']
})
export class RegistroComponent {

  nombre = '';
  apellido = '';
  email = '';
  password = '';
  confirmPassword = '';
  acceptTerms = false;
  showPassword = false;
  showConfirm = false;
  loading = false;

  nombreError = '';
  apellidoError = '';
  emailError = '';
  passwordError = '';
  confirmError = '';
  termsError = '';
  errorGeneral = '';

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  get strengthPercent(): number {
    const p = this.password;
    if (!p) return 0;
    let score = 0;
    if (p.length >= 8) score += 25;
    if (/[A-Z]/.test(p)) score += 25;
    if (/[0-9]/.test(p)) score += 25;
    if (/[^A-Za-z0-9]/.test(p)) score += 25;
    return score;
  }

  get strengthClass(): string {
    const s = this.strengthPercent;
    if (s <= 25) return 'weak';
    if (s <= 50) return 'fair';
    if (s <= 75) return 'good';
    return 'strong';
  }

  get strengthLabel(): string {
    const s = this.strengthPercent;
    if (s <= 25) return 'Débil';
    if (s <= 50) return 'Regular';
    if (s <= 75) return 'Buena';
    return 'Fuerte';
  }

  onRegister(): void {
    this.nombreError = ''; this.apellidoError = ''; this.emailError = '';
    this.passwordError = ''; this.confirmError = ''; this.termsError = '';
    this.errorGeneral = '';
    let valid = true;

    if (!this.nombre.trim()) { this.nombreError = 'El nombre es requerido.'; valid = false; }
    if (!this.apellido.trim()) { this.apellidoError = 'El apellido es requerido.'; valid = false; }
    if (!this.email) { this.emailError = 'El correo es requerido.'; valid = false; }
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email)) { this.emailError = 'Ingresa un correo válido.'; valid = false; }
    if (!this.password) { this.passwordError = 'La contraseña es requerida.'; valid = false; }
    else if (this.password.length < 8) { this.passwordError = 'Mínimo 8 caracteres.'; valid = false; }
    if (!this.confirmPassword) { this.confirmError = 'Confirma tu contraseña.'; valid = false; }
    else if (this.password !== this.confirmPassword) { this.confirmError = 'Las contraseñas no coinciden.'; valid = false; }
    if (!this.acceptTerms) { this.termsError = 'Debes aceptar los términos y condiciones.'; valid = false; }

    if (!valid) return;

    this.loading = true;
    this.authService.registro({
      nombre: this.nombre,
      apellido: this.apellido,
      email: this.email,
      password: this.password,
      acceptTerms: this.acceptTerms
    }).subscribe({
      next: () => {
        this.loading = false;
        this.router.navigate(['/']);
      },
      error: (err) => {
        this.loading = false;
        this.errorGeneral = err.error?.message || 'Error al registrar. Intenta de nuevo.';
      }
    });
  }
}