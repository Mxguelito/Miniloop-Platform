import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, ArrowRight, Bike, CheckCircle2, Clock, Headphones, MapPin, Package, RefreshCw, Store } from "lucide-react";
import PageContainer from "../../components/ui/PageContainer";
import { obtenerCalidad, obtenerOperaciones, type Calidad, type Operacion, type Operaciones, type TipoOperacion } from "../../services/api/control-plataforma";
import { etiqueta, fecha, numero, PlatformNavigation } from "./PlatformShared";
import { adminStatusTone } from "../../utils/adminNavigation";
import { porcentajeSobreTotal } from "../../utils/periodoAdmin";
import "../../styles/components/control-plataforma.css";
import "../../styles/components/operaciones.css";

const iconos={CONFIRMACION:Clock,PEDIDO_ANTIGUO:Package,SIN_REPARTIDOR:Bike,LLEGADA_COMERCIO:Clock,ESPERA_CLIENTE:Clock,RECLAMO_ANTIGUO:Headphones,INCIDENCIAS:AlertCircle,COMERCIO_SIN_ZONA:MapPin,COMERCIO_SIN_CATALOGO:Store};
function destino(tipo:TipoOperacion,r:Operacion){
 if(tipo==="RECLAMO_ANTIGUO")return `/admin/soporte?pedido=${r.pedido_id}`;
 if(tipo==="INCIDENCIAS")return `/admin/delivery?entrega=${r.entrega_id}`;
 if(tipo.startsWith("COMERCIO_"))return `/admin/gestion/comercios?registro_id=${r.comercio_id}`;
 if(tipo==="CONFIRMACION"||tipo==="PEDIDO_ANTIGUO")return `/admin/gestion/pedidos?mes=todo&registro_id=${r.id}`;
 return `/admin/gestion/entregas?mes=todo&registro_id=${r.id}`;
}
const tiempo=(n:number|null)=>n===null?"Sin fecha registrada":n<60?`${n} min`:n<1440?`${Math.floor(n/60)} h ${n%60} min`:`${Math.floor(n/1440)} d ${Math.floor(n%1440/60)} h`;
export default function OperacionesAdminPage(){
 const [tipo,setTipo]=useState<TipoOperacion>("CONFIRMACION"),[zona,setZona]=useState<number|undefined>(),[pagina,setPagina]=useState(1),[revision,setRevision]=useState(0);
 const [ops,setOps]=useState<Operaciones|null>(null),[calidad,setCalidad]=useState<Calidad|null>(null);
 const [cargando,setCargando]=useState(true),[error,setError]=useState(""),[errorCalidad,setErrorCalidad]=useState("");
 useEffect(()=>{const id=window.setInterval(()=>{if(document.visibilityState==="visible")setRevision(n=>n+1)},30000);return()=>window.clearInterval(id)},[]);
 useEffect(()=>{
  const c=new AbortController();setCargando(true);setError("");
  obtenerOperaciones(tipo,pagina,zona,c.signal).then(d=>{if(!c.signal.aborted)setOps(d)}).catch(e=>{if(!c.signal.aborted){setOps(null);setError(e.message)}}).finally(()=>{if(!c.signal.aborted)setCargando(false)});
  return()=>c.abort();
 },[tipo,pagina,zona,revision]);
 useEffect(()=>{const c=new AbortController();setErrorCalidad("");obtenerCalidad(c.signal).then(d=>{if(!c.signal.aborted)setCalidad(d)}).catch(e=>{if(!c.signal.aborted){setCalidad(null);setErrorCalidad(e.message)}});return()=>c.abort()},[revision]);
 const seleccionar=(v:TipoOperacion)=>{setTipo(v);setPagina(1)};
 const visible=ops?.tipo===tipo&&ops.pagina===pagina?ops:null;
 const categoria=visible?.categorias.find(c=>c.tipo===tipo);
 const hayAlertas=ops?.categorias.some(c=>c.cantidad>0);
 return <div className="platform-control operaciones-control"><PageContainer className="platform-container">
 <header className="platform-header">

  <div className="platform-title"><div><h1>Torre de control</h1><p>Detectá demoras y problemas antes de que crezcan.</p></div><button className="platform-refresh" aria-label="Actualizar operaciones" onClick={()=>setRevision(n=>n+1)} disabled={cargando}><RefreshCw size={18}/><span>Actualizar</span></button></div>
  {ops&&<small className="platform-timestamp">Datos al {fecha(ops.actualizado_en)} · Actualización cada 30 s mientras esta pantalla está abierta.</small>}
 </header>
 <PlatformNavigation actual="operaciones"/>
 <section className="platform-panel operaciones-hero">
  <div className="platform-panel-title"><h2>{ops&&!hayAlertas?<CheckCircle2 size={22}/>:<AlertCircle size={22}/>} {ops?(hayAlertas?"Hay operaciones para revisar":"Sin señales de revisión en estos criterios"):"Atención operativa"}</h2><label className="operaciones-zone-filter">Zona<select value={zona??""} onChange={e=>{setOps(null);setZona(e.target.value?Number(e.target.value):undefined);setPagina(1);setRevision(n=>n+1)}}><option value="">Todas las zonas</option>{calidad?.zonas.map(z=><option key={z.id} value={z.id}>{z.nombre}{z.estado!=="ACTIVA"?" (inactiva)":""}</option>)}</select></label></div>
  <p>Los criterios son señales de revisión, no sanciones ni promesas de tiempo de entrega. Un pedido puede aparecer en más de una categoría.</p>
  {error&&<p role="alert" className="platform-error">{error}</p>}
  {!ops&&cargando&&<p role="status">Consultando operaciones…</p>}
  {ops&&<div className="operaciones-categories">{ops.categorias.map(c=>{const Icon=iconos[c.tipo];return <button key={c.tipo} className="operacion-category" data-admin-theme={c.tipo.startsWith("COMERCIO_")?"commerce":c.tipo==="INCIDENCIAS"||c.tipo==="SIN_REPARTIDOR"||c.tipo==="LLEGADA_COMERCIO"?"delivery":c.tipo==="RECLAMO_ANTIGUO"?"support":"orders"} data-alert={c.cantidad>0} aria-pressed={tipo===c.tipo} disabled={cargando} onClick={()=>seleccionar(c.tipo)}><Icon size={19}/><strong>{numero(c.cantidad)}</strong><span>{c.titulo}</span></button>})}</div>}
 </section>
 <section className="platform-panel" aria-busy={cargando}>
  <div className="platform-panel-title"><h2>{categoria?.titulo??"Registros para revisar"}</h2>{visible&&<span>{numero(visible.total)} registros</span>}</div>
  {categoria&&<p>{categoria.criterio}</p>}
  {cargando&&!visible&&<p role="status">Consultando registros…</p>}
  {visible&&visible.items.length===0&&<div className="operaciones-empty"><CheckCircle2 size={26}/><span>No hay registros que coincidan con este criterio.</span></div>}
  {visible?.items.map(r=><article className="operaciones-row" key={`${tipo}:${r.id}`}>
    <div><strong>{tipo.startsWith("COMERCIO_")?"Comercio":tipo==="INCIDENCIAS"?"Incidencia":tipo==="RECLAMO_ANTIGUO"?"Reclamo":tipo==="CONFIRMACION"||tipo==="PEDIDO_ANTIGUO"?"Pedido":"Entrega"} #{r.id}</strong><small>{r.comercio} · {r.zona??"Sin zona"}</small>{r.detalle&&<small>{etiqueta(r.detalle)}</small>}</div>
    <div><span className="owner-state" data-tone={adminStatusTone(r.estado)}>{etiqueta(r.estado)}</span>{!tipo.startsWith("COMERCIO_")&&<small>{tiempo(r.minutos)}</small>}</div>
    <Link to={destino(tipo,r)} aria-label={`Consultar registro #${r.id}`} className="operaciones-open"><ArrowRight size={19}/></Link>
  </article>)}
  {visible&&visible.total>visible.limite&&<div className="owner-pages"><button disabled={pagina===1||cargando} onClick={()=>setPagina(n=>n-1)}>Anterior</button><span>{pagina} / {Math.ceil(visible.total/visible.limite)}</span><button disabled={pagina*visible.limite>=visible.total||cargando} onClick={()=>setPagina(n=>n+1)}>Siguiente</button></div>}
 </section>
 <section className="platform-panel" data-admin-theme="delivery"><h2><Bike size={22}/> Cobertura operativa por zona</h2>
  <p>Disponibilidad declarada y solicitudes publicadas; no representa posición GPS ni asignación garantizada.</p>
  {errorCalidad&&<p role="alert" className="platform-error">{errorCalidad}</p>}
  {calidad?.zonas.length===0&&<p>No hay zonas configuradas.</p>}
  {calidad?.zonas.map(z=><article className="operaciones-zone" key={z.id}><div className="platform-panel-title"><h3>{z.nombre}</h3><span className="owner-state" data-tone={adminStatusTone(z.estado)}>{etiqueta(z.estado)}</span></div><div className="operaciones-zone-metrics"><div data-admin-theme="delivery"><Bike size={17}/><strong>{numero(z.disponibles)}</strong><small>Disponibles declarados</small></div><div data-admin-theme="orders"><Clock size={17}/><strong>{numero(z.buscando)}</strong><small>En búsqueda</small></div><div data-alert={z.sin_repartidor>0}><AlertCircle size={17}/><strong>{numero(z.sin_repartidor)}</strong><small>Sin repartidor</small></div></div><button className="platform-refresh" onClick={()=>{setZona(z.id);setTipo("SIN_REPARTIDOR");setPagina(1);setOps(null);setRevision(n=>n+1);window.scrollTo({top:0,behavior:"smooth"})}}>Revisar entregas <ArrowRight size={16}/></button></article>)}
 </section>
 <section className="platform-panel" data-admin-theme="orders"><h2><Package size={22}/> Calidad de servicio</h2><p>Pedidos creados en {calidad?.mes??"el mes actual"}, evaluados por su estado actual en toda la plataforma.</p>
 {calidad&&<><div className="operaciones-quality"><div data-admin-theme="orders"><Package size={17}/><small>Pedidos creados</small><strong>{numero(calidad.pedidos)}</strong></div><div data-tone="success"><CheckCircle2 size={17}/><small>Entregados</small><strong>{numero(calidad.entregados)}</strong><span>{porcentajeSobreTotal(calidad.entregados,calidad.pedidos)??"—"}</span></div><div data-tone="danger"><AlertCircle size={17}/><small>Cancelados</small><strong>{numero(calidad.cancelados)}</strong><span>{porcentajeSobreTotal(calidad.cancelados,calidad.pedidos)??"—"}</span></div><div data-admin-theme="support"><Headphones size={17}/><small>Pedidos con reclamo</small><strong>{numero(calidad.pedidos_con_reclamo)}</strong><span>{porcentajeSobreTotal(calidad.pedidos_con_reclamo,calidad.pedidos)??"—"}</span></div></div>
 <h3>Motivos de reclamos creados este mes</h3>{calidad.motivos.length===0?<p>Sin reclamos registrados en este período.</p>:calidad.motivos.map(m=><div className="operaciones-motivo" key={m.motivo}><span>{etiqueta(m.motivo)}</span><strong>{numero(m.cantidad)}</strong></div>)}
 <small>La proporción de reclamos no es una medición de satisfacción. Puede haber varios casos por pedido.</small></>}
 <Link className="platform-link" to="/admin/estadisticas">Análisis comercial detallado <ArrowRight size={17}/></Link>
 </section>
 </PageContainer></div>
}
