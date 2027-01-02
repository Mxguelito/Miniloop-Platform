import BrandMark from "../../components/branding/BrandMark";
import {useEffect,useState} from "react";
import {Link,useNavigate,useParams} from "react-router-dom";
import {Activity,ArrowLeft,ArrowRight,Building2,CheckCircle2,ClipboardCheck,Flag,History,Plus,Receipt,RefreshCw,Search,ShieldCheck,Wallet} from "lucide-react";
import PageContainer from "../../components/ui/PageContainer";
import {obtenerConsorcio} from "../../services/api";
import {listarProyectos,detalleProyecto,crearProyecto,cambiarProyecto,gastosProyecto,gastosDisponiblesProyecto,vincularGastoProyecto,historialProyecto,type Proyecto,type GastoProyecto,type EventoProyecto,type AccionProyecto,type Pagina} from "../../services/api/community-projects";
import {accionesProyecto,hitosProyecto,presupuestoProyecto,progresoProyecto} from "../../utils/pulsoProyectos";
import {formatoPulso,importePulso} from "../../utils/pulsoComunidad";
import "../../styles/components/community-projects.css";

const mensaje=(e:unknown)=>e instanceof Error?e.message:"No pudimos completar la operación.";
const acciones:Record<AccionProyecto,string>={AVANZAR:"Confirmar siguiente hito",RETROCEDER:"Corregir el último hito",CANCELAR:"Cancelar proyecto",REABRIR:"Reabrir proyecto cancelado"};
const eventos:Record<string,string>={CREADO:"Proyecto registrado",AVANZAR:"Hito confirmado",RETROCEDER:"Hito corregido",CANCELAR:"Proyecto cancelado",REABRIR:"Proyecto reabierto",VINCULADO:"Gasto vinculado",DESVINCULADO:"Gasto desvinculado"};
const monto=(v:string)=>{const n=importePulso(v);return n===null?"No disponible":formatoPulso(n);};
const fecha=(v:string)=>new Date(v).toLocaleString("es-AR",{dateStyle:"medium",timeStyle:"short"});
const inicio=<span className="project-emblem"><Building2 size={26} aria-hidden="true"/></span>;

export function AccesoProyectos({id}:{id:number}){
  return <Link className="project-access" to={`/consorcios/${id}/proyectos`}>{inicio}<span><strong>Proyectos y mejoras</strong><small>Obras, reparaciones y seguimiento</small></span><ArrowRight size={20} aria-hidden="true"/></Link>;
}

function Medidor({p,detallado=false}:{p:Proyecto;detallado?:boolean}){
  const progreso=progresoProyecto(p),finanzas=presupuestoProyecto(p);
  return <div className="project-medidores">
    {progreso?<div className="project-stage">
      <div className="project-stage-title"><span><Activity size={16}/> Avance por hitos confirmados</span><strong>{progreso.porcentaje}%</strong></div>
      <div className="project-segments" role="img" aria-label={`${progreso.completados} de ${progreso.total} hitos confirmados`}>
        {hitosProyecto.map((h,i)=><span key={h} data-done={i<progreso.completados}>{i<progreso.completados?<CheckCircle2 size={15}/>:<span>{i+1}</span>}</span>)}
      </div>
      <div className="project-stage-title"><small>{progreso.completados} de {progreso.total} hitos</small><span className="project-status" data-cancelado={p.cancelado}>{progreso.estado}</span></div>
      {detallado&&<ol className="project-milestones">{hitosProyecto.map((h,i)=><li key={h} data-done={i<progreso.completados}>{i<progreso.completados?<CheckCircle2 size={19}/>:<span>{i+1}</span>}<div><strong>{h}</strong><small>{i<progreso.completados?"Confirmado":"Sin confirmar"}</small></div></li>)}</ol>}
      {detallado&&<small>Es el porcentaje de hitos confirmados por administración, no una medición técnica de la obra.</small>}
    </div>:<p role="status">Avance no disponible.</p>}
    {finanzas?<div className="project-finance">
      <span><Wallet size={16}/> Gastos vinculados</span><strong>{formatoPulso(finanzas.gastos)}</strong>
      <small>{p.cantidad_gastos} {p.cantidad_gastos===1?"gasto registrado":"gastos registrados"}</small>
      {finanzas.presupuesto!==null?<><div className="project-budget"><span>Presupuesto estimado</span><b>{formatoPulso(finanzas.presupuesto)}</b></div>
        <div className="project-budget-track" role="img" aria-label={(finanzas.porcentaje??0).toLocaleString("es-AR",{maximumFractionDigits:1})+" por ciento del presupuesto utilizado"} data-excedido={finanzas.excedido}><i style={{width:Math.min(100,finanzas.porcentaje??0)+"%"}}/></div>
        <small data-excedido={finanzas.excedido}>{(finanzas.porcentaje??0).toLocaleString("es-AR",{maximumFractionDigits:1})}% del estimado {finanzas.excedido?"· Presupuesto superado":""}</small></>:<small>Sin presupuesto estimado registrado.</small>}
    </div>:<p role="status">Importes no disponibles.</p>}
  </div>;
}

function Encabezado({cid,detalle=false}:{cid:number;detalle?:boolean}){
  return <><nav className="project-nav"><Link to={detalle?`/consorcios/${cid}/proyectos`:`/consorcios/${cid}`}><ArrowLeft size={17}/>{detalle?"Proyectos":"Mi consorcio"}</Link><BrandMark /></nav>
    {!detalle&&<header className="project-heading">{inicio}<div><h1>Proyectos y mejoras</h1><p>Entendé cómo evoluciona tu comunidad.</p></div></header>}</>;
}
function Listado({cid}:{cid:number}){
  const [datos,setDatos]=useState<Awaited<ReturnType<typeof listarProyectos>>|null>(null);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const [version,setVersion]=useState(0);
  const [abierto,setAbierto]=useState(false);
  const [titulo,setTitulo]=useState(""),[descripcion,setDescripcion]=useState(""),[presupuesto,setPresupuesto]=useState("");
  const navegar=useNavigate();
  useEffect(()=>{
    const ctrl=new AbortController();let vigente=true;
    setDatos(null);setError("");setBusy(true);
    void listarProyectos(cid,null,ctrl.signal).then(r=>{if(vigente)setDatos(r);}).catch(e=>{if(vigente)setError(mensaje(e));}).finally(()=>{if(vigente)setBusy(false);});
    return()=>{vigente=false;ctrl.abort();};
  },[cid,version]);
  const mas=async()=>{if(!datos?.siguiente||busy)return;setBusy(true);setError("");try{const r=await listarProyectos(cid,datos.siguiente);setDatos({...r,items:[...datos.items,...r.items]});}catch(e){setError(mensaje(e));}finally{setBusy(false);}};
  const crear=async()=>{if(busy||!titulo.trim()||!descripcion.trim())return;setBusy(true);setError("");try{const r=await crearProyecto(cid,{titulo:titulo.trim(),descripcion:descripcion.trim(),presupuesto:presupuesto.trim()?presupuesto.trim().replace(",","."):null});navegar(`/consorcios/${cid}/proyectos/${r.id}`);}catch(e){setError(mensaje(e));}finally{setBusy(false);}};
  return <><Encabezado cid={cid}/>{error&&<div role="alert" className="project-error">{error} <button type="button" onClick={()=>setVersion(v=>v+1)} disabled={busy}>Actualizar</button></div>}
    {datos?.es_administrador&&<><button className="project-primary" type="button" onClick={()=>setAbierto(v=>!v)} aria-expanded={abierto}><Plus size={19}/> Registrar proyecto</button>
    {abierto&&<form className="project-panel project-form" onSubmit={e=>{e.preventDefault();void crear();}}>
      <h2>Nuevo proyecto</h2>
      <label>Nombre<input required maxLength={120} value={titulo} onChange={e=>setTitulo(e.target.value)} placeholder="Ej. Reparación del ascensor" disabled={busy}/></label>
      <label>Descripción compartida<textarea required maxLength={1500} rows={3} value={descripcion} onChange={e=>setDescripcion(e.target.value)} placeholder="¿Qué trabajo se realizará?" disabled={busy}/></label>
      <label>Presupuesto estimado (ARS, opcional)<input inputMode="decimal" value={presupuesto} maxLength={13} onChange={e=>setPresupuesto(e.target.value)} placeholder="Ej. 150000" disabled={busy}/></label>
      <small>Registrar un proyecto no autoriza gastos ni cambia las expensas. Evitá datos personales en la descripción.</small>
      <button className="project-primary" disabled={busy||!titulo.trim()||!descripcion.trim()}>Guardar proyecto</button>
    </form>}</>}
    {!datos&&busy?<p role="status" className="project-panel">Consultando proyectos…</p>:null}
    {datos&&datos.items.length===0&&<div className="project-panel project-empty"><Flag size={30}/><h2>No hay proyectos registrados</h2><p>Las obras y mejoras de tu comunidad aparecerán acá.</p></div>}
    {datos&&<div className="project-list">{datos.items.map(p=><article className="project-card" key={p.id}><h2>{p.titulo}</h2><p className="project-excerpt">{p.descripcion}</p><Medidor p={p}/><Link className="project-primary" to={`/consorcios/${cid}/proyectos/${p.id}`}>Ver proyecto <ArrowRight size={18}/></Link></article>)}</div>}
    {datos?.siguiente&&<button className="project-secondary" disabled={busy} onClick={()=>void mas()}>Ver más proyectos</button>}
  </>;
}

function Detalle({cid,pid}:{cid:number;pid:number}){
  const [p,setP]=useState<Proyecto|null>(null),[admin,setAdmin]=useState(false);
  const [gastos,setGastos]=useState<Pagina<GastoProyecto>|null>(null),[historial,setHistorial]=useState<Pagina<EventoProyecto>|null>(null);
  const [disponibles,setDisponibles]=useState<Pagina<GastoProyecto>|null>(null);
  const [error,setError]=useState(""),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true),[version,setVersion]=useState(0);
  const [accion,setAccion]=useState<AccionProyecto|"">(""),[nota,setNota]=useState("");
  const [buscar,setBuscar]=useState(""),[busqueda,setBusqueda]=useState("");
  const [seleccion,setSeleccion]=useState<{g:GastoProyecto;quitar:boolean}|null>(null),[notaVinculo,setNotaVinculo]=useState("");
  useEffect(()=>{
    const ctrl=new AbortController();let vigente=true;
    setLoading(true);setError("");setP(null);setGastos(null);setHistorial(null);setDisponibles(null);
    void Promise.all([detalleProyecto(cid,pid,ctrl.signal),obtenerConsorcio(cid),gastosProyecto(cid,pid,null,ctrl.signal),historialProyecto(cid,pid,null,ctrl.signal)])
      .then(([proyecto,c,g,h])=>{if(vigente){setP(proyecto);setAdmin(c.rol==="ADMINISTRADOR");setGastos(g);setHistorial(h);}}).catch(e=>{if(vigente)setError(mensaje(e));}).finally(()=>{if(vigente)setLoading(false);});
    return()=>{vigente=false;ctrl.abort();};
  },[cid,pid,version]);
  const refrescar=()=>{setAccion("");setNota("");setSeleccion(null);setNotaVinculo("");setVersion(v=>v+1);};
  const operar=async()=>{if(!p||!accion||!nota.trim()||busy)return;setBusy(true);setError("");try{await cambiarProyecto(cid,pid,accion,p.version,nota.trim());refrescar();}catch(e){setError(mensaje(e));}finally{setBusy(false);}};
  const consultar=async(mas=false)=>{if(busy)return;setBusy(true);setError("");const q=mas?busqueda:buscar.trim();try{const r=await gastosDisponiblesProyecto(cid,pid,q,mas?disponibles?.siguiente:null);setDisponibles(mas&&disponibles?{...r,items:[...disponibles.items,...r.items]}:r);setBusqueda(q);}catch(e){setError(mensaje(e));}finally{setBusy(false);}};
  const vincular=async()=>{if(!seleccion||!notaVinculo.trim()||busy)return;setBusy(true);setError("");try{await vincularGastoProyecto(cid,pid,seleccion.g.id,notaVinculo.trim(),seleccion.quitar);refrescar();}catch(e){setError(mensaje(e));}finally{setBusy(false);}};
  const masGastos=async()=>{if(!gastos?.siguiente||busy)return;setBusy(true);try{const r=await gastosProyecto(cid,pid,gastos.siguiente);setGastos({...r,items:[...gastos.items,...r.items]});}catch(e){setError(mensaje(e));}finally{setBusy(false);}};
  const masHistorial=async()=>{if(!historial?.siguiente||busy)return;setBusy(true);try{const r=await historialProyecto(cid,pid,historial.siguiente);setHistorial({...r,items:[...historial.items,...r.items]});}catch(e){setError(mensaje(e));}finally{setBusy(false);}};
  const filaGasto=(g:GastoProyecto,quitar:boolean)=><article className="project-expense" key={g.id}><div><strong>{g.concepto}</strong><small>Gasto #{g.id} · {g.fecha}</small></div><b>{monto(g.monto)}</b>{admin&&<button className="project-secondary" type="button" disabled={busy} onClick={()=>{setSeleccion({g,quitar});setNotaVinculo("");}}>{quitar?"Desvincular":"Seleccionar"}</button>}</article>;
  return <><Encabezado cid={cid} detalle/>{error&&<div className="project-error" role="alert">{error} <button disabled={busy} onClick={refrescar}><RefreshCw size={15}/> Actualizar</button></div>}
    {loading?<p className="project-panel" role="status">Consultando proyecto…</p>:p&&<>
      <header className="project-card"><div className="project-heading">{inicio}<div><small>Proyecto #{p.id}</small><h1>{p.titulo}</h1></div></div><p className="project-description">{p.descripcion}</p><Medidor p={p} detallado/><p className="project-note"><ShieldCheck size={17}/> Los gastos vinculados forman parte del resumen económico existente. El presupuesto es estimado, no dinero aprobado ni disponible.</p></header>
      {admin&&<section className="project-panel"><h2><ClipboardCheck size={20}/> Confirmar avance</h2><form className="project-form" onSubmit={e=>{e.preventDefault();void operar();}}>
        <label>Acción<select value={accion} onChange={e=>setAccion(e.target.value as AccionProyecto|"")} disabled={busy} required><option value="">Elegí una acción</option>{accionesProyecto(p).map(a=><option key={a} value={a}>{acciones[a]}{a==="AVANZAR"?" · "+hitosProyecto[p.etapa]:""}</option>)}</select></label>
        <label>Nota de la actualización<textarea required maxLength={500} rows={3} value={nota} onChange={e=>setNota(e.target.value)} placeholder="¿Qué se verificó o por qué se corrige?" disabled={busy}/></label>
        <small>La nota será visible para la comunidad. Evitá datos personales. La fecha y el responsable quedan registrados.</small><button className="project-primary" disabled={busy||!accion||!nota.trim()}>Confirmar actualización</button>
      </form></section>}
      <section className="project-panel"><h2><Receipt size={20}/> Gastos vinculados</h2>
        {gastos?.items.length===0?<p>No hay gastos vinculados a este proyecto.</p>:gastos?.items.map(g=>filaGasto(g,true))}
        {gastos?.siguiente&&<button className="project-secondary" disabled={busy} onClick={()=>void masGastos()}>Ver más gastos</button>}
        {admin&&<><form className="project-form" onSubmit={e=>{e.preventDefault();void consultar();}}><label>Buscar un gasto ya registrado<input value={buscar} maxLength={100} onChange={e=>setBuscar(e.target.value)} placeholder="Concepto o #ID" disabled={busy}/></label><button className="project-secondary" disabled={busy}><Search size={17}/> Buscar gastos disponibles</button></form>
          {disponibles&&<div className="project-available"><h3>Gastos disponibles</h3>{disponibles.items.length?disponibles.items.map(g=>filaGasto(g,false)):<p>No hay coincidencias.</p>}{disponibles.siguiente&&<button className="project-secondary" disabled={busy} onClick={()=>void consultar(true)}>Ver más resultados</button>}</div>}
          {seleccion&&<form className="project-form project-selection" onSubmit={e=>{e.preventDefault();void vincular();}}><h3>{seleccion.quitar?"Desvincular":"Vincular"} gasto #{seleccion.g.id}</h3><p>{seleccion.g.concepto} · {monto(seleccion.g.monto)}</p><label>Motivo<textarea required rows={2} maxLength={500} value={notaVinculo} onChange={e=>setNotaVinculo(e.target.value)} disabled={busy}/></label><small>Motivo visible para la comunidad. Evitá datos personales.</small><button className="project-primary" disabled={busy||!notaVinculo.trim()}>Confirmar {seleccion.quitar?"desvinculación":"vínculo"}</button><button className="project-secondary" type="button" disabled={busy} onClick={()=>setSeleccion(null)}>Cancelar</button></form>}
          <Link className="project-secondary" to={`/consorcios/${cid}/gastos`}>Ir al registro de gastos <ArrowRight size={16}/></Link></>}
      </section>
      <section className="project-panel"><h2><History size={20}/> Historial de actualizaciones</h2>{historial?.items.map(e=><article className="project-event" key={e.id}><span><History size={17}/></span><div><strong>{eventos[e.accion]??e.accion}</strong><small>{fecha(e.creado_en)} · {e.etapa}/4 hitos{e.gasto_id!==null?` · Gasto #${e.gasto_id}`:""}</small><p>{e.nota}</p>{admin&&e.actor_id!==null&&<small>Responsable: {e.actor_nombre_actual??"Cuenta"} #{e.actor_id}</small>}</div></article>)}
      {historial?.siguiente&&<button className="project-secondary" disabled={busy} onClick={()=>void masHistorial()}>Ver más historial</button>}</section>
    </>}
  </>;
}

export default function ProyectosComunidadPage(){
  const {id,pid}=useParams();const cid=Number(id),proyecto=Number(pid);
  return <PageContainer><main className="project-world">{Number.isSafeInteger(cid)&&cid>0?(pid===undefined?<Listado key={cid} cid={cid}/>:Number.isSafeInteger(proyecto)&&proyecto>0?<Detalle key={cid+":"+proyecto} cid={cid} pid={proyecto}/>:<p role="alert">Proyecto inválido.</p>):<p role="alert">Consorcio inválido.</p>}</main></PageContainer>;
}
