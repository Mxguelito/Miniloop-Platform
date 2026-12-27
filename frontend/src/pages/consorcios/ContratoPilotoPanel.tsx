import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Download, FileCheck2, FlaskConical, LockKeyhole, RefreshCw } from "lucide-react";
import { confirmarContratoPiloto, obtenerContratoPiloto } from "../../services/api/contrato-piloto";
import type { EstadoContratoPiloto } from "../../services/api/contrato-piloto";
import "../../styles/components/contrato-piloto.css";
import { textoReciboPiloto } from "../../utils/contratoPiloto";

export default function ContratoPilotoPanel({consorcioId}: {consorcioId: number}) {
  const [datos,setDatos] = useState<EstadoContratoPiloto | null>(null);
  const [acepto,setAcepto] = useState(false);
  const [guardando,setGuardando] = useState(false);
  const [error,setError] = useState("");
  const [revision,setRevision] = useState(0);
  const [consultando,setConsultando] = useState(false);
  const solicitud = useRef<AbortController | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    setAcepto(false); setError(""); setGuardando(false); setConsultando(true); setDatos(null);
    if (Number.isInteger(consorcioId) && consorcioId > 0) {
      obtenerContratoPiloto(consorcioId,ctrl.signal).then(r=>{if(!ctrl.signal.aborted)setDatos(r);})
        .catch(()=>{if(!ctrl.signal.aborted)setDatos(null);})
        .finally(()=>{if(!ctrl.signal.aborted)setConsultando(false);});
    } else setConsultando(false);
    return ()=>{ctrl.abort();solicitud.current?.abort();solicitud.current=null;};
  },[consorcioId,revision]);

  async function confirmar() {
    if (!datos || datos.aceptacion || !acepto || solicitud.current) return;
    const ctrl = new AbortController();
    solicitud.current=ctrl;
    setGuardando(true);setError("");
    try {
      const recibo=await confirmarContratoPiloto(consorcioId,datos.documento,ctrl.signal);
      if(!ctrl.signal.aborted){setDatos({...datos,aceptacion:recibo});setAcepto(false);}
    } catch {
      if(!ctrl.signal.aborted){setError("No pudimos verificar la confirmación. Consultá otra vez el documento antes de intentar nuevamente.");setAcepto(false);}
    } finally {
      if(!ctrl.signal.aborted)setGuardando(false);
      if(solicitud.current===ctrl)solicitud.current=null;
    }
  }

  if (!datos || consultando) return null;
  const doc=datos.documento;
  const recibo=datos.aceptacion;
  return <section className="contract-pilot" aria-label="Contrato de demostración">
    <header className="contract-pilot-heading">
      <span className="contract-pilot-icon"><FileCheck2 size={25}/></span>
      <div><h2>Contrato de demostración</h2><p>Verificación de aceptación · Versión {doc.version}</p></div>
      <span className="contract-pilot-tag"><FlaskConical size={15}/> Piloto</span>
    </header>
    <p className="contract-pilot-notice">Usá una cuenta y un consorcio ficticios. Este documento no es un contrato comercial, no acredita representación legal y no activa servicios ni cobros.</p>
    <article className="contract-pilot-document">
      <h3>{doc.titulo}</h3>
      <div className="contract-pilot-text">{doc.texto}</div>
      <details className="contract-pilot-fingerprint"><summary><LockKeyhole size={16}/> Huella de la versión</summary><code>{doc.sha256}</code></details>
    </article>
    {recibo?<div className="contract-pilot-success" role="status"><CheckCircle2 size={26}/><div>
      <h3>Aceptación de prueba registrada</h3>
      <p>Referencia: <strong>{recibo.referencia}</strong></p>
      <p>Fecha: {new Date(recibo.creado_en).toLocaleString("es-AR",{timeZone:"America/Argentina/Buenos_Aires",dateStyle:"short",timeStyle:"short"})}</p>
      <p>Versión registrada: {recibo.version}. No representa un contrato firmado.</p>
      <button type="button" className="contract-pilot-secondary" onClick={()=>{
        const url = URL.createObjectURL(new Blob([textoReciboPiloto(recibo)], {type:"text/plain;charset=utf-8"}));
        const enlace = document.createElement("a");
        enlace.href=url; enlace.download=`miniloop-prueba-${recibo.referencia}.txt`;
        document.body.appendChild(enlace); enlace.click(); enlace.remove();
        window.setTimeout(()=>URL.revokeObjectURL(url),1000);
      }}><Download size={18}/> Descargar comprobante de prueba</button>
    </div></div>:<>
      <label className="contract-pilot-confirm"><input type="checkbox" checked={acepto} disabled={guardando||!!error} onChange={e=>setAcepto(e.target.checked)}/>
      <span>Confirmo que quiero registrar la aceptación de este documento ficticio, sin contratar ni realizar pagos.</span></label>
      {error&&<p className="contract-pilot-error" role="alert">{error}</p>}
      {error?<button type="button" className="contract-pilot-secondary" onClick={()=>setRevision(n=>n+1)}><RefreshCw size={18}/> Consultar nuevamente</button>:
        <button type="button" className="contract-pilot-primary" disabled={!acepto||guardando} onClick={confirmar}>{guardando?"Registrando…":"Registrar aceptación de prueba"}</button>}
    </>}
  </section>;
}
