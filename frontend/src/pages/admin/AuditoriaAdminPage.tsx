import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ChevronLeft, ChevronRight, RefreshCw, ShieldCheck, UserRound, Clock3, ChevronDown, Building2, Bike, Store, Headphones, CreditCard, Activity } from "lucide-react";
import SentinelSecurityPanel from "./SentinelSecurityPanel";
import GuardianPerformancePanel from "./GuardianPerformancePanel";
import PageContainer from "../../components/ui/PageContainer";
import { obtenerAuditoria, exportarAuditoria, type EventoAuditoria } from "../../services/api/control-plataforma";
import { OwnerHeader, fecha, etiqueta } from "./PlatformShared";
import { adminAuditCategory } from "../../utils/adminNavigation";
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
const accionesConsorcio:Record<string,string>={
  CONSORCIO_CREADO:"Consorcio creado",CONSORCIO_ZONA_VINCULADA:"Barrio vinculado",CONSORCIO_ZONA_DESVINCULADA:"Barrio desvinculado",
  INGRESO_MANUAL_REGISTRADO:"Ingreso manual registrado",GASTO_REGISTRADO:"Gasto registrado",
  EXPENSA_PAGO_REGISTRADO:"Pago completo de expensa",COBRO_CAPITAL_REGISTRADO:"Cobro de capital",COBRO_RECARGO_REGISTRADO:"Cobro de recargo",
  COMPROBANTE_CARGADO:"Comprobante cargado",COMPROBANTE_APROBADO:"Comprobante aprobado",COMPROBANTE_RECHAZADO:"Comprobante rechazado",
  VENCIMIENTO_ASIGNADO:"Vencimiento asignado",RECARGO_APLICADO:"Recargo aplicado",RECARGO_ANULADO:"Recargo anulado",
  INVITACION_CREADA:"Invitación creada",MIEMBRO_INCORPORADO:"Miembro incorporado",UNIDAD_ASIGNADA:"Unidad asignada",
  LIQUIDACION_GENERADA:"Liquidación generada",LIQUIDACION_CERRADA:"Liquidación cerrada",LIQUIDACION_ACLARADA:"Aclaración registrada",
  PROYECTO_CREADO:"Proyecto comunitario creado",PROYECTO_ETAPA_MODIFICADA:"Proyecto actualizado",
  PROYECTO_GASTO_VINCULADO:"Gasto vinculado al proyecto",PROYECTO_GASTO_DESVINCULADO:"Gasto desvinculado del proyecto",
  DOCUMENTO_PUBLICADO:"Documento publicado",DOCUMENTO_ELIMINADO:"Documento eliminado",
  PROPUESTA_PILOTO_ENVIADA:"Propuesta de prueba enviada",PROPUESTA_PILOTO_ACEPTADA:"Propuesta de prueba aceptada",
  PROPUESTA_PILOTO_RECHAZADA:"Propuesta de prueba rechazada",PROPUESTA_PILOTO_RETIRADA:"Propuesta de prueba retirada",
};
const accionesGlobales:Record<string,string>={
  AUDITORIA_EXPORTADA:"Eventos exportados",
  PEDIDO_CREADO:"Pedido · creado",
  PEDIDO_PREPARANDO:"Pedido · preparando",
  PEDIDO_LISTO:"Pedido · listo",
  PEDIDO_ENTREGADO:"Pedido · entregado",
  PEDIDO_CANCELADO_CLIENTE:"Pedido · cancelado cliente",
  PEDIDO_CANCELADO_COMERCIO:"Pedido · cancelado comercio",
  COMERCIO_CREADO:"Comercio · creado",
  COMERCIO_FOTO_MODIFICADA:"Comercio · foto actualizada",
  COMERCIO_FOTO_ELIMINADA:"Comercio · foto eliminada",
  COMERCIO_PEDIDOS_PAUSADOS:"Comercio · pedidos pausados",
  COMERCIO_PEDIDOS_REANUDADOS:"Comercio · pedidos reanudados",
  VENTA_PRESENCIAL_CREADA:"Venta presencial · registrada",
  VENTA_PRESENCIAL_ANULADA:"Venta presencial · anulada",
  PRODUCTO_CREADO:"Producto · creado",
  PRODUCTO_FOTO_MODIFICADA:"Producto · foto actualizada",
  PRODUCTO_FOTO_ELIMINADA:"Producto · foto eliminada",
  PRODUCTO_ACTUALIZADO:"Producto · actualizado",
  PRODUCTO_DESACTIVADO:"Producto · desactivado",
  DELIVERY_PERFIL_CREADO:"Delivery · perfil creado",
  DELIVERY_JORNADA_INICIADA:"Delivery · jornada iniciada",
  DELIVERY_JORNADA_TERMINADA:"Delivery · jornada terminada",
  DELIVERY_ENTREGA_ASIGNADA:"Entrega · asignada",
  DELIVERY_ENTREGA_EN_COMERCIO:"Entrega · en comercio",
  DELIVERY_ENTREGA_LLEGADA_CONFIRMADA:"Entrega · llegada confirmada",
  DELIVERY_ENTREGA_RETIRADO:"Entrega · retirado",
  DELIVERY_ENTREGA_EN_CAMINO:"Entrega · en camino",
  DELIVERY_ENTREGA_ESPERANDO_AL_CLIENTE:"Entrega · esperando al cliente",
  DELIVERY_ENTREGA_EN_DEVOLUCION:"Entrega · en devolucion",
  DELIVERY_ENTREGA_DEVOLUCION_EN_COMERCIO:"Entrega · devolucion en comercio",
  DELIVERY_ENTREGA_ENTREGADO:"Entrega · entregado",
  DELIVERY_ENTREGA_CANCELADA:"Entrega · cancelada",
  DELIVERY_ENTREGA_CONVERTIDA_A_RETIRO:"Entrega · convertida a retiro",
  DELIVERY_ENTREGA_DEVOLUCION_CONFIRMADA:"Entrega · devolucion confirmada",
  DELIVERY_ENTREGA_DEVOLUCION_CON_PROBLEMA:"Entrega · devolucion con problema",
  DELIVERY_ENTREGA_DEVUELTO:"Entrega · devuelto",
  DELIVERY_ENTREGA_PENDIENTE:"Entrega · pendiente",
  DELIVERY_ENTREGA_SIN_REPARTIDOR:"Entrega · sin repartidor",
  DELIVERY_ENTREGA_BLOQUEADA_CODIGO_LLEGADA:"Entrega · bloqueada codigo llegada",
  DELIVERY_ENTREGA_BLOQUEADA_CODIGO_RETIRO:"Entrega · bloqueada codigo retiro",
  DELIVERY_ENTREGA_BLOQUEADA_CODIGO_FINAL:"Entrega · bloqueada codigo final",
  DELIVERY_ENTREGA_BLOQUEADA_CODIGO_DEVOLUCION:"Entrega · bloqueada codigo devolucion",
  DELIVERY_LLEGADA_EXTENDIDA:"Delivery · llegada extendida",
  DELIVERY_INCIDENCIA_REPORTADA:"Delivery · incidencia reportada",
  ...acciones,...accionesConsorcio,ACCESO_CONFIRMADO:"Inicio de sesión confirmado",SESIONES_REVOCADAS:"Cierre de todas las sesiones",
  USUARIO_NOMBRE_MODIFICADO:"Nombre de perfil modificado",USUARIO_EMAIL_MODIFICADO:"Correo de cuenta modificado",
  USUARIO_AVATAR_MODIFICADO:"Foto de perfil modificada",USUARIO_AVATAR_ELIMINADO:"Foto de perfil eliminada"};
const objetos:Record<string,string>={AUDITORIA:"Evento de auditoría",VENTA_PRESENCIAL:"Venta presencial",PEDIDO:"Pedido",ENTREGA:"Entrega",COMERCIO:"Comercio",PRODUCTO:"Producto",REPARTIDOR:"Repartidor",USUARIO:"Usuario",CONSORCIO:"Consorcio",GASTO:"Gasto",EXPENSA:"Expensa",INGRESO:"Movimiento",COMPROBANTE:"Comprobante",RECARGO:"Recargo",INVITACION:"Invitación",MEMBRESIA:"Membresía",LIQUIDACION:"Liquidación",DOCUMENTO:"Documento",PROPUESTA:"Propuesta",PROYECTO:"Proyecto comunitario",ZONA:"Zona",RECLAMO:"Reclamo",INCIDENCIA:"Incidencia",SOLICITUD_LEGAL:"Solicitud legal"};

export default function AuditoriaAdminPage({local=false}:{local?:boolean}){
  const {id}=useParams();
  const consorcioLocal=Number(id);
  const [params]=useSearchParams();
  const initialId=(key:string)=>{const v=params.get(key)??"";return /^\d+$/.test(v)&&Number(v)>0&&Number(v)<=2147483647?v:""};
  const opciones=local?accionesConsorcio:accionesGlobales;
  const [exportando,setExportando]=useState(false);
  const [exportError,setExportError]=useState("");
  const [tipoInput,setTipoInput]=useState("");
  const [objetoInput,setObjetoInput]=useState("");
  const [actorInput,setActorInput]=useState(()=>local?"":initialId("actor_id"));
  const [consorcioInput,setConsorcioInput]=useState(()=>local?"":initialId("consorcio_id"));
  const [filtro,setFiltro]=useState<{actor?:number;consorcio?:number;objetoTipo?:string;objetoId?:number}>(()=>local?{}:{actor:Number(initialId("actor_id"))||undefined,consorcio:Number(initialId("consorcio_id"))||undefined});
  const [filtroError,setFiltroError]=useState("");
  const [accion,setAccion]=useState("");
  const [rolEvento,setRolEvento]=useState("");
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
    if(local&&(!Number.isSafeInteger(consorcioLocal)||consorcioLocal<=0)){setError("Consorcio inválido.");setCargando(false);return;}
    obtenerAuditoria(accion,cursor,ctrl.signal,{...filtro,local,rolEvento,consorcio:local?consorcioLocal:filtro.consorcio}).then(r=>{
      if(!ctrl.signal.aborted){setItems(r.items);setSiguiente(r.siguiente);}
    }).catch(e=>{if(!ctrl.signal.aborted)setError(e instanceof Error?e.message:"No pudimos cargar la auditoría.");})
      .finally(()=>{if(!ctrl.signal.aborted)setCargando(false);});
    return()=>ctrl.abort();
  },[accion,cursor,revision,filtro,local,consorcioLocal,rolEvento]);
  return <div className="platform-control"><PageContainer className="platform-container">
    {local?<header className="audit-local-header"><Link to={`/consorcios/${id}`} className="platform-refresh"><ChevronLeft size={18}/> Volver al consorcio</Link><h1>Historial de operaciones</h1><p>Actividad del consorcio #{id}</p></header>:<OwnerHeader titulo="Seguridad y auditoría" descripcion="Accesos confirmados y operaciones sensibles de la plataforma." actual="auditoria"/>}
    {!local&&<><SentinelSecurityPanel/><GuardianPerformancePanel/></>}
    <section className="platform-panel audit-panel">
      <div className="audit-heading"><ShieldCheck size={26}/><div><h2>Registro de operaciones</h2><p>Consultá quién realizó una operación, cuándo y sobre qué registro.</p></div></div><details className="audit-scope"><summary>Qué registra la auditoría <ChevronDown size={16}/></summary><p>Eventos registrados desde la incorporación de cada función. Incluye accesos confirmados y consultas de solicitudes legales para Super Admin; no incluye intentos de acceso fallidos individualizados ni un historial retroactivo.</p></details>
      <div className="audit-controls">
        <label>Filtrar por acción<select value={accion} onChange={e=>{setAccion(e.target.value);setCursores([null]);setCargando(true);}}>
          <option value="">Todas las acciones</option>{Object.entries(opciones).map(([id,label])=><option key={id} value={id}>{label}</option>)}
        </select></label>
        {!local&&<label>Rol global al registrar<select value={rolEvento} onChange={e=>{setRolEvento(e.target.value);setCursores([null]);setCargando(true);}}>
          <option value="">Todos los roles</option><option value="USUARIO">Usuario</option><option value="SUPER_ADMIN">Super Admin</option><option value="SIN_REGISTRO">Sin rol registrado</option>
        </select></label>}
        <button className="platform-refresh" disabled={cargando} onClick={()=>{setCursores([null]);setRevision(x=>x+1);setCargando(true);}}><RefreshCw size={18}/> Actualizar</button>
      </div>
      <form className="audit-filters" onSubmit={e=>{e.preventDefault();const valido=(v:string)=>v===""||(/^\d+$/.test(v)&&Number.isSafeInteger(Number(v))&&Number(v)>0&&Number(v)<=2147483647);if(!valido(actorInput)||!valido(consorcioInput)||!valido(objetoInput)||(objetoInput&&!tipoInput)){setFiltroError("Ingresá identificadores numéricos válidos.");return;}setFiltroError("");setFiltro({actor:actorInput?Number(actorInput):undefined,consorcio:consorcioInput?Number(consorcioInput):undefined,objetoTipo:tipoInput||undefined,objetoId:objetoInput?Number(objetoInput):undefined});setCursores([null]);}}>
        <label>ID de usuario<input inputMode="numeric" value={actorInput} onChange={e=>setActorInput(e.target.value)} placeholder="Todos"/></label>
        {!local&&<label>ID de consorcio<input inputMode="numeric" value={consorcioInput} onChange={e=>setConsorcioInput(e.target.value)} placeholder="Todos"/></label>}
        {!local&&<><label>Tipo de registro<select value={tipoInput} onChange={e=>{setTipoInput(e.target.value);setObjetoInput("");}}><option value="">Todos</option>{Object.entries(objetos).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
        <label>ID del registro<input inputMode="numeric" disabled={!tipoInput} value={objetoInput} onChange={e=>setObjetoInput(e.target.value)} placeholder="Todos"/></label></>}
        <button className="platform-refresh" type="submit" disabled={cargando}>Aplicar filtros</button>
        <button className="platform-refresh" type="button" disabled={cargando} onClick={()=>{setActorInput("");setConsorcioInput("");setTipoInput("");setObjetoInput("");setFiltro({});setFiltroError("");setCursores([null]);setAccion("");setRolEvento("");}}>Limpiar</button>
      </form>
      {!local&&<div className="audit-export"><button className="platform-refresh" disabled={cargando||exportando||!items.length} onClick={async()=>{setExportando(true);setExportError("");try{const r=await exportarAuditoria(items.map(e=>e.id));const url=URL.createObjectURL(new Blob([JSON.stringify(r,null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download="auralovi-auditoria.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(e){setExportError(e instanceof Error?e.message:"No se pudo exportar.");}finally{setExportando(false);}}}>{exportando?"Exportando…":"Exportar esta página (JSON)"}</button><small>Incluye huella SHA-256 del contenido, no firma digital.</small>{exportError&&<p role="alert">{exportError}</p>}</div>}
      {filtroError&&<p role="alert">{filtroError}</p>}
      {cargando?<p role="status">Consultando historial…</p>:error?<p role="alert">{error}</p>:items.length===0?<p role="status">No hay operaciones registradas para este filtro.</p>:
        <ul className="audit-events">{items.map(e=>{
          const categoria=adminAuditCategory(e.accion);
          const Icon={legal:ShieldCheck,community:Building2,delivery:Bike,commerce:Store,support:Headphones,finance:CreditCard,platform:Activity,orders:Activity}[categoria.theme];
          return <li key={e.id} data-admin-theme={categoria.theme}>
            <div className="audit-event-info"><span className="audit-event-kind"><Icon size={15}/>{categoria.label}</span><strong>{opciones[e.accion]??e.accion}</strong>
              <div className="audit-event-meta"><time dateTime={e.creado_en}><Clock3 size={14}/>{fecha(e.creado_en)}</time><span>Evento #{e.id}</span></div>
              {!(e.objeto_tipo==="USUARIO"&&e.objeto_id===e.actor_id)&&<span>Registro: {objetos[e.objeto_tipo]??e.objeto_tipo} #{e.objeto_id}</span>}
            </div>
            <div className="audit-identity" data-admin-theme="platform"><span className="audit-actor-icon">{e.actor_rol_global_evento==="SUPER_ADMIN"&&!local?<ShieldCheck size={19}/>:<UserRound size={19}/>}</span><div>
              <small>Cuenta responsable</small>
              {local?<strong>Usuario #{e.actor_id}</strong>:<><Link to={`/admin/gestion/usuarios?registro_id=${e.actor_id}`}>{e.actor_nombre_actual||`Usuario #${e.actor_id}`}</Link><small>Cuenta #{e.actor_id} · Nombre actual</small></>}
              <div className="audit-role-history">
                <small>Roles observados al registrar</small>
                {!local&&<span className="audit-role-chip" data-tone={e.actor_rol_global_evento==="SUPER_ADMIN"?"privileged":e.actor_rol_global_evento?"known":"unknown"}>{e.actor_rol_global_evento==="SUPER_ADMIN"?<ShieldCheck size={14}/>:<UserRound size={14}/>} {e.actor_rol_global_evento==="SUPER_ADMIN"?"Super Admin":e.actor_rol_global_evento==="USUARIO"?"Usuario":"Rol global sin registro"}</span>}
                {e.consorcio_id!==null&&<span className="audit-role-chip" data-tone={e.actor_rol_consorcio_evento?"community":"unknown"}><Building2 size={14}/> {e.actor_rol_consorcio_evento==="ADMINISTRADOR"?"Consorcio · Administrador":e.actor_rol_consorcio_evento==="MIEMBRO"?"Consorcio · Miembro":"Rol de consorcio sin registro"}</span>}
              </div>
              {!local&&e.actor_rol_global_actual&&<small>Rol actual: {e.actor_rol_global_actual==="SUPER_ADMIN"?"Super Admin":etiqueta(e.actor_rol_global_actual)}</small>}
              {!local&&e.consorcio_id!==null&&<Link className="audit-consortium-link" to={`/admin/gestion/consorcios?registro_id=${e.consorcio_id}`}><Building2 size={15}/> Consorcio #{e.consorcio_id}</Link>}
            </div></div>
          </li>
        })}</ul>}
      <div className="audit-pagination">
        <button className="platform-refresh" disabled={cargando||cursores.length===1} onClick={()=>{setCursores(c=>c.slice(0,-1));setCargando(true);}}><ChevronLeft size={18}/> Anterior</button>
        <span>Página {cursores.length}</span>
        <button className="platform-refresh" disabled={cargando||siguiente===null} onClick={()=>{if(siguiente!==null){setCursores(c=>[...c,siguiente]);setCargando(true);}}}>Siguiente <ChevronRight size={18}/></button>
      </div>
      <small>Horario de Argentina. {!local&&"El nombre corresponde a la cuenta actual. Los roles observados al registrar se conservan separados del rol actual. "}Los eventos anteriores pueden no tener roles históricos. Registro de solo lectura; no incluye credenciales, archivos, códigos de entrega ni contenido privado.</small>
    </section>
  </PageContainer></div>;
}

