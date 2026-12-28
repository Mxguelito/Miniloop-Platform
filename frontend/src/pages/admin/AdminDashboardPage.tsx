import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { RefreshCw, Activity, Wallet, Store, ChartNoAxesColumn, Bike, ArrowRight } from "lucide-react";
import PageContainer from "../../components/ui/PageContainer";
import PedidosBoxplotChart from "./PedidosBoxplotChart";
import PedidosFrecuenciasChart from "./PedidosFrecuenciasChart";
import ProductosParetoChart from "./ProductosParetoChart";
import PedidosEvolucionChart from "./PedidosEvolucionChart";
import { obtenerEstadisticasImportes, obtenerPedidosPorDia,
 obtenerPedidosBoxplot, obtenerPedidosFrecuencias, obtenerProductosVentas } from "../../services/api/analytics";
import { obtenerResumenPeriodo, type ResumenPeriodo } from "../../services/api/control-plataforma";
import { OwnerHeader, Metrics, EstadoBars, dinero, mesActual, numero } from "./PlatformShared";
import "../../styles/components/control-plataforma.css";
import "../../styles/components/admin-analytics.css";
import { porcentajeSobreTotal } from "../../utils/periodoAdmin";

const consultas={periodo:obtenerResumenPeriodo, importes:obtenerEstadisticasImportes,
 evolucion:obtenerPedidosPorDia, caja:obtenerPedidosBoxplot, frecuencias:obtenerPedidosFrecuencias, productos:obtenerProductosVentas};
type Datos={ [K in keyof typeof consultas]?:Awaited<ReturnType<typeof consultas[K]>> };
type Clave=keyof Datos;
const medida=(v:number|null,monetaria=true)=>v==null?"Sin datos":monetaria?dinero(v):v.toLocaleString("es-AR",{maximumFractionDigits:2});
function importePeriodo(d:ResumenPeriodo){
 return [
  {label:"Pedidos creados",value:numero(d.pedidos)},
  {label:"Entregados",value:numero(d.entregados),detail:d.pedidos?`${porcentajeSobreTotal(d.entregados,d.pedidos)} de los creados`:"Sin pedidos"},
  {label:"Cancelados",value:numero(d.cancelados),detail:d.pedidos?`${porcentajeSobreTotal(d.cancelados,d.pedidos)} de los creados`:"Sin pedidos"},
  {label:"Ticket de pedidos entregados",value:d.ticket_entregado!==null?dinero(d.ticket_entregado):"Sin datos"},
 ];
}
export default function AdminDashboardPage(){
 const [mes,setMes]=useState(mesActual),[revision,setRevision]=useState(0),[datos,setDatos]=useState<Datos>({}),[errores,setErrores]=useState<Partial<Record<Clave,string>>>({}),[cargando,setCargando]=useState(true);
 useEffect(()=>{
  const ctrl=new AbortController();setDatos({});setErrores({});setCargando(true);
  const tareas=Object.entries(consultas).map(async ([k,fn])=>{
    try{const r=await fn(mes,ctrl.signal); if(!ctrl.signal.aborted)setDatos(d=>({...d,[k]:r}));}
    catch(e){if(!ctrl.signal.aborted)setErrores(v=>({...v,[k]:e instanceof Error?e.message:"No pudimos cargar esta sección."}));}
  });
  Promise.all(tareas).finally(()=>{if(!ctrl.signal.aborted)setCargando(false);});
  return()=>ctrl.abort();
 },[mes,revision]);
 const panelError=(k:Clave)=>errores[k]?<p className="platform-error" role="alert">{errores[k]}</p>:<p role="status">Consultando datos…</p>;
 const p=datos.periodo, i=datos.importes, e=datos.evolucion, v=datos.productos;

 return <div className="platform-control admin-analytics"><PageContainer className="platform-container">
  <OwnerHeader titulo="Inteligencia de negocio" descripcion="Actividad, distribución de importes, demanda y suscripciones por mes." actual="estadisticas"/>
  <section className="platform-panel owner-filters analysis-filters">
   <label>Mes de análisis<input type="month" min="2000-01" max="2099-12" value={mes} onChange={x=>{if(x.target.value)setMes(x.target.value);}}/></label>
   <button className="platform-refresh" disabled={cargando} onClick={()=>setRevision(x=>x+1)}><RefreshCw size={18}/> Actualizar análisis</button>
   <small>Horario Argentina. Los pedidos se agrupan por fecha de creación y estado actual; los cobros por aprobación. No es una reconstrucción histórica de estados.</small>
  </section>
  <nav className="owner-nav" aria-label="Secciones de análisis">{[["actividad","Actividad"],["economia","Economía"],["demanda","Demanda"],["importes","Distribuciones"],["delivery","Delivery"]].map(([id,l])=><a key={id} href={`#${id}`}>{l}</a>)}</nav>
  <section id="actividad" className="platform-panel analysis-section"><h2><Activity size={23}/>Actividad comercial</h2>
   {p?<><Metrics items={importePeriodo(p)}/><EstadoBars items={Object.entries(p.estados_pedidos).map(([estado,cantidad])=>({estado,cantidad}))}/><Link className="platform-link" to={`/admin/gestion/pedidos?mes=${mes}`}>Consultar pedidos <ArrowRight size={18}/></Link></>:panelError("periodo")}
   {e?<PedidosEvolucionChart datos={e} key={mes}/>:panelError("evolucion")}
  </section>
  <section id="economia" className="platform-panel analysis-section"><h2><Wallet size={23}/>Economía: fondos separados</h2>
   {p?<div className="platform-two"><div className="owner-finance"><h3>MiniLoop · Cobros de suscripción</h3>{p.cobros.length?p.cobros.map(c=><div key={c.moneda}><strong>{dinero(c.importe,c.moneda)}</strong><small>{c.moneda} · {numero(c.cantidad)} cobros registrados</small></div>):<p>No hay cobros registrados.</p>}<Link to={`/admin/gestion/cobros?mes=${mes}`} className="platform-link">Historial de cobros</Link><small>Brutos, sin conciliación, comisiones, devoluciones ni impuestos.</small></div>
    <div className="owner-finance"><h3>Comercios · Pedidos entregados</h3><strong>{dinero(p.importe_pedidos_entregados)}</strong><small>Importes de pedidos entregados creados en el mes. No ingresos de MiniLoop ni confirmación de pago.</small></div></div>:panelError("periodo")}
   <div className="owner-finance"><h3>Resultado propio de la empresa</h3><p>No calculado: faltan gastos propios, comisiones, impuestos, devoluciones y conciliación. Los fondos de expensas permanecen fuera de este análisis.</p></div>
  </section>
  <section id="demanda" className="platform-panel analysis-section"><h2><Store size={23}/>Demanda y concentración de productos</h2>
   {v?<><Metrics items={[{label:"Productos vendidos",value:numero(v.total_productos)},{label:"Unidades",value:numero(v.total_unidades)},{label:"Importe de ítems",value:dinero(v.total_importe)},{label:"Productos prioritarios (80%)",value:numero(v.cantidad_productos_prioritarios)}]}/>
    <ProductosParetoChart datos={v} key={mes}/></>:panelError("productos")}
  </section>
  <section id="importes" className="platform-panel analysis-section"><h2><ChartNoAxesColumn size={23}/>Distribución de importes de pedidos</h2><p>Todos los pedidos creados en el mes, incluso pendientes y cancelados. No representa ventas cobradas.</p>
   {i?<><Metrics items={[{label:"Observaciones",value:numero(i.cantidad)},{label:"Media",value:medida(i.media)},{label:"Mediana",value:medida(i.mediana)},{label:"Desviación estándar poblacional",value:medida(i.desviacion_estandar)},{label:"Mínimo",value:medida(i.minimo)},{label:"Máximo",value:medida(i.maximo)},{label:"Primer cuartil (Q1)",value:medida(i.q1)},{label:"Tercer cuartil (Q3)",value:medida(i.q3)},{label:"Rango",value:medida(i.rango)},{label:"Rango intercuartílico",value:medida(i.rango_intercuartilico)},{label:"Coef. de variación",value:i.coeficiente_variacion==null?"Sin datos":medida(i.coeficiente_variacion,false)+"%"}]}/><small>Las medidas describen los registros; no prueban causas ni pronostican demanda.</small></>:panelError("importes")}
   {datos.caja?<details className="owner-detail"><summary>Diagrama de caja y valores atípicos ({datos.caja.atipicos.length})</summary><div className="analysis-module analysis-legacy"><PedidosBoxplotChart datos={datos.caja} key={mes}/></div></details>:panelError("caja")}
   {datos.frecuencias?<details className="owner-detail"><summary>Histograma y tabla de frecuencias ({datos.frecuencias.numero_intervalos} intervalos)</summary><div className="analysis-module analysis-legacy"><PedidosFrecuenciasChart datos={datos.frecuencias}/></div></details>:panelError("frecuencias")}
  </section>
  <section id="delivery" className="platform-panel analysis-section"><h2><Bike size={23}/>Operación de delivery</h2>{p?<><Metrics items={[{label:"Entregas creadas",value:numero(Object.values(p.estados_entregas).reduce((a,b)=>a+b,0))},{label:"Incidencias creadas",value:numero(p.incidencias_creadas)}]}/><EstadoBars items={Object.entries(p.estados_entregas).map(([estado,cantidad])=>({estado,cantidad}))}/><Link className="platform-link" to={`/admin/gestion/entregas?mes=${mes}`}>Consultar entregas <ArrowRight size={18}/></Link><Link className="platform-link" to="/admin/delivery">Gestionar incidencias</Link></>:panelError("periodo")}</section>
 </PageContainer></div>;
}
