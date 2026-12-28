import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Search, ChevronLeft, ChevronRight, RefreshCw, ShieldCheck, Building2, Store, Bike, UserRound, Users, House, CreditCard, History, MapPin } from "lucide-react";
import PageContainer from "../../components/ui/PageContainer";
import { obtenerDirectorio, type Area, type Directorio, type Registro } from "../../services/api/control-plataforma";
import { areas, OwnerHeader, EstadoBars, dinero, etiqueta, fecha, mesActual, numero } from "./PlatformShared";
import "../../styles/components/control-plataforma.css";
import { adminStatusTone, directoryPage, adminThemeFor, adminExactId } from "../../utils/adminNavigation";
import { mesValido } from "../../utils/periodoAdmin";

const config:Record<Area,{descripcion:string;columnas:[string,string][];mes?:boolean}> = {
 usuarios:{descripcion:"Cuentas registradas y roles globales. No muestra credenciales ni correos.",columnas:[["id","Cuenta"],["nombre","Nombre"],["estado","Estado"],["rol_global","Rol global"]]},
 consorcios:{descripcion:"Organizaciones, unidades, vínculos y suscripciones vigentes. No incluye deudas personales.",columnas:[["id","ID"],["nombre","Consorcio"],["estado","Estado"],["unidades","Unidades"],["vinculos","Vínculos"],["suscripciones_vigentes","Suscripciones vigentes"]]},
 comercios:{descripcion:"Estado comercial actual, cobertura y catálogo. Sin stock: productos activos con existencia cero.",columnas:[["id","ID"],["nombre","Comercio"],["categoria","Categoría"],["estado","Situación"],["zona","Zona"],["productos_activos","Productos activos"],["sin_stock","Sin stock"]]},
 repartidores:{descripcion:"Perfiles registrados, estado de cuenta y disponibilidad declarada. No es ubicación en tiempo real.",columnas:[["id","ID"],["nombre","Repartidor"],["estado","Estado"],["zona","Zona"],["transporte","Transporte"],["disponibilidad","Disponibilidad"]]},
 pedidos:{descripcion:"Pedidos creados en el mes seleccionado, según su estado actual. Los importes pertenecen a la actividad comercial, no a MiniLoop.",mes:true,columnas:[["id","Pedido"],["comercio","Comercio"],["estado","Estado"],["tipo_entrega","Modalidad"],["total","Importe ARS"],["fecha_creacion","Creado"]]},
 entregas:{descripcion:"Entregas creadas en el período, asignación y valores registrados de envío. Sin domicilios ni códigos privados.",mes:true,columnas:[["id","Entrega"],["pedido_id","Pedido"],["estado","Estado"],["zona","Zona"],["estado_registrado","Estado registrado"],["repartidor_id","Repartidor ID"],["fecha_creacion","Creada"],["fecha_entregado","Entregada"],["costo_delivery","Costo envío ARS"],["ganancia_repartidor","Importe repartidor ARS"]]},
 suscripciones:{descripcion:"Contratos de suscripción y vigencia calculada a hoy, no una fotografía histórica. Por vencer: próximos 7 días.",columnas:[["id","Suscripción"],["consorcio","Consorcio"],["plan","Plan"],["estado","Vigencia"],["estado_registrado","Estado registrado"],["precio_contratado","Precio contratado"],["fecha_inicio","Inicio"],["fecha_vencimiento","Vencimiento"],["renovacion_automatica","Renovación automática"]]},
 cobros:{descripcion:"Registro bruto de cobros de suscripción por fecha de aprobación. No es saldo bancario, ganancia neta ni cobro de expensas.",mes:true,columnas:[["id","Cobro"],["consorcio","Consorcio"],["suscripcion_id","Suscripción"],["monto","Importe"],["fecha_aprobacion","Aprobación"]]},
};
function valor(r:Registro,k:string){
 const v=r[k]; if(v==null)return k==="repartidor_id"?"Sin asignar":"—";
 if(k.startsWith("fecha_"))return fecha(String(v));
 if(["monto","precio_contratado","total","costo_delivery","ganancia_repartidor"].includes(k))return dinero(String(v),String(r.moneda??"ARS"));
 if(typeof v==="boolean")return v?"Sí":"No";
 if(["estado","estado_registrado","rol_global","disponibilidad","tipo_entrega","transporte"].includes(k))return etiqueta(String(v));
 return typeof v==="number"?numero(v):v;
}
const encabezado:Record<Area,{field?:string;singular:string;primary:string[]}> = {
 usuarios:{field:"nombre",singular:"Usuario",primary:["rol_global"]},
 consorcios:{field:"nombre",singular:"Consorcio",primary:["unidades","vinculos","suscripciones_vigentes"]},
 comercios:{field:"nombre",singular:"Comercio",primary:["categoria","zona","productos_activos"]},
 repartidores:{field:"nombre",singular:"Repartidor",primary:["zona","transporte","disponibilidad"]},
 pedidos:{singular:"Pedido",primary:["comercio","total","tipo_entrega"]},
 entregas:{singular:"Entrega",primary:["pedido_id","zona","repartidor_id"]},
 suscripciones:{field:"consorcio",singular:"Suscripción",primary:["plan","precio_contratado","fecha_vencimiento"]},
 cobros:{field:"consorcio",singular:"Cobro",primary:["monto","fecha_aprobacion","suscripcion_id"]},
};
function Roles({r}:{r:Registro}){
 const disponibles=r.roles_consorcio!==undefined&&r.roles_comercio!==undefined&&r.perfil_repartidor!==undefined;
 return <div className="admin-role-list">
  <span className="admin-role" data-admin-theme="platform">{r.rol_global==="SUPER_ADMIN"?<ShieldCheck size={15}/>:<UserRound size={15}/>} {r.rol_global==="SUPER_ADMIN"?"Super Admin":etiqueta(String(r.rol_global??"Sin rol registrado"))}</span>
  {r.roles_consorcio&&<span className="admin-role" data-admin-theme="community"><Building2 size={15}/> Consorcio · {String(r.roles_consorcio).split(", ").map(etiqueta).join(", ")}</span>}
  {r.roles_comercio&&<span className="admin-role" data-admin-theme="commerce"><Store size={15}/> Comercio · {String(r.roles_comercio).split(", ").map(etiqueta).join(", ")}</span>}
  {r.perfil_repartidor===true&&<span className="admin-role" data-admin-theme="delivery"><Bike size={15}/> Repartidor</span>}
  {!disponibles&&<small>Vínculos no informados por el servidor.</small>}
  {disponibles&&r.rol_global==="USUARIO"&&!r.roles_consorcio&&!r.roles_comercio&&!r.perfil_repartidor&&<small>Sin otros vínculos registrados.</small>}
 </div>;
}
function ConsorcioCard({r}:{r:Registro}){
 const adminDisponible=typeof r.administradores_vinculados==="number";
 const tienePlan=typeof r.suscripcion_id==="number"&&typeof r.plan_vigente==="string";
 const vigente=r.suscripciones_vigentes;
 const tono=tienePlan?adminStatusTone(String(r.vigencia_plan)):typeof vigente==="number"&&vigente>0?"success":"neutral";
 const resumen=tienePlan?String(r.plan_vigente):vigente===0?"Sin suscripción vigente":typeof vigente==="number"?numero(vigente)+" suscripciones vigentes":"Suscripción no informada";
 const metricas=[{label:"Unidades",value:r.unidades,Icon:House},{label:"Vínculos",value:r.vinculos,Icon:Users},{label:adminDisponible?"Administradores vinculados":"Suscripciones vigentes",value:adminDisponible?r.administradores_vinculados:vigente,Icon:adminDisponible?ShieldCheck:CreditCard}];
 const planContenido=<><CreditCard size={21}/><div><small>Suscripción del servicio</small><strong>{resumen}</strong>{tienePlan&&<><span className="owner-state" data-tone={tono}>{r.vigencia_plan==="POR_VENCER"?"Vence pronto":r.vigencia_plan==="VIGENTE"?"Vigente":"Vigencia no informada"}</span>{r.fecha_vencimiento_plan&&<small>Vence: {new Date(String(r.fecha_vencimiento_plan)).toLocaleDateString("es-AR",{timeZone:"America/Argentina/Buenos_Aires"})}</small>}<small>Ver suscripción</small></>}</div>{tienePlan&&<ChevronRight size={17}/>}</>;
 return <article className="admin-record admin-consortium-record" data-admin-theme="community">
  <div className="admin-record-heading"><div className="admin-record-icon"><Building2 size={24}/></div><div className="admin-record-name"><strong>{r.nombre??"Consorcio"}</strong><small>Consorcio #{r.id}</small></div><span className="owner-state" data-tone={adminStatusTone(String(r.estado))}>{r.estado==="PENDIENTE_PAGO"?"Pago pendiente":valor(r,"estado")}</span></div>
  {r.zona_id!==undefined&&<div className="admin-consortium-zone"><MapPin size={18}/><div><small>Zona comercial</small><strong>{r.zona??"Sin zona vinculada"}</strong>{r.zona_estado&&r.zona_estado!=="ACTIVA"&&<small>Zona inactiva</small>}{!r.zona_id&&<small>El administrador del consorcio puede elegirla desde Comercios de mi comunidad.</small>}</div></div>}
  <dl className="admin-consortium-metrics">{metricas.map(({label,value,Icon})=><div key={label}><Icon aria-hidden="true"/><dt>{label}</dt><dd>{typeof value==="number"?numero(value):"—"}</dd></div>)}</dl>
  {tienePlan?<Link className="admin-consortium-plan" data-tone={tono} to={`/admin/gestion/suscripciones?registro_id=${r.suscripcion_id}`} aria-label={`Ver suscripción #${r.suscripcion_id} de ${r.nombre}`}>{planContenido}</Link>:<div className="admin-consortium-plan" data-tone={tono}>{planContenido}</div>}
  <Link className="admin-record-audit" to={`/admin/auditoria?consorcio_id=${r.id}`}><History size={17}/> Ver historial <ChevronRight size={15}/></Link>
 </article>;
}
function RegistroCard({r,area}:{r:Registro;area:Area}){
 if(area==="consorcios")return <ConsorcioCard r={r}/>;
 const meta=encabezado[area], Icon=areas.find(a=>a.id===area)!.icono;
 const nombre=meta.field&&r[meta.field]!=null?String(r[meta.field]):meta.singular+" #"+r.id;
 const primary=config[area].columnas.filter(([k])=>meta.primary.includes(k)&&k!=="rol_global");
 const extra=config[area].columnas.filter(([k])=>!["id","estado","rol_global",meta.field,...meta.primary].includes(k));
 return <article className="admin-record" data-admin-theme={adminThemeFor(area)}>
  <div className="admin-record-heading"><div className="admin-record-icon"><Icon size={21}/></div><div className="admin-record-name"><strong>{nombre}</strong><small>{meta.singular} #{r.id}</small></div>
   {r.estado!=null&&<span className="owner-state" data-tone={adminStatusTone(String(r.estado))}>{valor(r,"estado")}</span>}</div>
  {area==="usuarios"&&<Roles r={r}/>}
  {primary.length>0&&<dl className="admin-record-facts">{primary.map(([k,l])=><div key={k}><dt>{l}</dt><dd>{valor(r,k)}</dd></div>)}</dl>}
  {extra.length>0&&<details className="admin-record-details"><summary>Más información</summary><dl className="admin-record-facts">{extra.map(([k,l])=><div key={k}><dt>{l}</dt><dd>{valor(r,k)}</dd></div>)}</dl></details>}
  {area==="usuarios"&&<Link className="admin-record-audit" to={`/admin/auditoria?actor_id=${r.id}`}>Ver historial <ChevronRight size={15}/></Link>}
 </article>;
}
function DirectorioVista({area}:{area:Area}){
 const c=config[area], titulo=areas.find(x=>x.id===area)!.titulo;
 const [params,setParams]=useSearchParams();
 const zonaId=area==="consorcios"?adminExactId("#"+(params.get("zona_id")??"")):undefined;
 const sinZona=area==="consorcios"&&params.get("sin_zona_activa")==="true"&&!zonaId;
 const registroId=adminExactId("#"+(params.get("registro_id")??""));
 const [perfil,setPerfil]=useState(""),[perfilAplicado,setPerfilAplicado]=useState("");
 const [historico,setHistorico]=useState(params.get("mes")==="todo");
 const [mes,setMes]=useState(()=>mesValido(params.get("mes"))?params.get("mes")!:mesActual()),[q,setQ]=useState(""),[busqueda,setBusqueda]=useState(""),[estado,setEstado]=useState(params.get("estado")??""),[pagina,setPagina]=useState(1),[revision,setRevision]=useState(0);
 const [salto,setSalto]=useState("");
 const [datos,setDatos]=useState<Directorio|null>(null),[error,setError]=useState(""),[cargando,setCargando]=useState(true);
 useEffect(()=>{
   const ctrl=new AbortController();setCargando(true);setDatos(null);setError("");
   obtenerDirectorio(area,{mes:c.mes&&!historico?mes:undefined,estado,q:adminExactId(busqueda)?"":busqueda,pagina,registro_id:registroId??adminExactId(busqueda),perfil:perfilAplicado||undefined,zona_id:zonaId,sin_zona_activa:sinZona},ctrl.signal)
    .then(r=>{if(!ctrl.signal.aborted)setDatos(r);}).catch(e=>{if(!ctrl.signal.aborted)setError(e.message);})
    .finally(()=>{if(!ctrl.signal.aborted)setCargando(false);});
   return ()=>ctrl.abort();
 },[area,c.mes,mes,historico,estado,busqueda,pagina,revision,registroId,perfilAplicado,zonaId,sinZona]);
 return <div className="platform-control"><PageContainer className="platform-container">
  <OwnerHeader titulo={titulo} descripcion={c.descripcion} actual={area}/>
  {area==="entregas"&&<Link className="platform-link" to="/admin/delivery">Gestionar incidencias de entrega</Link>}
  {area==="comercios"&&<Link className="platform-link" to="/admin/zonas">Gestionar zonas comerciales</Link>}
  <section className="platform-panel">
   {(zonaId||sinZona)&&<div className="platform-zone-warning"><MapPin size={20}/><span><strong>{sinZona?"Sin zona activa":datos?.registros[0]?.zona??`Zona #${zonaId}`}</strong><small>Filtro de cobertura comercial</small></span><button className="platform-refresh" onClick={()=>{const nuevo=new URLSearchParams(params);nuevo.delete("zona_id");nuevo.delete("sin_zona_activa");setParams(nuevo);setPagina(1);}}>Quitar zona</button></div>}
   {registroId&&<div className="platform-panel-title"><span>Registro exacto #{registroId}</span><button className="platform-refresh" onClick={()=>{const nuevo=new URLSearchParams(params);nuevo.delete("registro_id");setParams(nuevo);setPagina(1)}}>Ver todos los registros</button></div>}
   <form className="owner-filters admin-directory-filters" onSubmit={e=>{e.preventDefault();setBusqueda(q.trim());setPerfilAplicado(perfil);setPagina(1);setSalto("");}}>
     {c.mes&&<label className="owner-check"><input type="checkbox" checked={historico} onChange={e=>{setHistorico(e.target.checked);setPagina(1);setEstado("");}}/> Todo el historial</label>}
     {c.mes&&!historico&&<label>Mes de consulta<input type="month" min="2000-01" max="2099-12" value={mes} onChange={e=>{if(e.target.value){setMes(e.target.value);setPagina(1);setEstado("");}}}/></label>}
     <label className="owner-search">Buscar por nombre o #ID exacto<input value={q} maxLength={100} placeholder="Ej. nombre o #123" onChange={e=>setQ(e.target.value)}/></label>
     {area==="usuarios"&&<label>Perfil vinculado<select value={perfil} onChange={e=>setPerfil(e.target.value)}><option value="">Todos los perfiles</option><option value="SUPER_ADMIN">Super Admin</option><option value="CONSORCIO">Consorcio</option><option value="COMERCIO">Comercio</option><option value="DELIVERY">Delivery</option><option value="SIN_VINCULOS">Sin vínculos</option></select></label>}
     <div className="admin-filter-actions"><button type="submit"><Search size={17}/> Buscar</button>
     {(q||busqueda||estado||perfil||perfilAplicado)&&<button type="button" onClick={()=>{setQ("");setBusqueda("");setEstado("");setPerfil("");setPerfilAplicado("");setPagina(1);setSalto("");}}>Limpiar filtros</button>}
     <button type="button" onClick={()=>setRevision(x=>x+1)} disabled={cargando}><RefreshCw size={17}/> Actualizar</button></div>
   </form>
   {error&&<p role="alert" className="platform-error">{error}</p>}
   {cargando&&<p role="status">Cargando registros…</p>}
   {datos&&<>
    {datos.estados.length>0&&<div className="owner-status-filters" aria-label="Filtrar por estado"><button aria-pressed={!estado} onClick={()=>{setEstado("");setPagina(1);}}>Todos</button>{datos.estados.map(e=><button key={e.estado} aria-pressed={estado===e.estado} onClick={()=>{setEstado(e.estado);setPagina(1);}}>{etiqueta(e.estado)} · {numero(e.cantidad)}</button>)}</div>}
    {estado&&datos.estados.length===0&&<button className="platform-refresh" onClick={()=>{setEstado("");setPagina(1);}}>Quitar filtro</button>}
    <div className="platform-panel-title"><h2>{titulo}</h2><span>{numero(datos.total)} resultados</span></div>
    {datos.registros.length?<div className="admin-record-list">{datos.registros.map(r=><RegistroCard key={String(r.id)} r={r} area={area}/>)}</div>:<p role="status">No hay registros con estos filtros.</p>}
    {datos.registros.length>0&&<small>Mostrando {numero((pagina-1)*datos.limite+1)}–{numero((pagina-1)*datos.limite+datos.registros.length)} de {numero(datos.total)}</small>}
    {(datos.total>datos.limite||pagina>1)&&<div className="owner-pages"><button disabled={pagina<=1} onClick={()=>setPagina(p=>p-1)}><ChevronLeft size={18}/> Anterior</button><span>Página {pagina} de {Math.max(1,Math.ceil(datos.total/datos.limite))}</span><button disabled={pagina>=100000||pagina*datos.limite>=datos.total} onClick={()=>setPagina(p=>p+1)}>Siguiente <ChevronRight size={18}/></button></div>}
    {datos.total>datos.limite&&<form className="owner-filters admin-page-jump" onSubmit={e=>{e.preventDefault();const p=directoryPage(salto,datos.total,datos.limite);if(p!==null){setPagina(p);setSalto("");}}}>
      <label>Ir a página<input type="number" min={1} max={Math.min(100000,Math.ceil(datos.total/datos.limite))} step={1} value={salto} onChange={e=>setSalto(e.target.value)} placeholder={String(pagina)}/></label><button type="submit" disabled={directoryPage(salto,datos.total,datos.limite)===null}>Ir</button>
    </form>}
   </>}
  </section>
  {datos&&datos.estados.length>0&&<section className="platform-panel"><h2>Distribución por estado</h2><p>Todos los resultados de la búsqueda, antes de aplicar el filtro de estado.</p><EstadoBars items={datos.estados}/></section>}
 </PageContainer></div>;
}
export default function PlatformDirectoryPage(){
 const {area}=useParams();
 return area&&Object.prototype.hasOwnProperty.call(config,area)?<DirectorioVista key={area} area={area as Area}/>:<div className="platform-control"><PageContainer><p>Área no disponible.</p><Link to="/admin">Volver al centro de control</Link></PageContainer></div>;
}
