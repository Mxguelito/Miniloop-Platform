import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, RefreshCw, ShieldCheck } from "lucide-react";
import PageContainer from "../../components/ui/PageContainer";
import { obtenerAuditoria, type EventoAuditoria } from "../../services/api/control-plataforma";
import { OwnerHeader, fecha } from "./PlatformShared";
import "../../styles/components/control-plataforma.css";
import "../../styles/components/auditoria-admin.css";

const acciones:Record<string,string>={
  LEGAL_CONSULTAR:"Detalle de solicitud legal consultado",
  LEGAL_EN_REVISION:"Solicitud legal en revisión",
  LEGAL_CERRADA:"Solicitud legal cerrada",
  ZONA_CREAR:"Zona creada",
  SOPORTE_REVISAR:"Reclamo en revisión",
  SOPORTE_RESOLVER:"Reclamo resuelto",
  DELIVERY_REABRIR_BLOQUEO:"Incidencia reabierta",
  DELIVERY_CODIGO_REGENERADO:"Código regenerado",
  DELIVERY_DEVOLUCION_OK:"Devolución confirmada",
  DELIVERY_DEVOLUCION_CON_PERDIDA:"Devolución con pérdida",
  DELIVERY_CERRAR_SIN_ACCION:"Incidencia cerrada sin acción",
};
const objetos:Record<string,string>={ZONA:"Zona",RECLAMO:"Reclamo",INCIDENCIA:"Incidencia",SOLICITUD_LEGAL:"Solicitud legal"};

export default function AuditoriaAdminPage(){
  const [accion,setAccion]=useState("");
  const [cursores,setCursores]=useState<(number|null)[]>([null]);
  const [revision,setRevision]=useState(0);
  const [items,setItems]=useState<EventoAuditoria[]>([]);
  const [siguiente,setSiguiente]=useState<number|null>(null);
  const [cargando,setCargando]=useState(true);
  const [error,setError]=useState("");
  const cursor=cursores[cursores.length-1];
  useEffect(()=>{
    const ctrl=new AbortController();
    setCargando(true);setError("");setItems([]);setSiguiente(null);
    obtenerAuditoria(accion,cursor,ctrl.signal).then(r=>{
      if(!ctrl.signal.aborted){setItems(r.items);setSiguiente(r.siguiente);}
    }).catch(e=>{if(!ctrl.signal.aborted)setError(e instanceof Error?e.message:"No pudimos cargar la auditoría.");})
      .finally(()=>{if(!ctrl.signal.aborted)setCargando(false);});
    return()=>ctrl.abort();
  },[accion,cursor,revision]);
  return <div className="platform-control"><PageContainer className="platform-container">
    <OwnerHeader titulo="Auditoría administrativa" descripcion="Historial de cambios privilegiados." actual="auditoria"/>
    <section className="platform-panel audit-panel">
      <div className="audit-heading"><ShieldCheck size={26}/><div><h2>Registro de operaciones</h2><p>Acciones confirmadas desde la incorporación de esta función. No incluye actividad histórica. Registra también la consulta de detalles de solicitudes legales.</p></div></div>
      <div className="audit-controls">
        <label>Filtrar por acción<select value={accion} onChange={e=>{setAccion(e.target.value);setCursores([null]);setCargando(true);}}>
          <option value="">Todas las acciones</option>{Object.entries(acciones).map(([id,label])=><option key={id} value={id}>{label}</option>)}
        </select></label>
        <button className="platform-refresh" disabled={cargando} onClick={()=>{setCursores([null]);setRevision(x=>x+1);setCargando(true);}}><RefreshCw size={18}/> Actualizar</button>
      </div>
      {cargando?<p role="status">Consultando historial…</p>:error?<p role="alert">{error}</p>:items.length===0?<p role="status">No hay operaciones registradas para este filtro.</p>:
        <ul className="audit-events">{items.map(e=><li key={e.id}>
          <div><strong>{acciones[e.accion]??e.accion}</strong><span>{objetos[e.objeto_tipo]??e.objeto_tipo} #{e.objeto_id}</span></div>
          <div><span>Administrador #{e.actor_id}</span><time dateTime={e.creado_en}>{fecha(e.creado_en)}</time></div>
        </li>)}</ul>}
      <div className="audit-pagination">
        <button className="platform-refresh" disabled={cargando||cursores.length===1} onClick={()=>{setCursores(c=>c.slice(0,-1));setCargando(true);}}><ChevronLeft size={18}/> Anterior</button>
        <span>Página {cursores.length}</span>
        <button className="platform-refresh" disabled={cargando||siguiente===null} onClick={()=>{if(siguiente!==null){setCursores(c=>[...c,siguiente]);setCargando(true);}}}>Siguiente <ChevronRight size={18}/></button>
      </div>
      <small>Horario de Argentina. No se almacenan códigos de entrega, credenciales ni textos de reclamos en este registro.</small>
    </section>
  </PageContainer></div>;
}
