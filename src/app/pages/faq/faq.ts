import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { LegalShellComponent } from '../../components/legal-shell/legal-shell';

interface Pregunta {
  id: string;
  pregunta: string;
  respuesta: string;
  categoria: 'general' | 'cursos' | 'pagos' | 'certificados' | 'tecnico';
}

@Component({
  selector: 'app-faq',
  standalone: true,
  imports: [CommonModule, RouterLink, LegalShellComponent],
  templateUrl: './faq.html',
  styleUrls: ['./faq.scss']
})
export class FaqComponent {

  readonly whatsapp = 'https://wa.me/525512345678';
  readonly categorias = [

    { id: 'todas', label: 'Todas', icon: 'pi pi-list' },
    { id: 'general', label: 'General', icon: 'pi pi-info-circle' },
    { id: 'cursos', label: 'Cursos', icon: 'pi pi-book' },
    { id: 'pagos', label: 'Pagos', icon: 'pi pi-credit-card' },
    { id: 'certificados', label: 'Certificados', icon: 'pi pi-certificate' },
    { id: 'tecnico', label: 'Técnico', icon: 'pi pi-cog' }
  ] as const;

  categoriaActiva = 'todas';

  readonly faqs: Pregunta[] = [
    // GENERAL
    { id: 'g1', pregunta: '¿Qué es LuxRay y qué nos diferencia?', respuesta: `LuxRay es una plataforma de capacitación especializada en electricidad residencial, comercial e industrial. Nos diferenciamos por:
• Instructores certificados con experiencia real en obra (no solo académica).
• Contenido actualizado a NOM-001-SEDE-2012, NFPA 70E y normas locales.
• Enfoque práctico: 60% teoría, 40% ejercicios y casos reales.
• Soporte directo: foros respondidos por instructores en < 24h.
• Certificación con valor curricular y código de verificación QR.`, categoria: 'general' },

    { id: 'g2', pregunta: '¿Los cursos son 100% en línea o hay parte presencial?', respuesta: `Actualmente todos nuestros cursos son 100% en línea, auto-gestionados (asíncronos) con acceso ilimitado de por vida. Estamos pilotando talleres presenciales opcionales en CDMX y Monterrey para prácticas de tableros y medición; se anunciarán en la plataforma cuando estén disponibles.`, categoria: 'general' },

    { id: 'g3', pregunta: '¿Necesito conocimientos previos para empezar?', respuesta: `No. El curso "Fundamentos de Electricidad" (Básico) está diseñado desde cero: voltaje, corriente, resistencia, ley de Ohm, circuitos simples, seguridad básica. Si ya tienes experiencia, puedes saltar directo a Intermedio o Avanzado tras una evaluación de ubicación gratuita.`, categoria: 'general' },

    // CURSOS
    { id: 'c1', pregunta: '¿Cuánto tiempo tengo para completar un curso?', respuesta: `Acceso de por vida. No hay fecha de caducidad. Puedes avanzar a tu ritmo, pausar y retomar cuando quieras. El promedio de finalización es 4–8 semanas dedicando 5–8 h/semana, pero cada alumno define su calendario.`, categoria: 'cursos' },

    { id: 'c2', pregunta: '¿Incluyen material descargable (PDF, guías, plantillas)?', respuesta: `Sí. Cada módulo tiene: guía de estudio en PDF, hoja de fórmulas, checklists de seguridad, plantillas de cálculo (caída de tensión, dimensionamiento de conductores, protección) y, donde aplica, archivos DWG/DXF de esquemas. Todo descargable sin límite.`, categoria: 'cursos' },

    { id: 'c3', pregunta: '¿Hay evaluaciones? ¿Qué pasa si repruebo?', respuesta: `Cada módulo cierra con un quiz automático (mínimo 70% para avanzar). Al final del curso hay un examen integrador. Si no apruebas, puedes reintentar ilimitadas veces tras revisar el material; no hay penalización ni costo extra.`, categoria: 'cursos' },

    { id: 'c4', pregunta: '¿Los cursos tienen validez oficial ante la SEP o STPS?', respuesta: `Nuestras constancias son de valor curricular privado (no título oficial SEP). Sin embargo, cumplen con los lineamientos de la STPS para capacitación laboral (DC-3) y son aceptadas por la mayoría de colegios de ingenieros, constructoras y áreas de mantenimiento para acreditar competencia. Emitimos también la constancia DC-3 a petición.`, categoria: 'cursos' },

    // PAGOS
    { id: 'p1', pregunta: '¿Qué métodos de pago aceptan?', respuesta: `Tarjeta de crédito/débito (Visa, Mastercard, Amex), transferencia SPEI, OXXO Pay, PayPal y pago a plazos con Kueski Pay (3, 6, 12 MSI sin intereses en tarjetas participantes). Facturamos automáticamente (CFDI 4.0) con tu RFC.`, categoria: 'pagos' },

    { id: 'p2', pregunta: '¿Hay becas, descuentos para estudiantes o empresas?', respuesta: `Sí:
• 20% descuento estudiantes con credencial vigente (verificación automática).
• 15% descuento grupos ≥ 5 personas (empresas/colegios).
• Beca "Electricista del Futuro" (100% en Fundamentos) para perfiles vulnerables — convocatoria cada cuatrimestre.
• Plan empresarial con panel de gestión, reportes de avance y factura consolidada.`, categoria: 'pagos' },

    { id: 'p3', pregunta: '¿Política de reembolso?', respuesta: `Garantía de 7 días naturales o 20% de avance (lo que ocurra primero). Reembolso 100% al método de pago original, sin preguntas. Pasado ese plazo no hay reembolso, pero puedes cambiar de curso de igual o menor valor sin costo.`, categoria: 'pagos' },

    // CERTIFICADOS
    { id: 'ce1', pregunta: '¿Cómo y cuándo recibo mi constancia?', respuesta: `Al aprobar el examen final (≥ 70%) se genera automáticamente tu constancia digital en PDF con:
• Nombre completo y CURP.
• Curso, horas, fecha de finalización.
• Código QR único de verificación (valida en luxray.com/verificar).
• Firma digital del instructor responsable.
Disponible inmediatamente en tu panel "Mis Cursos" y enviada a tu correo.`, categoria: 'certificados' },

    { id: 'ce2', pregunta: '¿La constancia tiene validez internacional?', respuesta: `Es un documento privado de capacitación. Su reconocimiento depende de cada país/institución. En México es ampliamente aceptada por constructoras, mantenimiento industrial y colegios. Para trámites migratorios o colegios extranjeros, recomendamos apostillar el documento y acompañarlo del temario detallado (lo proveemos gratis).`, categoria: 'certificados' },

    { id: 'ce3', pregunta: '¿Puedo compartir mi constancia en LinkedIn?', respuesta: `Sí. En tu panel hay botón "Agregar a LinkedIn" que pre-rellena: institución LuxRay, curso, fecha, credencial ID y enlace de verificación. También puedes descargar badge PNG para firma de correo o portafolio.`, categoria: 'certificados' },

    // TÉCNICO
    { id: 't1', pregunta: '¿Qué requisitos técnicos necesito?', respuesta: `Solo navegador actualizado (Chrome, Edge, Firefox, Safari) e internet estable (≥ 3 Mbps para video HD). La plataforma es responsive: funciona en computadora, tablet y móvil. App nativa iOS/Android en beta (acceso anticipado en perfil).`, categoria: 'tecnico' },

    { id: 't2', pregunta: '¿Los videos se pueden descargar para ver offline?', respuesta: `Por derechos de autor y actualizaciones constantes, los videos no son descargables. Sin embargo, la app móvil (beta) permite caché temporal de lecciones para ver sin conexión hasta 30 días.`, categoria: 'tecnico' },

    { id: 't3', pregunta: '¿Qué hago si tengo problemas de acceso o reproducción?', respuesta: `1) Borra caché/cookies del navegador. 2) Prueba en incógnito u otro navegador. 3) Verifica que no tengas bloqueadores de scripts (adblock, uBlock) en app.luxray.com. 4) Si persiste, abre ticket en Soporte (ícono 🎧 en la plataforma) o escribe a soporte@luxray.com con captura de error, navegador y hora. Respondemos en < 4h hábiles.`, categoria: 'tecnico' }
  ];

  get faqsFiltrados(): Pregunta[] {
    if (this.categoriaActiva === 'todas') return this.faqs;
    return this.faqs.filter(f => f.categoria === this.categoriaActiva);
  }

  setCategoria(cat: string): void { this.categoriaActiva = cat; }
}