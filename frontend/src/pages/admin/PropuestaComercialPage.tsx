import { useState } from "react";
import { Link } from "react-router-dom";
import { Building2, CheckCircle2, Download, FileText, ShieldCheck } from "lucide-react";
import PageContainer from "../../components/ui/PageContainer";
import { OwnerHeader } from "./PlatformShared";
import { costoPorUnidad, PRECIO_PRIMER_CONSORCIO, PRESENTACION_PRIMER_CONSORCIO, textoPropuesta } from "../../utils/propuestaComercial";
import "../../styles/components/control-plataforma.css";
import "../../styles/components/propuesta-comercial.css";

const moneda = new Intl.NumberFormat("es-AR",{style:"currency",currency:"ARS",maximumFractionDigits:2});

export default function PropuestaComercialPage(){
  const [unidades,setUnidades]=useState("");
  const costo=costoPorUnidad(unidades);
  function descargar(){
    const url=URL.createObjectURL(new Blob([textoPropuesta()],{type:"text/plain;charset=utf-8"}));
    const link=document.createElement("a");
    link.href=url;link.download="auralovi-presentacion-comercial.txt";
    document.body.appendChild(link);link.click();link.remove();
    window.setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  return <div className="platform-control"><PageContainer className="platform-container">
    <OwnerHeader titulo="Propuesta comercial" descripcion="Prepará la presentación para tu primer consorcio." actual="propuesta"/>
    <section className="commercial-offer-hero">
      <div className="commercial-offer-brand"><span className="commercial-offer-icon"><Building2 size={30}/></span><div><h2>AURALOVI Consorcios</h2><p>Acceso al software de gestión</p></div></div>
      <div className="commercial-offer-price"><strong>{moneda.format(PRECIO_PRIMER_CONSORCIO)}</strong><span>ARS por mes / consorcio</span></div>
      <p className="commercial-offer-status"><ShieldCheck size={18}/> Referencia comercial confirmada. No es un plan activado ni una contratación.</p>
    </section>
    <div className="commercial-offer-grid">
      <section className="platform-panel commercial-offer-panel">
        <h2>Alcance a validar</h2>
        <ul>{["Expensas y comprobantes","Ingresos, gastos y liquidaciones","Portal de propietarios y comunicación","Permisos y controles de acceso"].map(x=><li key={x}><CheckCircle2 size={18}/>{x}</li>)}</ul>
        <p>No incluye custodia de expensas, Market ni Delivery. Las funciones y el soporte se acuerdan antes de contratar.</p>
      </section>
      <section className="platform-panel commercial-offer-panel">
        <h2>Costo equivalente por unidad</h2>
        <label htmlFor="unidades-propuesta">Cantidad de unidades del edificio</label>
        <input id="unidades-propuesta" inputMode="numeric" placeholder="Ej. 12" maxLength={5} value={unidades} onChange={e=>setUnidades(e.target.value)} aria-invalid={unidades!==""&&costo===null}/>
        {unidades!==""&&costo===null?<p role="alert">Ingresá un número entero entre 1 y 10.000.</p>:null}
        <div className="commercial-offer-estimate" aria-live="polite"><strong>{costo===null?"—":moneda.format(costo)}</strong><span>por unidad / mes</span></div>
        <p>Simulación de distribución en partes iguales. No determina la liquidación de expensas.</p>
      </section>
    </div>
    <section className="platform-panel commercial-offer-panel">
      <div className="commercial-offer-brand"><span className="commercial-offer-icon"><FileText size={25}/></span><div><h2>Presentación para el cliente</h2><p>Texto de referencia; no envía ni registra una oferta.</p></div></div>
      <p className="commercial-offer-copy">{PRESENTACION_PRIMER_CONSORCIO}</p>
      <button className="commercial-offer-button" type="button" onClick={descargar}><Download size={20}/> Descargar presentación</button>
    </section>
    <section className="platform-panel commercial-offer-panel">
      <h2>Antes de formalizar</h2>
      <p>Confirmá la identidad fiscal del prestador, la representación del consorcio, las condiciones de servicio, la privacidad y el contrato definitivo. No se habilitan cobros desde esta pantalla.</p>
      <Link className="commercial-offer-link" to="/admin/contratos">Gestionar propuestas individuales</Link>
      <Link className="commercial-offer-link" to="/legal">Consultar centro legal y de ayuda</Link>
    </section>
  </PageContainer></div>;
}
