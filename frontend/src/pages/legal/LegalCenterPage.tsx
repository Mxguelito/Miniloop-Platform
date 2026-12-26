import { ArrowLeft, FileText, ShieldCheck, ShoppingBag, MessageCircle, RotateCcw, CircleAlert, Mail, Building2, LockKeyhole } from "lucide-react";
import { Link } from "react-router-dom";
import MarketingBrand from "../../components/branding/MarketingBrand";

export default function LegalCenterPage() {
  return (
    <main className="legal-center">
      <header className="legal-center__top">
        <MarketingBrand />
        <Link to="/" className="legal-center__back"><ArrowLeft size={18} /> Inicio</Link>
      </header>
      <div className="legal-center__hero">
        <ShieldCheck size={36} aria-hidden="true"/>
        <h1>Centro legal y de ayuda</h1>
        <p>Información sobre consorcios, suscripciones, compras y protección de datos personales.</p>
      </div>
      <aside className="legal-center__notice" role="note">
        <CircleAlert size={22} aria-hidden="true"/>
        <div><strong>Versión de preparación comercial</strong>
        <p>Estos textos son borradores pendientes de revisión. El titular, domicilio, CUIT y disponibilidad de atención todavía deben confirmarse. No constituyen condiciones definitivas de contratación ni una autorización de lanzamiento.</p></div>
      </aside>
      <nav className="legal-center__nav" aria-label="Secciones legales">
        <a href="#condiciones"><FileText size={18}/> Condiciones</a>
        <a href="#privacidad"><ShieldCheck size={18}/> Privacidad</a>
        <a href="#consorcios"><Building2 size={18}/> Consorcios</a>
        <a href="#seguridad"><LockKeyhole size={18}/> Seguridad</a>
        <a href="#compras"><ShoppingBag size={18}/> Compras</a>
        <a href="#ayuda"><MessageCircle size={18}/> Ayuda</a>
      </nav>
      <section id="condiciones" className="legal-center__card">
        <h2><FileText aria-hidden="true"/> Condiciones de uso</h2>
        <p>MiniLoop reúne herramientas de comercio, seguimiento de pedidos, Delivery y administración de consorcios. La disponibilidad depende de cada zona y servicio.</p>
        <p>La cuenta es personal. Usá información correcta, protegé tus credenciales y no realices pedidos fraudulentos ni accedas a información ajena sin autorización.</p>
        <p>Antes de contratar deben identificarse el proveedor responsable, el precio total, la forma de pago y las condiciones del servicio. Los derechos del consumidor no se limitan por estas condiciones.</p>
      </section>
      <section id="consorcios" className="legal-center__card">
        <h2><Building2 aria-hidden="true"/> Consorcios y suscripciones</h2>
        <p>MiniLoop brinda herramientas de gestión. El administrador y el consorcio conservan sus responsabilidades legales, las decisiones sobre expensas y la rendición de cuentas.</p>
        <p>Las suscripciones al software y los fondos del consorcio son conceptos distintos. El registro de una expensa o un comprobante no constituye por sí mismo una transferencia bancaria ni una factura emitida por MiniLoop.</p>
        <p>Antes de contratar deben confirmarse la representación del consorcio, el alcance del servicio, precio, renovación, cancelación, condiciones de acceso y devolución de datos.</p>
        <Link className="legal-center__action" to="/soluciones/consorcios">Conocer Consorcios</Link>
      </section>
      <section id="privacidad" className="legal-center__card">
        <h2><ShieldCheck aria-hidden="true"/> Privacidad y datos</h2>
        <p>Las funciones actuales utilizan datos de cuenta, perfil, pedidos, direcciones de entrega, actividad y, si corresponde, información vinculada con comercios, repartidores o consorcios.</p>
        <ul>
          <li>Los datos de cuenta permiten identificarte y administrar el acceso.</li>
          <li>Los datos del pedido permiten gestionar la compra, sus estados, la entrega y los reclamos.</li>
          <li>Los datos necesarios para preparar y entregar pedidos se comparten con los participantes autorizados de la operación, según su función.</li>
          <li>Las preferencias de actividad y el token de sesión utilizan almacenamiento local del navegador. Las notificaciones push requieren activación voluntaria.</li>
          <li>Los servicios de alojamiento y procesamiento de pagos deben documentarse antes de la publicación definitiva de esta política.</li>
        </ul>
        <h3>Consorcio y comercio: finalidades separadas</h3>
        <p>La política prevista para el lanzamiento no permite utilizar información de expensas o morosidad para publicidad comercial. Comprar es voluntario y las compras particulares no forman parte de la administración del consorcio. Los permisos, destinatarios y controles deberán validarse antes de atender clientes reales.</p>
        <h3>Tus derechos</h3>
        <p>Podés solicitar acceso a tus datos, rectificación, actualización y, cuando proceda, supresión. La Ley 25.326 reconoce estos derechos. La Agencia de Acceso a la Información Pública es la autoridad de control.</p>
        <a className="legal-center__external" href="https://www.argentina.gob.ar/aaip/datospersonales" target="_blank" rel="noreferrer">Información oficial sobre tus datos personales</a>
      </section>
      <section id="seguridad" className="legal-center__card">
        <h2><LockKeyhole aria-hidden="true"/> Seguridad de tu cuenta</h2>
        <ul>
          <li>Usá una contraseña exclusiva y cerrá sesión en equipos compartidos.</li>
          <li>No compartas claves, códigos de acceso ni datos bancarios por correo.</li>
          <li>Si detectás un acceso sospechoso, contactanos indicando el problema, sin enviar credenciales.</li>
        </ul>
        <p>El alcance de las medidas de seguridad, copias de respaldo y recuperación se confirmará antes de la contratación comercial.</p>
        <a className="legal-center__action" href="mailto:somosminiloop@gmail.com?subject=Consulta%20de%20seguridad"><Mail size={18} aria-hidden="true"/> Consultar por seguridad</a>
      </section>
      <section id="compras" className="legal-center__card">
        <h2><ShoppingBag aria-hidden="true"/> Compras, cancelaciones y devoluciones</h2>
        <p>El catálogo muestra productos, precios y disponibilidad. Antes de confirmar se informa el total y, cuando corresponda, la cotización de envío. El estado de un pedido no acredita por sí solo que se haya recibido un pago ni reemplaza una factura fiscal.</p>
        <p>La cancelación operativa de un pedido y el derecho legal de arrepentimiento son mecanismos diferentes. Los derechos de devolución, revocación y reclamo se aplican según la normativa vigente y las características de la compra.</p>
        <Link className="legal-center__action" to="/mis-pedidos">Consultar mis pedidos</Link>
      </section>
      <section id="ayuda" className="legal-center__card">
        <h2><MessageCircle aria-hidden="true"/> Ayuda y solicitudes</h2>
        <h3>Contacto general</h3>
        <p>Para consultas sobre MiniLoop, compras o privacidad, podés escribir al correo comercial informado por el titular.</p>
        <a className="legal-center__action legal-center__email" href="mailto:somosminiloop@gmail.com"><Mail size={18} aria-hidden="true"/> somosminiloop@gmail.com</a>
        <p className="legal-center__contact-note">El enlace abre tu aplicación de correo. No genera un número de solicitud ni confirma su recepción. No adjuntes contraseñas ni datos bancarios.</p>
        <p>Si ya tenés un pedido de prueba, podés abrirlo y utilizar la sección de ayuda para registrar una incidencia asociada a esa compra.</p>
        <Link className="legal-center__action" to="/mis-pedidos">Ayuda con un pedido</Link>
        <div className="legal-center__pending">
          <RotateCcw size={22} aria-hidden="true"/>
          <div><h3>Arrepentimiento, baja y solicitudes de privacidad</h3>
          <p>El circuito formal de solicitudes sin inicio de sesión todavía no está habilitado. El correo general no sustituye ese circuito ni genera un acuse con código.</p>
          <p>Antes del lanzamiento deben habilitarse los canales correspondientes, con seguimiento y respuesta efectiva.</p></div>
        </div>
      </section>
      <footer className="legal-center__footer"><Link to="/">Volver al inicio</Link><span>MiniLoop · Documentación en revisión</span></footer>
    </main>
  );
}
