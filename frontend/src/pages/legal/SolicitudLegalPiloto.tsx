import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { CheckCircle2, ClipboardList, FlaskConical, RotateCcw, Send } from "lucide-react";
import { enviarSolicitudLegal, pilotoLegalDisponible } from "../../services/api/solicitudes-legales";
import type { SolicitudRecepcion, TipoSolicitud } from "../../services/api/solicitudes-legales";
import { TIPOS_SOLICITUD, validarSolicitudFicticia } from "../../utils/solicitudesLegales";

export default function SolicitudLegalPiloto() {
  const [disponible, setDisponible] = useState(false);
  const [tipo, setTipo] = useState<TipoSolicitud>("ACCESO");
  const [contacto, setContacto] = useState("demo@example.com");
  const [detalle, setDetalle] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [recibo, setRecibo] = useState<SolicitudRecepcion | null>(null);
  const solicitud = useRef<AbortController | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    pilotoLegalDisponible(ctrl.signal).then(ok => {
      if (!ctrl.signal.aborted) setDisponible(ok);
    }).catch(() => { /* Fallar de forma cerrada: no mostrar el formulario. */ });
    return () => { ctrl.abort(); solicitud.current?.abort(); };
  }, []);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (!disponible || solicitud.current || recibo) return;
    if (!validarSolicitudFicticia(contacto, detalle)) {
      setError("Usá un correo ficticio permitido y entre 10 y 500 caracteres.");
      return;
    }
    const ctrl = new AbortController();
    solicitud.current = ctrl;
    setEnviando(true); setError("");
    try {
      const resultado = await enviarSolicitudLegal({tipo, contacto: contacto.trim(), detalle: detalle.trim()}, ctrl.signal);
      if (!ctrl.signal.aborted) { setRecibo(resultado); setDetalle(""); }
    } catch {
      if (!ctrl.signal.aborted) setError("No pudimos confirmar el registro. Consultá la bandeja de prueba antes de reenviar.");
    } finally {
      if (!ctrl.signal.aborted) setEnviando(false);
      if (solicitud.current === ctrl) solicitud.current = null;
    }
  }

  if (!disponible) return <div className="legal-center__pending">
    <RotateCcw size={22} aria-hidden="true"/>
    <div><h3>Arrepentimiento, baja y solicitudes de privacidad</h3>
      <p>El circuito formal de solicitudes sin inicio de sesión todavía no está habilitado. El correo general no sustituye ese circuito ni genera un acuse con código.</p>
      <p>Antes del lanzamiento deben habilitarse los canales correspondientes, con seguimiento y respuesta efectiva.</p>
    </div>
  </div>;

  return <div className="legal-pilot">
    <div className="legal-pilot-heading"><span className="legal-pilot-icon"><ClipboardList size={24}/></span>
      <div><h3>Solicitudes legales</h3><span className="legal-pilot-tag"><FlaskConical size={14}/> Entorno de prueba</span></div>
    </div>
    <p>Simulá una solicitud sin iniciar sesión. Usá únicamente información inventada; no ingreses datos personales ni envíes documentos.</p>
    {recibo ? <div className="legal-pilot-receipt" role="status">
      <CheckCircle2 size={30}/><div><h4>Solicitud ficticia registrada</h4><p>Referencia de prueba</p>
      <code>{recibo.referencia}</code><p>No es una solicitud legal real ni confirma una baja o eliminación.</p></div>
      <button type="button" className="legal-pilot-secondary" onClick={()=>{setRecibo(null);setError("");}}>Nueva simulación</button>
    </div> : <form className="legal-pilot-form" onSubmit={enviar}>
      <label>Tipo de solicitud<select value={tipo} onChange={e=>setTipo(e.target.value as TipoSolicitud)} disabled={enviando}>
        {Object.entries(TIPOS_SOLICITUD).map(([value,label])=><option key={value} value={value}>{label}</option>)}
      </select></label>
      <label>Correo ficticio<input type="email" value={contacto} onChange={e=>setContacto(e.target.value)} required maxLength={100} disabled={enviando} autoComplete="off" aria-describedby="legal-demo-mail"/>
        <small id="legal-demo-mail">Solo example.com, example.net o example.org.</small></label>
      <label>Descripción<textarea value={detalle} onChange={e=>setDetalle(e.target.value)} placeholder="Ej.: Solicito acceso a los datos de mi cuenta ficticia." required minLength={10} maxLength={500} rows={4} disabled={enviando}/>
        <small className="legal-pilot-count">{detalle.length}/500</small></label>
      {error&&<p className="legal-pilot-error" role="alert">{error}</p>}
      <button className="legal-pilot-primary" type="submit" disabled={enviando||!validarSolicitudFicticia(contacto,detalle)}><Send size={18}/>{enviando?"Registrando…":"Enviar solicitud de prueba"}</button>
    </form>}
    <p className="legal-pilot-footnote">El canal formal y la respuesta a solicitudes reales siguen pendientes de habilitación.</p>
  </div>;
}
