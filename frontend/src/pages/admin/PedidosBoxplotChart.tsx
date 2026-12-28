import { useState } from "react";
import type { PedidosBoxplot } from "../../services/api/analytics";
import { dinero, numero } from "./PlatformShared";

export default function PedidosBoxplotChart({datos:d}:{datos:PedidosBoxplot}){
 const [pagina,setPagina]=useState(0);
 const {q1,mediana,q3,bigote_inferior:bi,bigote_superior:bs,atipicos}=d;
 if(!d.cantidad||q1==null||mediana==null||q3==null||bi==null||bs==null)return <p className="analysis-note">No hay importes suficientes para esta distribución.</p>;
 const min=atipicos.reduce((m,v)=>Math.min(m,v),bi),max=atipicos.reduce((m,v)=>Math.max(m,v),bs);
 const x=(n:number)=>min===max?50:5+90*(n-min)/(max-min);
 // Limit plotted markers to distinct positions on a 100-bin display; counts remain exact.
 const puntos=new Map<number,number>();
 atipicos.forEach(v=>{const k=Math.round(x(v));puntos.set(k,(puntos.get(k)??0)+1)});
 const actual=Math.min(pagina,Math.max(0,Math.ceil(atipicos.length/20)-1));
 return <div className="analysis-box">
  <h3>Importes: caja y bigotes</h3>
  <div className="analysis-mini-grid"><div><span>Observaciones</span><strong>{numero(d.cantidad)}</strong></div><div><span>Valores atípicos</span><strong>{numero(atipicos.length)}</strong><small>{(100*atipicos.length/d.cantidad).toLocaleString("es-AR",{maximumFractionDigits:2})}% del total</small></div></div>
  <div className="analysis-boxplot" role="img" aria-label={`Caja de ${dinero(q1)} a ${dinero(q3)}, mediana ${dinero(mediana)}, bigotes ${dinero(bi)} a ${dinero(bs)}. ${atipicos.length} valores atípicos.`}>
   <div className="analysis-whisker" style={{left:`${x(bi)}%`,width:`${x(bs)-x(bi)}%`}}/>
   {[bi,bs].map((v,i)=><i className="analysis-whisker-end" key={i} style={{left:`${x(v)}%`}}/>)}
   <div className="analysis-quartile" style={{left:`${x(q1)}%`,width:`${x(q3)-x(q1)}%`}}/>
   <i className="analysis-median" style={{left:`${x(mediana)}%`}}/>
   {[...puntos].map(([pos,n])=><b className="analysis-outlier" key={pos} title={`${n} observaciones en esta posición visual`} style={{left:`${pos}%`}}/>)}
  </div>
  <div className="analysis-rank-label"><small>{dinero(min)}</small><small>{dinero(max)}</small></div>
  <p className="analysis-note">Caja violeta: mitad central de los importes. Línea clara: mediana. Puntos ámbar: atípicos (agrupados visualmente cuando coinciden).</p>
  <dl className="analysis-measures">{[["Bigote inferior",bi],["Primer cuartil (Q1)",q1],["Mediana",mediana],["Tercer cuartil (Q3)",q3],["Bigote superior",bs],["Límite inferior de Tukey",d.limite_inferior],["Límite superior de Tukey",d.limite_superior]].map(([label,v])=><div key={String(label)}><dt>{label}</dt><dd>{v==null?"—":dinero(v)}</dd></div>)}</dl>
  {atipicos.length>0&&<details className="owner-detail analysis-detail"><summary>Importes atípicos · {numero(atipicos.length)}</summary><dl className="analysis-measures">{atipicos.slice(actual*20,actual*20+20).map((v,i)=><div key={i}><dt>Observación {actual*20+i+1}</dt><dd>{dinero(v)}</dd></div>)}</dl><div className="analysis-pagination"><button disabled={actual===0} onClick={()=>setPagina(actual-1)}>Anterior</button><span>{actual+1} / {Math.ceil(atipicos.length/20)}</span><button disabled={(actual+1)*20>=atipicos.length} onClick={()=>setPagina(actual+1)}>Siguiente</button></div></details>}
  <small>Los valores atípicos (fuera de Q1 − 1,5 × RIC y Q3 + 1,5 × RIC) son observaciones para estudiar, no errores ni fraudes demostrados.</small>
 </div>;
}
