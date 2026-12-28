import { Link, useSearchParams } from "react-router-dom";
import { useEffect, useState, useRef } from "react";
import { AlertTriangle, CheckCircle2, RefreshCw, Search, Layers, ClipboardList, ChevronLeft, ChevronRight } from "lucide-react";
import { listarCasosDelivery, resolverIncidenciaDelivery, type AccionIncidencia, type CasoDelivery, type CasosDelivery } from "../../services/api";
import PageContainer from "../../components/ui/PageContainer";
import "../../styles/components/delivery-admin.css";
import { OwnerHeader, fecha } from "./PlatformShared";

const ACCIONES: Record<AccionIncidencia, {label:string;detalle:string}> = {
  REGENERAR_CODIGO:{label:"Regenerar código bloqueado",detalle:"Invalida el código anterior, reinicia los intentos y vuelve a la etapa previa. No confirma la entrega."},
  DEVOLUCION_OK:{label:"Mercadería recuperada",detalle:"Confirmá solo si todos los productos regresaron en condiciones vendibles. Restaura stock, cancela el pedido y libera al repartidor."},
  DEVOLUCION_CON_PERDIDA:{label:"Devolución con pérdida",detalle:"Cancela el pedido sin restaurar stock y libera al repartidor. No realiza reintegros ni compensaciones."},
  CERRAR_SIN_ACCION:{label:"Cerrar sin cambiar la entrega",detalle:"Conserva el estado del pedido y de la entrega. Registrá cómo se resolvió el reclamo."},
  REABRIR_BLOQUEO:{label:"Recuperar caso bloqueado",detalle:"Abre un nuevo caso vinculado si la entrega sigue bloqueada y no existe otro caso abierto. Conserva el registro anterior."},
};
const texto=(s:string)=>s.replaceAll("_"," ").toLowerCase().replace(/^./,c=>c.toUpperCase());

export default function DeliveryAdminPage(){
  const [params,setParams]=useSearchParams();
  const entrega=Number(params.get("entrega"))||undefined;
  const [busqueda,setBusqueda]=useState(entrega?String(entrega):"");
  const [estado,setEstado]=useState<"ABIERTA"|"CERRADA"|"TODAS">(entrega?"TODAS":"ABIERTA");
  const [pagina,setPagina]=useState(1),[recarga,setRecarga]=useState(0);
  const [data,setData]=useState<CasosDelivery|null>(null),[cargando,setCargando]=useState(true),[error,setError]=useState("");
  const [seleccion,setSeleccion]=useState<{caso:CasoDelivery;accion:AccionIncidencia}|null>(null);
  const [nota,setNota]=useState(""),[confirmado,setConfirmado]=useState(false),[guardando,setGuardando]=useState(false),[mensaje,setMensaje]=useState("");
  const [errorAccion,setErrorAccion]=useState("");
  const lock=useRef(false);
  const dialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const modal=dialog.current;
    if(seleccion&&modal&&!modal.open)modal.showModal();
    return()=>{if(modal?.open)modal.close()};
  },[seleccion]);
  useEffect(()=>{setBusqueda(entrega?String(entrega):"");setEstado(entrega?"TODAS":"ABIERTA");setPagina(1);},[entrega]);
  useEffect(()=>{
    const ctrl=new AbortController();setCargando(true);setError("");setData(null);
    listarCasosDelivery(estado,pagina,entrega,ctrl.signal).then(d=>{if(!ctrl.signal.aborted)setData(d)})
      .catch(e=>{if(!ctrl.signal.aborted)setError(e instanceof Error?e.message:"No pudimos cargar los casos")})
      .finally(()=>{if(!ctrl.signal.aborted)setCargando(false)});
    return()=>ctrl.abort();
  },[estado,pagina,entrega,recarga]);
  const elegir=(caso:CasoDelivery,accion:AccionIncidencia)=>{setSeleccion({caso,accion});setNota("");setConfirmado(false);setErrorAccion("");setMensaje("");};
  const ejecutar=async()=>{
    if(!seleccion||!nota.trim()||!confirmado||lock.current)return;
    lock.current=true;setGuardando(true);setErrorAccion("");
    try{
      const caso=await resolverIncidenciaDelivery(seleccion.caso.id,seleccion.accion,nota.trim());
      setMensaje(`Caso #${caso.id}: acción registrada correctamente.`);setSeleccion(null);setPagina(1);setRecarga(v=>v+1);
    }catch(e){setErrorAccion(e instanceof Error?e.message:"No pudimos guardar la resolución");setRecarga(v=>v+1);}
    finally{lock.current=false;setGuardando(false);}
  };
  return <div className="platform-control"><PageContainer className="platform-container delivery-control">
    <OwnerHeader titulo="Incidencias de delivery" descripcion="Revisá los casos, resolvé bloqueos y conservá el historial." actual="incidencias"/>
    <div className="admin-toolbar"><button className="platform-refresh" disabled={cargando||guardando} onClick={()=>setRecarga(v=>v+1)}><RefreshCw size={18}/> Actualizar casos</button></div>
    <div className="delivery-control-metrics" role="group" aria-label="Filtrar incidencias por estado"><button aria-pressed={estado==="ABIERTA"} disabled={guardando} onClick={()=>{setEstado("ABIERTA");setPagina(1)}}><AlertTriangle size={19}/><strong>{data?.abiertos??"—"}</strong><span>Requieren revisión</span></button><button aria-pressed={estado==="CERRADA"} disabled={guardando} onClick={()=>{setEstado("CERRADA");setPagina(1)}}><CheckCircle2 size={19}/><strong>{data?.cerrados??"—"}</strong><span>Casos cerrados</span></button><button aria-pressed={estado==="TODAS"} disabled={guardando} onClick={()=>{setEstado("TODAS");setPagina(1)}}><Layers size={19}/><strong>{data?data.abiertos+data.cerrados:"—"}</strong><span>Todos</span></button></div>
    <nav className="delivery-control-links"><Link to="/admin/gestion/entregas">Ver todas las entregas <ChevronRight size={16}/></Link><Link to="/admin/gestion/repartidores">Ver repartidores <ChevronRight size={16}/></Link></nav>
    <form className="delivery-control-search" onSubmit={e=>{e.preventDefault();setParams(busqueda.trim()?{entrega:busqueda.trim()}:{});setPagina(1)}}>
      <label htmlFor="delivery-case-search">Buscar por número de entrega</label><div><input id="delivery-case-search" type="number" min="1" step="1" value={busqueda} onChange={e=>setBusqueda(e.target.value)} placeholder="Ej. 1042"/><button type="submit" disabled={guardando}><Search size={17}/> Buscar</button></div>
      {entrega&&<button className="delivery-control-secondary" type="button" onClick={()=>{setParams({});setBusqueda("")}}>Quitar filtro de entrega #{entrega}</button>}
    </form>
    {mensaje&&<p role="status" className="delivery-control-success">{mensaje}</p>}
    {error&&<p role="alert" className="delivery-control-error">{error}</p>}
    {cargando&&<p role="status">Consultando incidencias…</p>}
    {!cargando&&!error&&data?.items.length===0&&<div className="delivery-control-empty"><ClipboardList size={36}/><h2>No hay casos en esta vista</h2><p>Los problemas reportados aparecerán acá.</p></div>}
    <div className="delivery-control-cases">{data?.items.map(c=><article className="delivery-control-case" key={c.id}>
      <div className="delivery-control-case-top"><span>Incidencia #{c.id}</span><span className={c.estado==="ABIERTA"?"case-open":"case-closed"}>{c.estado==="ABIERTA"?"Abierta":"Cerrada"}</span></div>
      <h2>{texto(c.tipo)}</h2><p>{c.descripcion||"Sin descripción registrada."}</p>
      <dl><div><dt>Entrega / pedido</dt><dd><Link className="admin-case-link" to={`/admin/gestion/entregas?mes=todo&registro_id=${c.entrega_id}`}>Entrega #{c.entrega_id}</Link> · <Link className="admin-case-link" to={`/admin/gestion/pedidos?mes=todo&registro_id=${c.pedido_id}`}>Pedido #{c.pedido_id}</Link></dd></div><div><dt>Estado de entrega</dt><dd>{texto(c.estado_entrega)}</dd></div><div><dt>Comercio</dt><dd>{c.comercio}</dd></div><div><dt>Zona</dt><dd>{c.zona}</dd></div><div><dt>Repartidor</dt><dd>{c.repartidor_id?<Link className="admin-case-link" to={`/admin/gestion/repartidores?registro_id=${c.repartidor_id}`}>#{c.repartidor_id}</Link>:"Sin asignar"}</dd></div><div><dt>Reportado</dt><dd>{fecha(c.fecha_creacion)} · <Link className="admin-case-link" to={`/admin/gestion/usuarios?registro_id=${c.usuario_id}`}>Usuario #{c.usuario_id}</Link></dd></div></dl>
      {c.estado==="CERRADA"&&<div className="delivery-control-audit"><strong>{texto(c.resolucion??"Cerrada")}</strong><p>{c.nota_resolucion||"Sin nota histórica registrada."}</p><small>{c.fecha_resolucion?fecha(c.fecha_resolucion):"Fecha no registrada"} · {c.resuelto_por_id?<Link className="admin-case-link" to={`/admin/gestion/usuarios?registro_id=${c.resuelto_por_id}`}>Responsable #{c.resuelto_por_id}</Link>:"Responsable no registrado"}</small></div>}
      {c.acciones.length>0&&<div className="delivery-control-actions">{c.acciones.map(a=><button key={a} disabled={guardando} onClick={()=>elegir(c,a)}>{ACCIONES[a].label}</button>)}</div>}
    </article>)}</div>
    {data&&data.total>data.limite&&<div className="delivery-control-pagination"><button disabled={pagina===1||guardando} onClick={()=>setPagina(p=>p-1)}><ChevronLeft size={18}/> Anterior</button><span>{pagina} / {Math.ceil(data.total/data.limite)}</span><button disabled={pagina*data.limite>=data.total||guardando} onClick={()=>setPagina(p=>p+1)}>Siguiente <ChevronRight size={18}/></button></div>}
    {seleccion&&<dialog ref={dialog} className="delivery-control-confirm" aria-labelledby="delivery-confirm-title" onCancel={e=>{e.preventDefault();if(!guardando)setSeleccion(null)}}><h2 id="delivery-confirm-title">{ACCIONES[seleccion.accion].label}</h2><p>Incidencia #{seleccion.caso.id} · Entrega #{seleccion.caso.entrega_id}</p><p>{ACCIONES[seleccion.accion].detalle}</p>
      <label htmlFor="delivery-case-note">Motivo de la decisión</label><textarea id="delivery-case-note" autoFocus maxLength={1000} rows={4} value={nota} disabled={guardando} onChange={e=>setNota(e.target.value)} placeholder="Registrá qué verificaste y por qué tomás esta decisión."/>
      <label className="delivery-control-check"><input type="checkbox" checked={confirmado} disabled={guardando} onChange={e=>setConfirmado(e.target.checked)}/> Verifiqué el caso y entiendo el efecto de esta acción.</label>
      {errorAccion&&<p role="alert" className="delivery-control-error">{errorAccion}</p>}
      <div className="delivery-control-actions"><button disabled={guardando||!confirmado||!nota.trim()} onClick={()=>void ejecutar()}>{guardando?"Registrando…":"Confirmar resolución"}</button><button className="delivery-control-secondary" disabled={guardando} onClick={()=>setSeleccion(null)}>Volver</button></div>
    </dialog>}
  </PageContainer></div>;
}
