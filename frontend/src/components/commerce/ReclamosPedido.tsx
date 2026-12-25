import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { MessageCircle, ChevronDown, RefreshCw } from "lucide-react";
import { crearReclamo, misReclamos, motivos, estados, fechaReclamo, type RolReclamo, type Reclamo } from "../../services/api/reclamos";
import "../../styles/components/reclamos.css";

export default function ReclamosPedido({pedidoId,rol}:{pedidoId:number;rol:RolReclamo}){
  const [params]=useSearchParams();const desdeAviso=params.get("ayuda")==="1";const panel=useRef<HTMLElement>(null);
  const [abierto,setAbierto]=useState(desdeAviso),[crear,setCrear]=useState(false);
  const [data,setData]=useState<{items:Reclamo[];total:number;activo:boolean}|null>(null);
  const [pagina,setPagina]=useState(1),[recarga,setRecarga]=useState(0);
  const [motivo,setMotivo]=useState(""),[descripcion,setDescripcion]=useState("");
  const [error,setError]=useState(""),[mensaje,setMensaje]=useState(""),[cargando,setCargando]=useState(false),[guardando,setGuardando]=useState(false);
  const lock=useRef(false);
  useEffect(()=>{if(desdeAviso){setAbierto(true);panel.current?.scrollIntoView({block:"start"})}},[desdeAviso]);
  useEffect(()=>{
    // Load the badge even while collapsed; refresh on open and explicit request.
    const ctrl=new AbortController();setCargando(true);setError("");
    misReclamos(pedidoId,rol,pagina,ctrl.signal).then(d=>{if(!ctrl.signal.aborted)setData(d)})
      .catch(e=>{if(!ctrl.signal.aborted){setData(null);setError(e.message)}})
      .finally(()=>{if(!ctrl.signal.aborted)setCargando(false)});
    return()=>ctrl.abort();
  },[pedidoId,rol,pagina,recarga,abierto]);
  async function enviar(e:React.FormEvent){
    e.preventDefault();if(lock.current||!motivo||!descripcion.trim())return;
    lock.current=true;setGuardando(true);setError("");setMensaje("");
    try{const r=await crearReclamo(pedidoId,rol,motivo,descripcion.trim());setMensaje(`Reclamo #${r.id} recibido.`);setCrear(false);setDescripcion("");setMotivo("");setPagina(1);setRecarga(n=>n+1)}
    catch(e){setError(e instanceof Error?e.message:"No pudimos enviar el reclamo");}
    finally{lock.current=false;setGuardando(false)}
  }
  return <section className={`support-panel support-${rol==="CLIENTE"?"buyer":"merchant"}`} id="ayuda-pedido" ref={panel}>
    <button type="button" className="support-heading" onClick={()=>setAbierto(v=>!v)} aria-expanded={abierto}>
      <span className="support-icon"><MessageCircle size={22}/></span><span><strong>Ayuda con este pedido</strong><small>{data?.activo?"Tenés un reclamo en curso":"Reportá un problema o consultá tu historial"}</small></span>{data?.activo&&<span className="support-count">1</span>}<ChevronDown size={18}/>
    </button>
    {abierto&&<div className="support-body">
      <div className="support-line"><h3>Mis reclamos</h3><button className="support-secondary" onClick={()=>setRecarga(n=>n+1)} disabled={cargando||guardando}><RefreshCw size={16}/> Actualizar</button></div>
      {cargando&&<p role="status">Consultando…</p>}
      {error&&<p role="alert" className="support-error">{error}</p>}{mensaje&&<p role="status" className="support-success">{mensaje}</p>}
      {data?.items.map(r=><article key={r.id} className="support-case">
        <div className="support-line"><strong>#{r.id} · {motivos[rol][r.motivo]??r.motivo}</strong><span className="support-status" data-state={r.estado}>{estados[r.estado]}</span></div>
        <small>{fechaReclamo(r.creado_en)}</small><p>{r.descripcion}</p>
        {r.respuesta&&<div className="support-answer"><strong>Respuesta de MiniLoop</strong><p>{r.respuesta}</p><small>{r.resuelto_en&&fechaReclamo(r.resuelto_en)}</small></div>}
      </article>)}
      {data&&data.total===0&&<p>Si algo salió mal, podés informar el problema desde acá.</p>}
      {data&&data.total>20&&<div className="support-line"><button disabled={pagina===1||cargando} onClick={()=>setPagina(n=>n-1)}>Anterior</button><span>{pagina} / {Math.ceil(data.total/20)}</span><button disabled={pagina*20>=data.total||cargando} onClick={()=>setPagina(n=>n+1)}>Siguiente</button></div>}
      {!crear&&data&&!data.activo&&!cargando&&<button className="support-primary" onClick={()=>{setCrear(true);setMensaje("");setError("")}}>Reportar un problema</button>}
      {crear&&<form className="support-form" onSubmit={enviar}>
        <label>¿Qué pasó?<select required value={motivo} onChange={e=>setMotivo(e.target.value)} disabled={guardando}><option value="">Seleccioná un motivo</option>{Object.entries(motivos[rol]).map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label>
        <label>Contanos qué pasó<textarea required maxLength={1500} rows={4} value={descripcion} onChange={e=>setDescripcion(e.target.value)} disabled={guardando} placeholder="Describí el problema. No incluyas contraseñas, códigos ni datos bancarios."/></label>
        <p>El reclamo se envía a MiniLoop. No cancela el pedido ni genera un reintegro automático.</p>
        <button className="support-primary" disabled={guardando||!motivo||!descripcion.trim()}>{guardando?"Enviando…":"Enviar reclamo"}</button><button type="button" className="support-secondary" disabled={guardando} onClick={()=>setCrear(false)}>Cancelar</button>
      </form>}
    </div>}
  </section>
}
