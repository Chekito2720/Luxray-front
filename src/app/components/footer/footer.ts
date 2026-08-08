import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

interface EnlaceRapido {
  label: string;
  comando?: string[];
  fragment?: string;
  externo?: string;
}

interface RedSocial {
  nombre: string;
  url: string;
  iconClass: string;
}

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './footer.html',
  styleUrls: ['./footer.scss']
})
export class FooterComponent {

  readonly anio = new Date().getFullYear();
  readonly emailContacto = 'contacto&#64;luxray.com';
  readonly telefono = '+52 55 1234 5678';
  readonly direccion = 'Av. Reforma 123, CDMX, México';

  readonly enlacesRapidos: EnlaceRapido[] = [
    { label: 'Inicio', comando: ['/'] },
    { label: 'Catálogo de Cursos', comando: ['/cursos'] },
    { label: 'Mis Cursos', comando: ['/mis-cursos'] },
    { label: 'Acerca de Nosotros', comando: ['/acerca-de'] },
    { label: 'Preguntas Frecuentes', comando: ['/faq'] },
    { label: 'Contacto', comando: ['/contacto'] },
    { label: 'Términos y Condiciones', comando: ['/terminos'] },
    { label: 'Política de Privacidad', comando: ['/privacidad'] }
  ];

  readonly redes: RedSocial[] = [
    { nombre: 'Facebook', url: 'https://facebook.com/', iconClass: 'pi pi-facebook' },
    { nombre: 'Instagram', url: 'https://instagram.com/', iconClass: 'pi pi-instagram' },
    { nombre: 'X (Twitter)', url: 'https://x.com/', iconClass: 'pi pi-twitter' },
    { nombre: 'LinkedIn', url: 'https://linkedin.com/', iconClass: 'pi pi-linkedin' },
    { nombre: 'YouTube', url: 'https://youtube.com/', iconClass: 'pi pi-youtube' }
  ];

  readonly cursosDestacados: string[] = [
    'Instalación Residencial',
    'Sistemas Industriales',
    'Normativa NOM-001',
    'Energía Solar'
  ];
}
