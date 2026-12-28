import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Search, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import PageContainer from "../../components/ui/PageContainer";
import { obtenerDirectorio, type Area, type Directorio, type Registro } from "../../services/api/control-plataforma";
import { areas, OwnerHeader, EstadoBars, dinero, etiqueta, fecha, mesActual, numero } from "./PlatformShared";
import "../../styles/components/control-plataforma.css";
import { adminStatusTone, directoryPage } from "../../utils/adminNavigation";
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
function DirectorioVista({area}:{area:Area}){
 const c=config[area], titulo=areas.find(x=>x.id===area)!.titulo;
 const [params,setParams]=useSearchParams();
 const registroId=Number(params.get("registro_id"))||undefined;
 const [historico,setHistorico]=useState(params.get("mes")==="todo");
 const [mes,setMes]=useState(()=>mesValido(params.get("mes"))?params.get("mes")!:mesActual()),[q,setQ]=useState(""),[busqueda,setBusqueda]=useState(""),[estado,setEstado]=useState(params.get("estado")??""),[pagina,setPagina]=useState(1),[revision,setRevision]=useState(0);
 const [salto,setSalto]=useState("");
 const [datos,setDatos]=useState<Directorio|null>(null),[error,setError]=useState(""),[cargando,setCargando]=useState(true);
 useEffect(()=>{
   const ctrl=new AbortController();setCargando(true);setDatos(null);setError("");
   obtenerDirectorio(area,{mes:c.mes&&!historico?mes:undefined,estado,q:busqueda,pagina,registro_id:registroId},ctrl.signal)
    .then(r=>{if(!ctrl.signal.aborted)setDatos(r);}).catch(e=>{if(!ctrl.signal.aborted)setError(e.message);})
    .finally(()=>{if(!ctrl.signal.aborted)setCargando(false);});
   return ()=>ctrl.abort();
 },[area,c.mes,mes,historico,estado,busqueda,pagina,revision,registroId]);
 return <div className="platform-control"><PageContainer className="platform-container">
  <OwnerHeader titulo={titulo} descripcion={c.descripcion} actual={area}/>
  {area==="entregas"&&<Link className="platform-link" to="/admin/delivery">Gestionar incidencias de entrega</Link>}
  {area==="comercios"&&<Link className="platform-link" to="/admin/zonas">Gestionar zonas comerciales</Link>}
  <section className="platform-panel">
   {registroId&&<div className="platform-panel-title"><span>Registro exacto #{registroId}</span><button className="platform-refresh" onClick={()=>{const nuevo=new URLSearchParams(params);nuevo.delete("registro_id");setParams(nuevo);setPagina(1)}}>Ver todos los registros</button></div>}
   <form className="owner-filters" onSubmit={e=>{e.preventDefault();setBusqueda(q.trim());setPagina(1);setSalto("");}}>
     {c.mes&&<label className="owner-check"><input type="checkbox" checked={historico} onChange={e=>{setHistorico(e.target.checked);setPagina(1);setEstado("");}}/> Todo el historial</label>}
     {c.mes&&!historico&&<label>Mes de consulta<input type="month" min="2000-01" max="2099-12" value={mes} onChange={e=>{if(e.target.value){setMes(e.target.value);setPagina(1);setEstado("");}}}/></label>}
     <label className="owner-search">Buscar por nombre o ID<input value={q} maxLength={100} placeholder="Buscar registro…" onChange={e=>setQ(e.target.value)}/></label>
     {(q||busqueda||estado)&&<button type="button" onClick={()=>{setQ("");setBusqueda("");setEstado("");setPagina(1);setSalto("");}}>Limpiar filtros</button>}
     <button type="submit"><Search size={17}/> Buscar</button>
     <button type="button" onClick={()=>setRevision(x=>x+1)} disabled={cargando}><RefreshCw size={17}/> Actualizar</button>
   </form>
   {error&&<p role="alert" className="platform-error">{error}</p>}
   {cargando&&<p role="status">Cargando registros…</p>}
   {datos&&<>
    {datos.estados.length>0&&<div className="owner-status-filters" aria-label="Filtrar por estado"><button aria-pressed={!estado} onClick={()=>{setEstado("");setPagina(1);}}>Todos</button>{datos.estados.map(e=><button key={e.estado} aria-pressed={estado===e.estado} onClick={()=>{setEstado(e.estado);setPagina(1);}}>{etiqueta(e.estado)} · {numero(e.cantidad)}</button>)}</div>}
    {estado&&datos.estados.length===0&&<button className="platform-refresh" onClick={()=>{setEstado("");setPagina(1);}}>Quitar filtro</button>}
    <div className="platform-panel-title"><h2>Registros</h2><span>{numero(datos.total)} resultados</span></div>
    {datos.registros.length?<div className="owner-table-wrap" tabIndex={0} aria-label={`Tabla de ${titulo}`}><table className="owner-table"><thead><tr>{c.columnas.map(([k,l])=><th key={k} scope="col">{l}</th>)}</tr></thead><tbody>{datos.registros.map(r=><tr key={String(r.id)}>{c.columnas.map(([k,l])=><td key={k} data-label={l}>{k==="estado"?<span className="owner-state" data-tone={adminStatusTone(String(r[k]))}>{valor(r,k)}</span>:valor(r,k)}</td>)}</tr>)}</tbody></table></div>:<p>No hay registros con estos filtros.</p>}
    <div className="owner-pages"><button disabled={pagina<=1} onClick={()=>setPagina(p=>p-1)}><ChevronLeft size={18}/> Anterior</button><span>Página {pagina} de {Math.max(1,Math.ceil(datos.total/datos.limite))}</span><button disabled={pagina>=100000||pagina*datos.limite>=datos.total} onClick={()=>setPagina(p=>p+1)}>Siguiente <ChevronRight size={18}/></button></div>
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
