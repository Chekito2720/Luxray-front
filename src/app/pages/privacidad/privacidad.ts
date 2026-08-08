import { Component } from '@angular/core';
import { LegalShellComponent } from '../../components/legal-shell/legal-shell';

@Component({
  selector: 'app-privacidad',
  standalone: true,
  imports: [LegalShellComponent],
  template: `
    <app-legal-shell
      tag="Política de Privacidad"
      titulo="Política de Privacidad"
      actualizacion="1 de enero de 2026">

      <p class="lead">
        Tu privacidad es prioritaria para LuxRay. Este documento explica qué datos personales
        recabamos, con qué fin, cómo los protegemos y cuáles son tus derechos como titular.
      </p>

      <h2>1. Responsable del tratamiento de datos</h2>
      <p>
        <strong>LuxRay Capacitación Eléctrica S.A. de C.V.</strong>, con domicilio en Av. Reforma
        123, Col. Centro, CDMX, C.P. 06000, es responsable del tratamiento de tus datos personales
        conforme a la LFPDPPP (Ley Federal de Protección de Datos Personales en Posesión de los
        Particulares).
      </p>

      <h2>2. Datos que recabamos</h2>
      <h3>2.1 Datos que nos proporcionas directamente</h3>
      <ul>
        <li>Nombre, apellido y correo electrónico al registrarte.</li>
        <li>Teléfono de contacto cuando nos lo proporcionas (formulario, perfil).</li>
        <li>Información de pago procesada por nuestro proveedor (Mercado Pago / Stripe). LuxRay no almacena números de tarjeta.</li>
        <li>Mensajes y consultas que nos envías por canales de soporte.</li>
      </ul>
      <h3>2.2Datos obtenidos automáticamente</h3>
      <ul>
        <li>Dirección IP, tipo de navegador y sistema operativo.</li>
        <li>Páginas visitadas dentro de la plataforma y progreso por curso.</li>
        <li>Datos de navegación anónimos mediante cookies y herramientas de analítica web.</li>
      </ul>

      <h2>3. Finalidades del tratamiento</h2>
      <h3>3.1 Finalidades primarias</h3>
      <ul>
        <li>Prestar el servicio de capacitación contratado.</li>
        <li>Generar y emitir constancias de finalización.</li>
        <li>Comunicación con el usuario relacionada con su curso.</li>
      </ul>
      <h3>3.2 Finalidades secundarias</h3>
      <ul>
        <li>Mejora del contenido y la experiencia de aprendizaje.</li>
        <li>Envío de boletines, promociones y novedades (opt-in).</li>
        <li>Estudios estadísticos y de comportamiento del usuario (anonimizados).</li>
      </ul>
      <p>
        Puedes oponerte al tratamiento de tus datos para fines secundarios enviando tu solicitud a
        <a href="mailto:privacidad@luxray.com">privacidad@luxray.com</a>.
      </p>

      <h2>4. Transferencias de datos</h2>
      <p>
        LuxRay no vende ni renta tus datos personales. Compartimos información únicamente con
        proveedores necesarios para la operación:
      </p>
      <ul>
        <li><strong>Proveedores de pago</strong> (para procesar transacciones).</li>
        <li><strong>Servicios de correo electrónico</strong> (para envío de notificaciones).</li>
        <li><strong>Herramientas de analítica web</strong> (Google Analytics, con datos agregados).</li>
        <li><strong>Plataformas de video</strong> (hosting de las lecciones).</li>
      </ul>
      <p>
        Cada proveedor cumple con política de privacidad propia y trata los datos en modo confidencial.
      </p>

      <h2>5. Cookies y tecnologías similares</h2>
      <p>
        Utilizamos cookies para recordar tu sesión, mostrar contenido relevante y obtener métricas
        de uso. Puedes deshabilitar las cookies no esenciales desde tu navegador, pero podrías perder
        funcionalidades como el inicio de sesión persistente.
      </p>

      <h2>6. Seguridad de los datos</h2>
      <p>
        Implementamos medidas técnicas y administrativas razonables para proteger tus datos:
      </p>
      <ul>
        <li>Cifrado HTTPS/TLS en todas las conexiones.</li>
        <li>Tokenización de contraseñas (bcrypt).</li>
        <li>Acceso restringido a datos personales por parte del personal interno.</li>
        <li>Auditorías periódicas y respaldo en centros seguros.</li>
      </ul>
      <p>
        En caso de incidente de seguridad que represente riesgo a tu privacidad, LuxRay te
        notificará en términos de la legislación aplicable.
      </p>

      <h2>7. Tus derechos ARCO</h2>
      <p>
        Como titular de los datos personales, en cualquier momento puedes ejercer tus derechos:
      </p>
      <ul>
        <li><strong>Acceso</strong> a tus datos.</li>
        <li><strong>Rectificación</strong> de datos incorrectos o incompletos.</li>
        <li><strong>Cancelación</strong> (eliminación) de tus datos.</li>
        <li><strong>Oposición</strong> al tratamiento para fines específicos.</li>
      </ul>
      <p>
        Para ejercerlos, envía tu solicitud a <a href="mailto:privacidad@luxray.com">privacidad@luxray.com</a>
        con copia de tu identificación oficial. Responderemos en un plazo máximo de 20 días hábiles.
      </p>

      <h2>8. Conservación de los datos</h2>
      <p>
        Mantendremos tus datos durante la vigencia de la relación contractual y por los plazos
        legales aplicables. Posteriormente se suprimirán o anonimizarán, salvo conservación por
        obligaciones legales.
      </p>

      <h2>9. Cambios a esta política</h2>
      <p>
        LuxRay puede actualizar esta Política. Las modificaciones serán publicadas en esta página
        y comunicadas por correo electrónico cuando sean sustanciales.
      </p>

      <h2>10. Contacto</h2>
      <p>
        Para consultas relacionadas con tu privacidad, comunícate con nuestro Encargado de Datos:
      </p>
      <ul>
        <li>Correo: <a href="mailto:privacidad@luxray.com">privacidad@luxray.com</a></li>
        <li>Teléfono: +52 55 1234 5678</li>
        <li>Domicilio: Av. Reforma 123, Col. Centro, CDMX, México.</li>
      </ul>

    </app-legal-shell>
  `
})
export class PrivacidadComponent {}
