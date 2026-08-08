import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';

interface Feature {
  iconClass: string;
  title: string;
  description: string;
}

interface Course {
  level: string;
  title: string;
  description: string;
  duration: string;
  lessons: number;
  students: number;
  benefits: string[];
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './home.html',
  styleUrls: ['./home.scss']
})
export class HomeComponent {

  readonly features: Feature[] = [
    {
      iconClass: 'pi pi-verified',
      title: 'Constancia con validez oficial',
      description: 'Recibe una constancia tipo DC-3 registrada ante la STPS, reconocida por CFE, constructoras y colegios de ingenieros para tu habilitación profesional.'
    },
    {
      iconClass: 'pi pi-users',
      title: 'Instructores con experiencia real',
      description: 'Aprende de ingenieros que actualmente ejecutan proyectos eléctricos. No son "coaches motivacionales": cada lección viene de la trinchera.'
    },
    {
      iconClass: 'pi pi-cog',
      title: '70% práctica, 30% teoría',
      description: 'Diseñamos circuitos, calculamos protecciones, dimensionamos conductores. Te vas listo para cotizar tu primera instalación.'
    },
    {
      iconClass: 'pi pi-bolt',
      title: 'Normativa vigente siempre',
      description: 'Comité técnico trimestral actualiza el contenido según NOM-001-SEDE-2012, NFPA 70E y RETIE. Te avisamos cuando haya cambios normativos.'
    },
    {
      iconClass: 'pi pi-headphones',
      title: 'Soporte real de instructores',
      description: 'Resuelve dudas directamente con tus instructors en foros dedicados. Respuesta promedio: menos de 24 horas hábiles. Nunca te quedas atorado.'
    },
    {
      iconClass: 'pi pi-certificate',
      title: 'Bolsa de trabajo exclusiva',
      description: 'Empresas afines contratan directamente a nuestros egresados. Acceso gratuito a la bolsa de empleo y eventos de networking trimestrales.'
    }
  ];

  readonly courses: Course[] = [
    {
      level: 'BÁSICO',
      title: 'Fundamentos de Electricidad',
      description: 'El curso perfecto si partes de cero. Aprende voltaje, corriente, resistencia, ley de Ohm y circuitos básicos en 12 horas de video + ejercicios prácticos.',
      duration: '12 horas',
      lessons: 24,
      students: 2400,
      benefits: [
        'Sin requisitos previos',
        'Laboratorios virtuales incluidos',
        'Constancia DC-3 al terminar'
      ]
    },
    {
      level: 'INTERMEDIO',
      title: 'Instalaciones Residenciales',
      description: 'Domina la normatividad mexicana para instalar, mantener y diagnosticar sistemas eléctricos en viviendas. Diseño, cálculo y supervisión con casos reales.',
      duration: '20 horas',
      lessons: 38,
      students: 1850,
      benefits: [
        'Plantillas de cálculo descargables',
        'Casos reales de campo',
        'Preparación credencial CIEE'
      ]
    },
    {
      level: 'AVANZADO',
      title: 'Sistemas Industriales',
      description: 'Lleva tus habilidades al siguiente nivel: control de motores, tableros de distribución, PLC, variadores, automatización. Para profesionales en activo.',
      duration: '30 horas',
      lessons: 55,
      students: 980,
      benefits: [
        'Simuladores de PLC incluidos',
        'Diagramas unifilares DWG',
        'Acceso a bolsa industrial'
      ]
    }
  ];

  constructor(private router: Router) {}

  verCursos(): void {
    this.router.navigate(['/cursos']);
  }
}