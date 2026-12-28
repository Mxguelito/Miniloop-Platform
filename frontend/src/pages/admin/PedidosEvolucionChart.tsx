import { useState } from "react";
import type { PedidosPorDiaResponse } from "../../services/api/analytics";
import { summariseDailyOrders } from "../../utils/analyticsPresentation";
import { numero } from "./PlatformShared";

export default function PedidosEvolucionChart({datos}: {datos: PedidosPorDiaResponse}) {
 const [todos,setTodos]=useState(false);
 const dias=datos.evolucion;
 const {active:activos,peak:max,scale:escala,peakDays}=summariseDailyOrders(dias);
 const pct=(n:number)=>datos.total?(100*n/datos.total).toLocaleString("es-AR",{maximumFractionDigits:1})+"%":"—";
 const fecha=(s:string)=>s.split("-").reverse().join("/");
 return <div className="analysis-module">
  <div className="analysis-heading"><div><h3>Pedidos por día</h3><small>Fecha de creación · período seleccionado</small></div><span className="analysis-chip">{dias.length} días analizados</span></div>
  <div className="analysis-mini-grid">
   <div><span>Días con actividad</span><strong>{numero(activos.length)}</strong></div>
   <div><span>Máximo diario</span><strong>{numero(max)}</strong></div>
  </div>
  {dias.length>0&&<div className="analysis-daily" role="img" aria-label={`Pedidos por día. ${activos.length} días con actividad, máximo ${max}. Los valores exactos están en el detalle.`}>
   <div className="analysis-axis"><span>{numero(escala)}</span><span>{numero(Math.round(escala*2/3))}</span><span>{numero(Math.round(escala/3))}</span><span>0</span></div>
   <div className="analysis-plot" style={{gridTemplateColumns:`repeat(${dias.length}, minmax(0, 1fr))`}}>
    {dias.map((d,index)=><div className="analysis-day" key={d.fecha} title={`${fecha(d.fecha)}: ${numero(d.cantidad)} pedidos`}><div className="analysis-column"><i style={{height:`${100*d.cantidad/escala}%`}} data-peak={d.cantidad>0&&d.cantidad===max}/></div><span>{index===0||index===dias.length-1||((index+1)%5===0&&dias.length-index>3)?d.fecha.slice(-2):""}</span></div>)}
   </div>
  </div>}
  {!activos.length?<p className="analysis-note">No se registraron pedidos en el período consultado.</p>:<p className="analysis-note">Mayor actividad: <strong>{numero(max)} {max===1?"pedido":"pedidos"}</strong> en {peakDays} {peakDays===1?"día":"días"}.</p>}
  <details className="owner-detail analysis-detail"><summary>Detalle diario y frecuencias</summary>
   <label className="analysis-check"><input type="checkbox" checked={todos} onChange={e=>setTodos(e.target.checked)}/> Mostrar también los días sin pedidos</label>
   <table className="analysis-table"><thead><tr><th>Fecha</th><th>Pedidos (fi)</th><th>% (hi)</th></tr></thead><tbody>{(todos?dias:activos).map(d=><tr key={d.fecha}><td>{fecha(d.fecha)}</td><td>{numero(d.cantidad)}</td><td>{pct(d.cantidad)}</td></tr>)}</tbody><tfoot><tr><th>Total</th><td>{numero(datos.total)}</td><td>{pct(datos.total)}</td></tr></tfoot></table>
   <small>Fuente: registros de MiniLoop. Las frecuencias describen el período; no pronostican demanda.</small>
  </details>
 </div>;
}
