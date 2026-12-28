import type { PedidosFrecuencias } from "../../services/api/analytics";
import { dinero, numero } from "./PlatformShared";
const pct=(v:number)=>(100*v).toLocaleString("es-AR",{maximumFractionDigits:2})+"%";
export default function PedidosFrecuenciasChart({datos:d}:{datos:PedidosFrecuencias}){
 if(!d.cantidad||!d.intervalos.length)return <p className="analysis-note">Sin importes registrados para construir frecuencias.</p>;
 const max=d.intervalos.reduce((m,x)=>Math.max(m,x.frecuencia_absoluta),0);
 const intervalo=(x:typeof d.intervalos[number],i:number)=>`[${dinero(x.limite_inferior)} – ${dinero(x.limite_superior)}${i===d.intervalos.length-1?"]":")"}`;
 return <div className="analysis-box">
  <h3>Frecuencia por rango de importe</h3>
  <div className="analysis-mini-grid"><div><span>Pedidos analizados</span><strong>{numero(d.cantidad)}</strong></div><div><span>Intervalos</span><strong>{numero(d.numero_intervalos)}</strong><small>Amplitud: {d.amplitud==null?"—":dinero(d.amplitud)}</small></div></div>
  <div className="analysis-histogram" role="img" aria-label="Histograma de importes, clases numeradas con valores exactos en la lista inferior" style={{gridTemplateColumns:`repeat(${d.intervalos.length},minmax(0,1fr))`}}>{d.intervalos.map((x,i)=><div key={i} title={`${intervalo(x,i)}: ${x.frecuencia_absoluta}`}><i data-modal={x.frecuencia_absoluta===max} style={{height:`${max?100*x.frecuencia_absoluta/max:0}%`}}/><span>{i+1}</span></div>)}</div>
  <div className="analysis-list">{d.intervalos.map((x,i)=><article key={i}><div className="analysis-rank-label"><strong>{i+1}. {intervalo(x,i)}</strong>{x.frecuencia_absoluta===max&&<span className="analysis-chip">Modal</span>}</div><dl><div><dt>Marca (xi)</dt><dd>{dinero(x.marca_clase)}</dd></div><div><dt>Pedidos (fi)</dt><dd>{numero(x.frecuencia_absoluta)}</dd></div><div><dt>Relativa (hi)</dt><dd>{pct(x.frecuencia_relativa)}</dd></div><div><dt>Acumulada (Fi)</dt><dd>{numero(x.frecuencia_acumulada)}</dd></div><div><dt>% acum. (Hi)</dt><dd>{pct(x.frecuencia_relativa_acumulada)}</dd></div></dl><div className="analysis-rank-track"><i style={{width:`${100*x.frecuencia_relativa_acumulada}%`}}/></div></article>)}</div>
  <small>Los intervalos incluyen el límite inferior y excluyen el superior, salvo el último. Regla de Sturges: k = ⌈1 + log₂(n)⌉; una clase si todos los importes son iguales. Datos descriptivos, no ingresos cobrados.</small>
 </div>;
}
