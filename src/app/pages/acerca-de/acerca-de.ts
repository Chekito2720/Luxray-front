import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AccordionModule } from 'primeng/accordion';
import { TagModule } from 'primeng/tag';

@Component({
  selector: 'app-acerca-de',
  standalone: true,
  imports: [CommonModule, RouterLink, AccordionModule, TagModule],
  templateUrl: './acerca-de.html',
  styleUrls: ['./acerca-de.scss']
})
export class AcercaDeComponent {

  readonly anioFundacion = 2021;
  readonly cursosPublicados = 24;
  readonly estudiantesActivos = 8420;
  readonly instructoresCertificados = 12;
  readonly sedesPresenciales = 3;
  readonly tasaAprobacion = 94;

  readonly valores = [
    { icono: 'pi pi-verified', titulo: 'Calidad Certificada', descripcion: 'Cada curso es revisado por ingenieros eléctricos con 15+ años de experiencia. Garantía de contenido vigente según NOM-001-SEDE-2012.' },
    { icono: 'pi pi-users', titulo: 'Enfoque Práctico', descripcion: 'El 70% de cada curso son ejercicios reales, simulaciones y proyectos. No solo teoría: construyes circuitos, diagnosticas fallas, diseñas instalaciones.' },
    { icono: 'pi pi-clock', titulo: 'Tu Ritmo, Tu Tiempo', descripcion: 'Acceso ilimitado 24/7. Sin horarios fijos. Avanzas cuando puedes, repites lo que necesites. La certificación se otorga al demostrar competencia.' },
    { icono: 'pi pi-shield', titulo: 'Seguridad Ante Todo', descripcion: 'Cada módulo incluye protocolos de seguridad eléctrica, EPP obligatorio y procedimientos de bloqueo/etiquetado (LOTO). Formamos profesionales responsables.' },
    { icono: 'pi pi-award', titulo: 'Reconocimiento Oficial', descripcion: 'Nuestras constancias son válidas ante STPS (DC-3) y son aceptadas por CFE, contratistas y dependencias para trámites de habilitación.' },
    { icono: 'pi pi-heart', titulo: 'Comunidad LuxRay', descripcion: 'Foro de alumnos, mentoría de instructores, bolsa de trabajo exclusiva y eventos de networking trimestrales. Nunca estudias solo.' }
  ];

  readonly instructores = [
    { nombre: 'Ing. Roberto Mendoza', titulo: 'Especialista en Instalaciones Industriales', experiencia: '22 años', foto: 'assets/img/instructor-avatar.svg', cursos: 8, alumnos: 3100, certs: ['PE', 'CFE Habilitado', 'OSHA 30h'] },
    { nombre: 'Ing. Patricia Vázquez', titulo: 'Experta en Eficiencia Energética y Solar', experiencia: '16 años', foto: 'assets/img/instructor-avatar.svg', cursos: 5, alumnos: 1800, certs: ['NABCEP PV', 'ISO 50001'] },
    { nombre: 'Ing. Carlos Herrera', titulo: 'Maestro en Automatización y Control', experiencia: '18 años', foto: 'assets/img/instructor-avatar.svg', cursos: 6, alumnos: 2200, certs: ['Siemens S7', 'Rockwell CCNA'] },
    { nombre: 'Mtra. Lucía Gómez', titulo: 'Normatividad y Seguridad Eléctrica', experiencia: '14 años', foto: 'assets/img/instructor-avatar.svg', cursos: 4, alumnos: 1320, certs: ['NOM-001', 'NFPA 70E'] }
  ];

  readonly hitos = [
    { anio: 2021, titulo: 'Fundación de LuxRay', descripcion: 'Nace en CDMX con la misión de profesionalizar la capacitación eléctrica en México. Primer curso: Fundamentos de Electricidad.' },
    { anio: 2022, titulo: 'Alianza con CFE Capacitación', descripcion: 'Convenio para homologar contenidos con normas oficiales. Inicio de constancias DC-3 válidas ante STPS.' },
    { anio: 2023, titulo: 'Plataforma LMS Propia', descripcion: 'Lanzamiento de LuxRay Campus: video HD, quizzes adaptativos, foro, certificado digital blockchain.' },
    { anio: 2024, titulo: 'Expansión Nacional', descripcion: 'Sedes prácticas en CDMX, Guadalajara y Monterrey. 8,000+ alumnos activos. Programa Empresas lanzado.' },
    { anio: 2025, titulo: 'Certificación ISO 21001', descripcion: 'Sistema de gestión para organizaciones educativas certificado. Reconocimiento internacional de calidad.' },
    { anio: 2026, titulo: 'LuxRay Lab — Centro de Innovación', descripcion: 'Inauguración de laboratorio de 1,200 m² con tableros reales, simuladores PLC, bancada solar y realidad virtual.' }
  ];

  readonly preguntasFundador = [
    { pregunta: '¿Por qué crear LuxRay?', respuesta: 'Porque la electricidad en México tiene un rezago formativo brutal. El 68% de los "electricistas" no tienen certificación formal. Eso cuesta vidas y dinero. LuxRay existe para cambiar esa estadística.' },
    { pregunta: '¿Qué los diferencia de YouTube o cursos baratos?', respuesta: 'Curaduría experta, práctica supervisada, constancia con validez legal y comunidad. Un video no te corrige el torque en una conexión; un instructor certificado sí.' },
    { pregunta: '¿Cómo garantizan que el alumno aprende?', respuesta: 'Evaluación continua: quizzes por módulo, proyecto integrador final, examen práctico presencial (opcional) y defensa de caso. No hay certificado por asistencia, solo por competencia demostrada.' }
  ];
}
