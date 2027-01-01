import { useEffect, useRef, useState } from "react";
import { Download, FileCheck2, RefreshCw, Send, ShieldCheck } from "lucide-react";
import { enviarOferta, listarDestinatarios, listarOfertas, OfertasNoDisponibles, responderOferta, retirarOferta } from "../../services/api/ofertas-consorcio";
import type { Destinatario, Oferta } from "../../services/api/ofertas-consorcio";
import { PRECIO_PRIMER_CONSORCIO } from "../../utils/propuestaComercial";
import "../../styles/components/ofertas-consorcio.css";

const moneda=new Intl.NumberFormat("es-AR",{style:"currency",currency:"ARS",maximumFractionDigits:0});
const fecha=(v:string)=>new Date(v).toLocaleString("es-AR",{dateStyle:"short",timeStyle:"short",timeZone:"America/Argentina/Buenos_Aires"});
function descargar(o:Oferta){
  const texto=[o.texto,"","EVIDENCIA DE DEMOSTRACIÓN",`Estado: ${o.estado}`,`SHA-256: ${o.sha256}`,`Creación: ${o.creado_en}`,
    `Resolución: ${o.resuelto_en??"Pendiente"}`,`Actor: ${o.resuelto_por??"—"}`].join("\n");
  const url=URL.createObjectURL(new Blob([texto],{type:"text/plain;charset=utf-8"}));
  const a=document.createElement("a");a.href=url;a.download=`auralovi-oferta-${o.referencia}.txt`;document.body.appendChild(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export default function OfertasConsorcio({consorcioId}:{consorcioId:number|null}){
  const owner=consorcioId===null;
  const [items,setItems]=useState<Oferta[]>([]);
  const [destinos,setDestinos]=useState<Destinatario[]>([]);
  const [destino,setDestino]=useState("");
  const [busqueda,setBusqueda]=useState("");
  const [limitado,setLimitado]=useState(false);
  const [monto,setMonto]=useState(String(PRECIO_PRIMER_CONSORCIO));
  const [confirmar,setConfirmar]=useState(false);
  const [estado,setEstado]=useState<"cargando"|"listo"|"cerrado"|"error">("cargando");
  const [error,setError]=useState("");
  const [mensaje,setMensaje]=useState("");
  const [cursor,setCursor]=useState<number|null>(null);
  const [revision,setRevision]=useState(0);
  const [ocupado,setOcupado]=useState(false);
  const [seleccion,setSeleccion]=useState<number|null>(null);
  const [decision,setDecision]=useState<"ACEPTADA"|"RECHAZADA"|"RETIRADA"|null>(null);
  const operacion=useRef<AbortController|null>(null);
  useEffect(()=>{
    const ctrl=new AbortController();setEstado("cargando");setError("");
    const carga=owner?Promise.all([listarOfertas(null,cursor,ctrl.signal),listarDestinatarios(ctrl.signal,Number(busqueda)||undefined)]):Promise.all([listarOfertas(consorcioId,cursor,ctrl.signal),Promise.resolve(null)]);
    carga.then(([pagina,d])=>{
      if(ctrl.signal.aborted)return;
      setItems(p=>cursor===null?pagina.items:[...p,...pagina.items.filter(x=>!p.some(y=>y.id===x.id))]);
      setCursorSiguiente(pagina.siguiente);
      if(d){setDestinos(d.items);setLimitado(d.limitado);}
      setEstado("listo");
    }).catch(e=>{if(!ctrl.signal.aborted){setEstado(e instanceof OfertasNoDisponibles?"cerrado":"error");setError(e.message);}});
    return ()=>ctrl.abort();
  },[consorcioId,owner,cursor,revision]); // búsqueda aplicada mediante Actualizar
  useEffect(()=>()=>operacion.current?.abort(),[]);
  const [siguiente,setCursorSiguiente]=useState<number|null>(null);
  const seleccionado=destinos.find(d=>`${d.consorcio_id}:${d.usuario_id}`===destino);
  const precio=Number(monto);
  const valido=/^[0-9]{1,9}$/.test(monto)&&precio>0&&precio<=100000000;
  function actualizar(){setCursor(null);setRevision(n=>n+1);setDestino("");setConfirmar(false);setSeleccion(null);setDecision(null);}
  async function operar(fn:(signal:AbortSignal)=>Promise<Oferta>,exito:string){
    if(operacion.current)return;
    const ctrl=new AbortController();operacion.current=ctrl;setOcupado(true);setError("");setMensaje("");
    try{
      const o=await fn(ctrl.signal);
      if(!ctrl.signal.aborted){setItems(prev=>[o,...prev.filter(x=>x.id!==o.id)].sort((a,b)=>b.id-a.id));setMensaje(exito);setConfirmar(false);setSeleccion(null);setDecision(null);}
    }catch(e){if(!ctrl.signal.aborted)setError(e instanceof Error?e.message:"No pudimos verificar el resultado. Actualizá antes de repetir.");}
    finally{if(operacion.current===ctrl){operacion.current=null;setOcupado(false);}}
  }
  return <section className="offers-workspace" aria-label={owner?"Gestor de contratos":"Mis propuestas"}>
    <header className="offers-heading"><span className="offers-icon"><FileCheck2 size={25}/></span><div><h2>{owner?"Propuestas individuales":"Mi contrato"}</h2><p>{owner?"Enviá y seguí propuestas por consorcio.":"Revisá las propuestas dirigidas a tu cuenta."}</p></div>
      <button type="button" className="offers-secondary" onClick={actualizar} disabled={estado==="cargando"||ocupado}><RefreshCw size={17}/> Actualizar</button></header>
    {estado==="cerrado"?<p className="offers-notice"><ShieldCheck size={19}/> La contratación comercial no está habilitada. El circuito completo de demostración requiere un entorno de prueba autorizado.</p>:<>
      <p className="offers-notice">Demostración con datos ficticios. Ninguna propuesta ni respuesta activa servicios, genera un contrato comercial o realiza cobros.</p>
      {error&&<p className="offers-error" role="alert">{error}</p>}{mensaje&&<p className="offers-success" role="status">{mensaje}</p>}
      {estado==="cargando"&&<p role="status">Consultando propuestas…</p>}
      {estado==="listo"&&<>
      {owner&&<form className="offers-form" onSubmit={e=>{e.preventDefault();if(seleccionado&&valido&&confirmar)void operar(s=>enviarOferta(seleccionado,precio,s),"Propuesta de prueba enviada dentro de AURALOVI.");}}>
        <h3>Nueva propuesta</h3>
        <label>Buscar por ID del consorcio (opcional)<input inputMode="numeric" value={busqueda} onChange={e=>setBusqueda(e.target.value.replace(/[^0-9]/g,""))} maxLength={10}/></label>
        <button type="button" className="offers-secondary" onClick={actualizar} disabled={ocupado}>Buscar destinatarios</button>
        <label>Consorcio y administrador ficticio<select required value={destino} onChange={e=>{setDestino(e.target.value);setConfirmar(false);}} disabled={ocupado}><option value="">Seleccioná un destinatario</option>{destinos.map(d=><option key={`${d.consorcio_id}:${d.usuario_id}`} value={`${d.consorcio_id}:${d.usuario_id}`}>{d.consorcio} (#{d.consorcio_id}) · {d.usuario} (#{d.usuario_id})</option>)}</select></label>
        {limitado&&<small>Hay más destinatarios; buscá por ID del consorcio.</small>}
        {destinos.length===0&&<small>No hay administradores ficticios elegibles. Usá una cuenta de prueba con dominio example.com, example.net o example.org.</small>}
        <label>Precio mensual simulado en pesos<input value={monto} onChange={e=>{setMonto(e.target.value);setConfirmar(false);}} inputMode="numeric" maxLength={9} required disabled={ocupado}/></label>
        <strong className="offers-price">{valido?moneda.format(precio):"Importe inválido"} <small>/ mes</small></strong>
        <label className="offers-check"><input type="checkbox" checked={confirmar} onChange={e=>setConfirmar(e.target.checked)} disabled={ocupado}/>Confirmo el envío ficticio de esta propuesta al destinatario indicado, con vigencia de 30 días.</label>
        <button className="offers-primary" disabled={!seleccionado||!valido||!confirmar||ocupado}><Send size={18}/> Enviar propuesta de prueba</button>
      </form>}
      <h3>Historial de propuestas</h3>
      {items.length===0&&<p>No hay propuestas registradas.</p>}
      {items.map(o=><article className="offers-card" key={o.id}>
        <div className="offers-card-top"><strong>Propuesta #{o.id}</strong><span className="offers-status" data-estado={o.vencida?"VENCIDA":o.estado}>{o.vencida?"Vencida":({ENVIADA:"Pendiente",ACEPTADA:"Aceptada",RECHAZADA:"Rechazada",RETIRADA:"Retirada"}[o.estado])}</span></div>
        <strong className="offers-price">{moneda.format(o.monto_ars)} <small>/ mes</small></strong>
        <p>Consorcio #{o.consorcio_id} · Destinatario #{o.destinatario_id}</p><small>Enviada: {fecha(o.creado_en)} · Vence: {fecha(o.vence_en)}</small>
        {o.resuelto_en&&<small>Respuesta: {fecha(o.resuelto_en)} · Usuario #{o.resuelto_por}</small>}
        <details open={!owner&&o.estado==="ENVIADA"&&!o.vencida}><summary>Leer documento y referencia</summary><pre>{o.texto}</pre><small className="offers-hash">SHA-256: {o.sha256}</small></details>
        <button type="button" className="offers-secondary" onClick={()=>descargar(o)}><Download size={17}/> Descargar documento y evidencia</button>
        {o.estado==="ENVIADA"&&(owner||!o.vencida)&&<><div className="offers-actions">
          {owner?<button type="button" className="offers-secondary" disabled={ocupado} onClick={()=>{setSeleccion(o.id);setDecision("RETIRADA");}}>Retirar</button>:<>
          <button type="button" className="offers-primary" disabled={ocupado} onClick={()=>{setSeleccion(o.id);setDecision("ACEPTADA");}}>Aceptar propuesta de prueba</button>
          <button type="button" className="offers-secondary" disabled={ocupado} onClick={()=>{setSeleccion(o.id);setDecision("RECHAZADA");}}>Rechazar</button></>}
        </div>{seleccion===o.id&&decision&&<div className="offers-confirm"><p>¿Confirmás {decision==="RETIRADA"?"retirar":decision==="ACEPTADA"?"aceptar":"rechazar"} esta propuesta ficticia?</p>
        <div className="offers-actions"><button type="button" className="offers-primary" disabled={ocupado} onClick={()=>void operar(s=>decision==="RETIRADA"?retirarOferta(o.id,s):responderOferta(o,decision,s),"Respuesta registrada.")}>Confirmar</button><button type="button" className="offers-secondary" disabled={ocupado} onClick={()=>{setSeleccion(null);setDecision(null);}}>Volver</button></div></div>}</>}
      </article>)}
      {siguiente!==null&&<button type="button" className="offers-secondary" disabled={ocupado} onClick={()=>setCursor(siguiente)}>Ver propuestas anteriores</button>}
      </>}
    </>}
  </section>;
}
