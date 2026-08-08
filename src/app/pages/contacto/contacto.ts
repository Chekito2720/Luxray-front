import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { MessageModule } from 'primeng/message';

interface OpcionInteres {
  label: string;
  value: string;
}

@Component({
  selector: 'app-contacto',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    InputTextModule,
    TextareaModule,
    ButtonModule,
    SelectModule,
    MessageModule
  ],
  templateUrl: './contacto.html',
  styleUrls: ['./contacto.scss']
})
export class ContactoComponent {

  readonly Empresa    = 'LuxRay — Cursos de Electricidad';
  readonly Direccion  = 'Av. Reforma 123, Col. Centro, CDMX, México';
  readonly CodigoPost = '06000';
  readonly Email      = 'contacto@luxray.com';
  readonly Telefono   = '+52 55 1234 5678';
  readonly Whatsapp   = 'https://wa.me/525512345678';

  readonly HorarioCortado = 'Lunes a Viernes · 9:00 a 18:00';
  readonly HorarioFinde   = 'Sábados · 10:00 a 14:00';

  readonly Redes = [
    { nombre: 'Facebook',  url: 'https://facebook.com/',         iconClass: 'pi pi-facebook' },
    { nombre: 'Instagram', url: 'https://instagram.com/',         iconClass: 'pi pi-instagram' },
    { nombre: 'X',          url: 'https://x.com/',                 iconClass: 'pi pi-twitter' },
    { nombre: 'LinkedIn',  url: 'https://linkedin.com/',          iconClass: 'pi pi-linkedin' },
    { nombre: 'YouTube',   url: 'https://youtube.com/',           iconClass: 'pi pi-youtube' }
  ];

  readonly opcionesInteres: OpcionInteres[] = [
    { label: 'Información general',     value: 'general' },
    { label: 'Cursos residenciales',    value: 'residencial' },
    { label: 'Cursos industriales',     value: 'industrial' },
    { label: 'Capacitación a empresa',  value: 'empresa' },
    { label: 'Facturación / Pagos',     value: 'facturacion' },
    { label: 'Soporte técnico',         value: 'soporte' }
  ];

  formulario: FormGroup;
  enviando   = signal(false);
  enviado    = signal(false);
  errorEnvio = signal('');

  constructor(private fb: FormBuilder) {
    this.formulario = this.fb.group({
      nombre:    ['', [Validators.required, Validators.minLength(2)]],
      email:     ['', [Validators.required, Validators.email]],
      telefono:  ['', [Validators.pattern(/^[+0-9 ()-]+$/)]],
      interes:   ['general', [Validators.required]],
      mensaje:   ['', [Validators.required, Validators.minLength(10), Validators.maxLength(800)]]
    });
  }

  get f() { return this.formulario.controls; }

  invalid(control: string): boolean {
    const c = this.f[control];
    return c.invalid && (c.dirty || c.touched);
  }

  enviar(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    this.enviando.set(true);
    this.errorEnvio.set('');

    // Mock: una vez que exista backend, sustituir por POST /contacto
    setTimeout(() => {
      this.enviando.set(false);
      // Simulamos éxito en el 100% de los casos para la demo
      this.enviado.set(true);
      this.formulario.reset({ interes: 'general' });
    }, 1100);
  }

  nuevoMensaje(): void {
    this.enviado.set(false);
  }
}
