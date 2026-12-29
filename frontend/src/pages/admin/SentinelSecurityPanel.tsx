import {useEffect,useId,useState} from "react";
import {Activity,CheckCircle2,ShieldAlert,RefreshCw,Clock3,LogOut} from "lucide-react";
import {obtenerMonitoreoSeguridad,type MonitoreoSeguridad,type PuntoSeguridad,type MetricaSeguridad} from "../../services/api/control-plataforma";
import "../../styles/components/sentinel-security.css";

const grupos = [
  {label:"Accesos confirmados",keys:["accesos_confirmados"],color:"#a7ebcc",Icon:CheckCircle2},
  {label:"Ingresos no completados",keys:["login_401","login_403"],color:"#ffd29a",Icon:ShieldAlert},
  {label:"Otras respuestas 401/403",keys:["api_401","api_403"],color:"#a9caff",Icon:Activity},
  {label:"Límites HTTP 429",keys:["login_429","api_429"],color:"#f2a9ec",Icon:Clock3},
  {label:"Revocaciones de sesiones",keys:["sesiones_revocadas"],color:"#c6b5ff",Icon:LogOut},
] as const;
const formato = new Intl.NumberFormat("es-AR");
const fecha = new Intl.DateTimeFormat("es-AR",{timeZone:"America/Argentina/Buenos_Aires",day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit",hour12:false});
const suma=(p:Record<MetricaSeguridad,number>,keys:readonly MetricaSeguridad[])=>keys.reduce((n,k)=>n+p[k],0);
const hora=(p:PuntoSeguridad)=>fecha.format(new Date(p.hora));

export default function SentinelSecurityPanel(){
  const [horas,setHoras]=useState<24|168>(24);
  const [revision,setRevision]=useState(0);
  const [datos,setDatos]=useState<MonitoreoSeguridad|null>(null);
  const [error,setError]=useState("");
  const [cargando,setCargando]=useState(true);
  const [seleccion,setSeleccion]=useState(0);
  const [punto,setPunto]=useState<number|null>(null);
  const tituloId=useId();
  useEffect(()=>{
    const ctrl=new AbortController();
    setCargando(true);setError("");setDatos(null);setPunto(null);
    obtenerMonitoreoSeguridad(horas,ctrl.signal).then(d=>{if(!ctrl.signal.aborted)setDatos(d);})
      .catch(e=>{if(!ctrl.signal.aborted)setError(e instanceof Error?e.message:"No pudimos cargar el monitoreo.");})
      .finally(()=>{if(!ctrl.signal.aborted)setCargando(false);});
    return()=>ctrl.abort();
  },[horas,revision]);
  const grupo=grupos[seleccion];
  const serie=datos?.serie??[];
  const valores=serie.map(p=>suma(p,grupo.keys));
  const paso=Math.max(1,Math.ceil(Math.max(0,...valores)/4));
  const max=paso*4;
  const x=(i:number)=>38+i*440/Math.max(1,serie.length-1);
  const y=(v:number)=>142-v*120/max;
  const seleccionado=Math.min(punto??(serie.length-1),serie.length-1);
  return <section className="platform-panel sentinel-panel" aria-labelledby={tituloId}>
    <header className="sentinel-header"><div className="sentinel-title"><span className="sentinel-emblem"><Activity size={25}/></span><div><h2 id={tituloId}>Monitor de seguridad</h2><p>Señales registradas de toda la plataforma</p></div></div>
      <button type="button" className="platform-refresh" disabled={cargando} onClick={()=>setRevision(n=>n+1)}><RefreshCw size={17}/> Actualizar</button></header>
    <div className="sentinel-period" aria-label="Periodo del monitoreo">
      <button type="button" aria-pressed={horas===24} onClick={()=>setHoras(24)}>24 horas</button>
      <button type="button" aria-pressed={horas===168} onClick={()=>setHoras(168)}>7 días</button>
    </div>
    {cargando?<p role="status">Cargando señales registradas…</p>:error?<p role="alert">{error}</p>:datos&&<>
      <section className="sentinel-review" aria-label="Señales de revisión">
        <h3><ShieldAlert size={20}/> Señales de revisión</h3>
        {datos.alertas.length===0?<p>No se alcanzaron los umbrales del período.</p>:<ul>{datos.alertas.map(a=><li key={a.codigo}><strong>{a.titulo} · {formato.format(a.cantidad)}</strong><small>{fecha.format(new Date(a.hora))} · Umbral por hora: {a.umbral} · {a.horas_con_senal} h con señal</small></li>)}</ul>}
        <small>Umbrales iniciales orientativos: 20 ingresos HTTP 401, 10 respuestas 429 o 30 API 403 por hora. No generan sanciones ni identifican ataques.</small>
      </section>
      <div className="sentinel-kpis">{grupos.map((g,i)=><button key={g.label} type="button" aria-pressed={i===seleccion} onClick={()=>{setSeleccion(i);setPunto(null);}} className="sentinel-kpi" style={{"--signal":g.color} as React.CSSProperties}><g.Icon size={18}/><strong>{formato.format(suma(datos.totales,g.keys))}</strong><span>{g.label}</span></button>)}</div>
      <div className="sentinel-chart">
        <div className="sentinel-chart-head"><h3>{grupo.label}</h3><small>Por hora · Argentina</small></div>
        <svg viewBox="0 0 490 158" role="img" aria-label={`Evolución horaria: ${grupo.label}, total ${formato.format(suma(datos.totales,grupo.keys))}. Valores en la tabla.`}>
          {[0,1,2,3,4].map(i=><g key={i}><line x1="38" x2="478" y1={y(i*paso)} y2={y(i*paso)} stroke="#59566b" strokeOpacity=".55" strokeDasharray="3 4"/><text x="31" y={y(i*paso)+4} textAnchor="end" fill="#c6c3d7" fontSize="11">{Intl.NumberFormat("es-AR",{notation:"compact"}).format(i*paso)}</text></g>)}
          <polyline points={valores.map((v,i)=>`${x(i)},${y(v)}`).join(" ")} fill="none" stroke={grupo.color} strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round"/>
          {seleccionado>=0&&<circle cx={x(seleccionado)} cy={y(valores[seleccionado])} r="4" fill={grupo.color} stroke="#151324" strokeWidth="1.5"/>}
        </svg>
        {serie.length>0&&<><div className="sentinel-axis"><span>{hora(serie[0])}</span><span>{hora(serie[serie.length-1])}</span></div>
          <label className="sentinel-inspect">Explorar hora <input type="range" min="0" max={serie.length-1} value={seleccionado} onChange={e=>setPunto(Number(e.target.value))}/></label>
          <div className="sentinel-point"><span>{hora(serie[seleccionado])}{seleccionado===serie.length-1?" · hora en curso":""}</span><strong style={{color:grupo.color}}>{formato.format(valores[seleccionado])}</strong></div></>}
      </div>
      <details className="sentinel-detail"><summary>Desglose de respuestas HTTP</summary><dl>
      {([["Login · 401","login_401"],["Login · 403","login_403"],["Login · 429","login_429"],["Otras rutas · 401","api_401"],["Otras rutas · 403","api_403"],["Otras rutas · 429","api_429"]] as const).map(([label,k])=><div key={k}><dt>{label}</dt><dd>{formato.format(datos.totales[k])}</dd></div>)}</dl></details>
      <details className="sentinel-detail"><summary>Tabla horaria · {grupo.label}</summary><div className="sentinel-table"><table><thead><tr><th scope="col">Hora (Argentina)</th><th scope="col">Cantidad</th></tr></thead><tbody>{serie.map((p,i)=><tr key={p.hora}><td>{hora(p)}</td><td>{formato.format(valores[i])}</td></tr>)}</tbody></table></div></details>
      <small>Consultado: {fecha.format(new Date(datos.actualizado_en))}. La última hora está en curso.</small>
    </>}
    <p className="sentinel-note">Un 403 de ingreso puede ser una verificación adicional normal. Las señales no demuestran ataques ni identifican personas. El registro comienza cuando se incorpora la función; cero señales no garantiza ausencia de incidentes.</p>
  </section>;
}
