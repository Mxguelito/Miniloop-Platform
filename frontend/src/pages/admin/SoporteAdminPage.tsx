import { useEffect,useRef,useState } from "react";
import { Link,useSearchParams } from "react-router-dom";
import { ArrowLeft,MessageCircle,RefreshCw,Search } from "lucide-react";
import PageContainer from "../../components/ui/PageContainer";
import { reclamosAdmin,actualizarReclamo,motivos,estados,fechaReclamo,type ReclamoAdmin,type EstadoReclamo } from "../../services/api/reclamos";
import "../../styles/components/reclamos.css";

export default function SoporteAdminPage(){
 const [params,setParams]=useSearchParams();const pedido=Number(params.get("pedido"))||undefined;
 const [busqueda,setBusqueda]=useState(pedido?String(pedido):""),[estado,setEstado]=useState(pedido?"TODAS":"PENDIENTES"),[pagina,setPagina]=useState(1),[recarga,setRecarga]=useState(0);
 const [data,setData]=useState<{items:ReclamoAdmin[];total:number;conteos:Partial<Record<EstadoReclamo,number>>}|null>(null);
 const [cargando,setCargando]=useState(true),[error,setError]=useState(""),[mensaje,setMensaje]=useState("");
 const [seleccion,setSeleccion]=useState<ReclamoAdmin|null>(null),[respuesta,setRespuesta]=useState(""),[guardando,setGuardando]=useState(false),[errorAccion,setErrorAccion]=useState("");
 const lock=useRef(false),dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{setBusqueda(pedido?String(pedido):"");setEstado(pedido?"TODAS":"PENDIENTES");setPagina(1)},[pedido]);
 useEffect(()=>{const ctrl=new AbortController();setCargando(true);setError("");setData(null);
 reclamosAdmin(estado,pagina,pedido,ctrl.signal).then(d=>{if(!ctrl.signal.aborted)setData(d)}).catch(e=>{if(!ctrl.signal.aborted)setError(e.message)}).finally(()=>{if(!ctrl.signal.aborted)setCargando(false)});
 return()=>ctrl.abort()},[estado,pagina,pedido,recarga]);
 useEffect(()=>{const d=dialog.current;if(seleccion&&d&&!d.open)d.showModal();return()=>{if(d?.open)d.close()}},[seleccion]);
 async function cambiar(r:ReclamoAdmin,accion:"REVISAR"|"RESOLVER"){
   if(lock.current)return;lock.current=true;setGuardando(true);setErrorAccion("");setMensaje("");setError("");
   try{await actualizarReclamo(r.id,accion,accion==="RESOLVER"?respuesta.trim():undefined);setMensaje(`Reclamo #${r.id} actualizado.`);setSeleccion(null);setPagina(1);setRecarga(n=>n+1)}
   catch(e){const msg=e instanceof Error?e.message:"No pudimos guardar";if(accion==="RESOLVER")setErrorAccion(msg);else setError(msg)}
   finally{lock.current=false;setGuardando(false)}
 }
 return <PageContainer className="support-admin">
 <div className="support-line"><Link className="support-back" to="/admin"><ArrowLeft size={18}/> Centro de control</Link><button className="support-secondary" disabled={cargando||guardando} onClick={()=>setRecarga(v=>v+1)}><RefreshCw size={18}/> Actualizar</button></div>
 <header className="support-hero"><span className="support-icon"><MessageCircle size={30}/></span><div><h1>Atención al cliente</h1><p>Reclamos de compras y comercios, incluso sin Delivery.</p></div></header>
 <div className="support-metrics">{([["ABIERTA","Nuevos"],["EN_REVISION","En revisión"],["RESUELTA","Resueltos"]] as const).map(([v,t])=><button key={v} aria-pressed={estado===v} disabled={guardando} onClick={()=>{setEstado(v);setPagina(1)}}><strong>{data?.conteos[v]??(data?0:"—")}</strong><span>{t}</span></button>)}</div>
 <form className="support-search" onSubmit={e=>{e.preventDefault();setParams(busqueda?{pedido:busqueda}:{});setPagina(1)}}><label htmlFor="buscar-reclamo">Número de pedido</label><div><input type="number" id="buscar-reclamo" min="1" step="1" value={busqueda} onChange={e=>setBusqueda(e.target.value)} placeholder="Ej. 1042"/><button className="support-primary"><Search size={17}/> Buscar</button></div>{pedido&&<button type="button" className="support-secondary" onClick={()=>setParams({})}>Quitar filtro #{pedido}</button>}</form>
 <div className="support-tabs">{[["PENDIENTES","Pendientes"],["TODAS","Todos"],["RESUELTA","Historial"]].map(([v,t])=><button key={v} aria-pressed={estado===v} onClick={()=>{setEstado(v);setPagina(1)}} disabled={guardando}>{t}</button>)}</div>
 {error&&<p className="support-error" role="alert">{error}</p>}{mensaje&&<p className="support-success" role="status">{mensaje}</p>}
 {cargando&&<p role="status">Consultando reclamos…</p>}
 {data?.items.length===0&&<div className="support-case"><h2>No hay reclamos en esta vista</h2><p>Los casos de compradores y comercios aparecerán acá.</p></div>}
 {data?.items.map(r=><article key={r.id} className="support-case">
 <div className="support-line"><small>Reclamo #{r.id} · {r.rol_reportante==="CLIENTE"?"Cliente":"Comercio"}</small><span className="support-status" data-state={r.estado}>{estados[r.estado]}</span></div>
 <h2>{motivos[r.rol_reportante][r.motivo]??r.motivo}</h2><p>{r.descripcion}</p>
 <dl><div><dt>Pedido</dt><dd>#{r.pedido_id} · {r.estado_pedido}</dd></div><div><dt>Comercio</dt><dd>{r.comercio}</dd></div><div><dt>Reportante</dt><dd>Usuario #{r.reportante_id}</dd></div><div><dt>Fecha</dt><dd>{fechaReclamo(r.creado_en)}</dd></div></dl>
 {r.revisado_por_id&&<small>Revisado por admin #{r.revisado_por_id} · {r.revisado_en&&fechaReclamo(r.revisado_en)}</small>}
 {r.respuesta&&<div className="support-answer"><strong>Respuesta enviada</strong><p>{r.respuesta}</p><small>Admin #{r.resuelto_por_id} · {r.resuelto_en&&fechaReclamo(r.resuelto_en)}</small></div>}
 {r.estado!=="RESUELTA"&&<div className="support-actions">{r.estado==="ABIERTA"&&<button className="support-secondary" disabled={guardando} onClick={()=>void cambiar(r,"REVISAR")}>Tomar en revisión</button>}<button className="support-primary" disabled={guardando} onClick={()=>{setSeleccion(r);setRespuesta("");setErrorAccion("")}}>Responder y resolver</button></div>}
 </article>)}
 {data&&data.total>25&&<div className="support-line"><button disabled={pagina===1||guardando} onClick={()=>setPagina(n=>n-1)}>Anterior</button><span>{pagina} / {Math.ceil(data.total/25)}</span><button disabled={pagina*25>=data.total||guardando} onClick={()=>setPagina(n=>n+1)}>Siguiente</button></div>}
 {seleccion&&<dialog className="support-dialog" ref={dialog} aria-labelledby="support-confirm" onCancel={e=>{e.preventDefault();if(!guardando)setSeleccion(null)}}><h2 id="support-confirm">Resolver reclamo #{seleccion.id}</h2><p>La respuesta será visible para quien abrió el reclamo. No cambia pagos, inventario ni pedido.</p><label>Respuesta al reportante<textarea autoFocus value={respuesta} onChange={e=>setRespuesta(e.target.value)} disabled={guardando} rows={5} maxLength={1500}/></label>{errorAccion&&<p role="alert" className="support-error">{errorAccion}</p>}<div className="support-actions"><button className="support-primary" disabled={!respuesta.trim()||guardando} onClick={()=>void cambiar(seleccion,"RESOLVER")}>{guardando?"Guardando…":"Enviar respuesta y cerrar"}</button><button className="support-secondary" disabled={guardando} onClick={()=>setSeleccion(null)}>Volver</button></div></dialog>}
 </PageContainer>
}
