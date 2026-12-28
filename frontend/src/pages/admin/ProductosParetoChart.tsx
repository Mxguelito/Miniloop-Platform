import { useState } from "react";
import type { ProductosVentas } from "../../services/api/analytics";
import { paretoPriority } from "../../utils/analyticsPresentation";
import { dinero, numero } from "./PlatformShared";
const pct=(v:number)=>v.toLocaleString("es-AR",{maximumFractionDigits:2})+"%";
export default function ProductosParetoChart({datos}: {datos:ProductosVentas}){
 const [modo,setModo]=useState<"unidades"|"importe">("unidades"),[pagina,setPagina]=useState(0);
 const unidades=modo==="unidades", filas=unidades?datos.pareto_unidades:datos.pareto_importes;
 const total=unidades?datos.total_unidades:datos.total_importe;
 const {count:prioritarios,concentration}=paretoPriority(filas,total);
 const valor=(x:number|string)=>unidades?numero(Number(x)):dinero(x);
 const paginaActual=Math.min(pagina,Math.max(0,Math.ceil(filas.length/10)-1));
 const stock=new Map(datos.pareto_unidades.map(x=>[x.producto_id,x.stock_actual]));
 return <div className="analysis-module analysis-pareto">
  <div className="analysis-heading"><div><h3>Concentración de ventas · Pareto</h3><small>Ítems de pedidos entregados</small></div></div>
  <div className="analysis-switch" role="group" aria-label="Criterio de Pareto">{(["unidades","importe"] as const).map(m=><button key={m} type="button" aria-pressed={modo===m} onClick={()=>{setModo(m);setPagina(0)}}>{m==="unidades"?"Por unidades":"Por importe"}</button>)}</div>
  <div className="analysis-mini-grid"><div><span>Productos prioritarios</span><strong>{numero(prioritarios)} de {numero(filas.length)}</strong><small>Hasta alcanzar el 80% acumulado</small></div><div><span>Participación acumulada</span><strong>{concentration===null?"—":pct(concentration)}</strong><small>{unidades?"Unidades vendidas":"Importe registrado"}</small></div></div>
  {total>0&&filas.length>0?<><div className="analysis-heading"><h4>Primeros {Math.min(10,filas.length)} productos</h4></div>
  <div className="analysis-legend"><span><i/> Participación individual</span><span><i/> % acumulado</span></div>
  <div className="analysis-ranking">{filas.slice(0,10).map((x,index)=>{
   const monto=unidades?x.unidades:x.importe,participacion=100*Number(monto)/total;
   return <article key={x.producto_id}><div className="analysis-rank-label"><span>{index+1}. {x.nombre}<small>{x.comercio}</small></span><strong>{valor(monto)}</strong></div><div className="analysis-rank-track"><i style={{width:`${Math.min(100,participacion)}%`}}/><b style={{left:`${Math.min(100,x.porcentaje_acumulado)}%`}}/></div><div className="analysis-rank-label"><small>{pct(participacion)} individual</small><small>{pct(x.porcentaje_acumulado)} acumulado</small></div></article>;
  })}</div><small>El marcador ámbar representa el acumulado sobre todos los productos, no solo los primeros diez.</small></>:<p className="analysis-note">No hay ventas con valores positivos para este criterio.</p>}
  {!!filas.length&&<details className="owner-detail analysis-detail"><summary>Listado completo · {numero(filas.length)} productos</summary>
   <div className="analysis-list">{filas.slice(paginaActual*10,paginaActual*10+10).map((x,index)=><article key={x.producto_id}><div className="analysis-rank-label"><strong>{paginaActual*10+index+1}. {x.nombre}</strong><span>{pct(x.porcentaje_acumulado)}</span></div><small>{x.comercio}</small><dl><div><dt>Unidades</dt><dd>{numero(x.unidades)}</dd></div><div><dt>Importe</dt><dd>{dinero(x.importe)}</dd></div><div><dt>Stock actual</dt><dd>{stock.get(x.producto_id)??"—"}</dd></div></dl></article>)}</div>
   <div className="analysis-pagination"><button disabled={paginaActual===0} onClick={()=>setPagina(paginaActual-1)}>Anterior</button><span>{paginaActual+1} / {Math.ceil(filas.length/10)}</span><button disabled={(paginaActual+1)*10>=filas.length} onClick={()=>setPagina(paginaActual+1)}>Siguiente</button></div>
   <small>Stock a la fecha de consulta, no histórico. El 80% es una referencia de concentración, no una regla obligatoria.</small>
  </details>}
 </div>
}
