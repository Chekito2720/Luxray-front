import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LegalShellComponent } from '../../components/legal-shell/legal-shell';

@Component({
  selector: 'app-terminos',
  standalone: true,
  imports: [RouterLink, LegalShellComponent],
  template: `
    <app-legal-shell
      tag="Términos y Condiciones"
      titulo="Términos y Condiciones"
      actualizacion="1 de enero de 2026">

      <p class="lead">
        Al registrarte y utilizar los servicios de LuxRay, aceptas los términos detallados a
        continuación. Te recomendamos leer este documento completo antes de iniciar tu capacitación.
      </p>

      <h2>1. Aceptación de los términos</h2>
      <p>
        El acceso y uso de la plataforma LuxRay (en adelante "el Servicio") implica la aceptación
        plena de estos Términos y Condiciones, así como de nuestra Política de Privacidad. Si no
        estás de acuerdo con cualquiera de los términos aquí expuestos, te pedimos no utilizar el
        Servicio.
      </p>

      <h2>2. Descripción del servicio</h2>
      <p>
        LuxRay ofrece cursos en línea y capacitación especializada en electricidad residencial,
        comercial e industrial, que incluyen material didáctico, evaluaciones y certificación al
        completar satisfactoriamente cada programa.
      </p>
      <p>El Servicio incluye:</p>
      <ul>
        <li>Lecciones en video, documentos descargables y recursos complementarios.</li>
        <li>Evaluaciones interactivas por cada módulo.</li>
        <li>Foros de soporte y respuesta de instructores en un horario determinado.</li>
        <li>Constancia de finalización digital con valor curricular no oficial.</li>
      </ul>
      <p>
        LuxRay se reserva el derecho de modificar el catálogo, contenido y disponibilidad de los
        cursos en cualquier momento, sin previo aviso, sin que ello genere obligación de compensación.
      </p>

      <h2>3. Registro y cuenta de usuario</h2>
      <h3>3.1 Responsabilidad sobre los datos</h3>
      <p>
        El usuario debe proporcionar información veraz y actualizada al registrarse. Es responsable
        de mantener la confidencialidad de su contraseña y de todos los usos ocurridos bajo su cuenta.
      </p>
      <h3>3.2 Edad mínima</h3>
      <p>
        Para registrarse y contratar servicios es necesario ser mayor de 18 años o contar con
        autorización legal de un tutor.
      </p>
      <h3>3.3 Una cuenta por persona</h3>
      <p>
        Queda prohibido compartir credenciales o crear múltiples cuentas para eludir cobros. LuxRay
        podrá suspender o cancelar cuentas que infrinjan esta cláusula.
      </p>

      <h2>4. Pagos y reembolsos</h2>
      <h3>4.1 Precios</h3>
      <p>
        Los precios de los cursos se muestran en pesos mexicanos (MXN) e incluyen impuestos aplicables
        salvo que se indique lo contrario. Los pagos se procesan a través de proveedores certificados
        de pago electrónico.
      </p>
      <h3>4.2 Reembolsos</h3>
      <p>
        El usuario puede solicitar el reembolso del 100% del costo dentro de los primeros 7 días
        naturales posteriores a la compra, siempre y cuando su progreso no exceda el 20% del curso.
        Pasado este plazo, no procede reembolso alguno.
      </p>
      <h3>4.3 Promociones</h3>
      <p>
        Las ofertas, descuentos y planes de pago promocionales son temporales y no acumulables salvo
        indicación expresa.
      </p>

      <h2>5. Propiedad intelectual</h2>
      <p>
        Todos los videos, lecciones, textos, logotipos, código, evaluaciones y demás material
        distribuido dentro de la plataforma son propiedad intelectual de LuxRay o de los instructores
        que la han autorizado. Está <strong>estrictamente prohibido</strong>:
      </p>
      <ul>
        <li>Reproducir, copiar, distribuir o comercializar el contenido sin autorización escrita.</li>
        <li>Descargar videos para uso fuera de la plataforma (excepto material explícitamente descargable).</li>
        <li>Subir o transmitir el contenido a plataformas de terceros.</li>
        <li>Utilizar el material para fines distintos a la formación personal del usuario.</li>
      </ul>
      <p>
        Las constancias de finalización emitidas por LuxRay son personales e intransferibles.
      </p>

      <h2>6. Conducta del usuario</h2>
      <p>El usuario se compromete a:</p>
      <ul>
        <li>Utilizar la plataforma con fines lícitos y educativos.</li>
        <li>Respetar a instructores y demás estudiantes en foros y canales de soporte.</li>
        <li>No introducir código malicioso, scripts automatizados o intentos de scraping.</li>
        <li>No suplantar a terceros ni falsificar constancias o certificaciones.</li>
      </ul>

      <h2>7. Limitación de responsabilidad</h2>
      <p>
        LuxRay no garantiza resultados de empleabilidad derivados de la finalización de sus
        cursos. La aplicación práctica del contenido —especialmente en instalaciones eléctricas
        reales— es responsabilidad del usuario, quien debe cumplir con todas las normas locales
        aplicables (NOM-001-SEDE, normas estatales, permisos de colegios profesionales, etc.).
      </p>
      <p>
        LuxRay no se hace responsable por daños, lesiones o pérdidas económicas derivadas de una
        aplicación incorrecta del contenido de los cursos.
      </p>

      <h2>8. Suspensión y cancelación</h2>
      <p>
        LuxRay podrá suspender temporal o definitivamente el acceso al Servicio a cualquier usuario
        que infrinja estos Términos, sin derecho a reembolso en caso de violación grave o
        reincidencia.
      </p>

      <h2>9. Modificaciones</h2>
      <p>
        LuxRay podrá actualizar estos Términos en cualquier momento. Las modificaciones entrarán
        en vigor a partir de su publicación en esta página. Se notificará también mediante correo
        electrónico a los usuarios activos cuando los cambios sean sustanciales.
      </p>

      <h2>10. Ley aplicable y jurisdicción</h2>
      <p>
        Estos Términos se rigen por las leyes vigentes en los Estados Unidos Mexicanos. Cualquier
        controversia será resuelta ante los tribunales competentes de la Ciudad de México, renunciando
        expresamente a cualquier otra jurisdicción que pudiera corresponder.
      </p>

      <h2>11. Contacto</h2>
      <p>
        Para dudas legales relacionadas con este documento, puedes escribir a
        <a href="mailto:contacto@luxray.com">contacto@luxray.com</a> o visitar
        nuestra sección de
        <a routerLink="/contacto">atención al cliente</a>.
      </p>

    </app-legal-shell>
  `
})
export class TerminosComponent {}
