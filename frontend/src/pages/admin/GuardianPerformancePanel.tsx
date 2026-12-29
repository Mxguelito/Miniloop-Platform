import {useEffect,useId,useState} from "react";
import {Activity,Clock3,Gauge,RefreshCw,ServerCrash} from "lucide-react";
import {obtenerMonitorRendimiento,type MonitorRendimiento} from "../../services/api/control-plataforma";
import "../../styles/components/sentinel-security.css";

const numero=new Intl.NumberFormat("es-AR",{maximumFractionDigits:1});
const minuto=new Intl.DateTimeFormat("es-AR",{timeZone:"America/Argentina/Buenos_Aires",hour:"2-digit",minute:"2-digit",hour12:false});
const fecha=new Intl.DateTimeFormat("es-AR",{timeZone:"America/Argentina/Buenos_Aires",day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit",hour12:false});
const indicadores=[
  {clave:"solicitudes",label:"Solicitudes",color:"#a9d8ff",Icon:Activity,unidad:""},
  {clave:"errores",label:"Errores HTTP 5xx",color:"#ffb7bf",Icon:ServerCrash,unidad:""},
  {clave:"promedio_ms",label:"Respuesta promedio",color:"#a7ebcc",Icon:Gauge,unidad:" ms"},
] as const;
const texto=(valor:number|null,unidad="")=>valor===null?"Sin datos":numero.format(valor)+unidad;

export default function GuardianPerformancePanel(){
  const [datos,setDatos]=useState<MonitorRendimiento|null>(null);
  const [revision,setRevision]=useState(0);
  const [cargando,setCargando]=useState(true);
  const [error,setError]=useState("");
  const [seleccion,setSeleccion]=useState(0);
  const [punto,setPunto]=useState(59);
  const id=useId();
  useEffect(()=>{
    const ctrl=new AbortController();
    setCargando(true);setError("");setDatos(null);setPunto(59);
    obtenerMonitorRendimiento(ctrl.signal)
      .then(d=>{if(!ctrl.signal.aborted)setDatos(d);})
      .catch(()=>{if(!ctrl.signal.aborted)setError("No pudimos consultar el rendimiento. Volvé a intentar.");})
      .finally(()=>{if(!ctrl.signal.aborted)setCargando(false);});
    return()=>ctrl.abort();
  },[revision]);
  const indicador=indicadores[seleccion];
  const serie=datos?.serie??[];
  const valores=serie.map(p=>p[indicador.clave]);
  const paso=Math.max(1,Math.ceil(Math.max(0,...valores.map(v=>v??0))/4));
  const x=(i:number)=>40+i*438/59;
  const y=(v:number)=>142-v*120/(paso*4);
  // Split lines at missing observations; never interpolate across a restart or no traffic.
  const segmentos:string[][]=[];
  let tramo:string[]=[];
  valores.forEach((v,i)=>{
    if(v===null){if(tramo.length)segmentos.push(tramo);tramo=[];}
    else tramo.push(x(i)+","+y(v));
  });
  if(tramo.length)segmentos.push(tramo);
  const seleccionado=serie[Math.min(punto,serie.length-1)];
  const valor=seleccionado?.[indicador.clave]??null;
  return <section className="platform-panel sentinel-panel" aria-labelledby={id}>
    <header className="sentinel-header"><div className="sentinel-title"><span className="sentinel-emblem" style={{color:"#a9d8ff"}}><Gauge size={25}/></span><div><h2 id={id}>Rendimiento de la API</h2><p>Últimos 60 minutos · instancia consultada</p></div></div>
      <button type="button" className="platform-refresh" disabled={cargando} onClick={()=>setRevision(n=>n+1)}><RefreshCw size={17}/> Actualizar</button></header>
    {cargando?<p role="status">Consultando rendimiento…</p>:error?<p role="alert">{error}</p>:datos&&<>
      <div className="sentinel-kpis">{indicadores.map((g,i)=><button key={g.clave} type="button" aria-pressed={i===seleccion} onClick={()=>setSeleccion(i)} className="sentinel-kpi" style={{"--signal":g.color} as React.CSSProperties}><g.Icon size={20}/><strong>{texto(datos[g.clave],g.unidad)}</strong><span>{g.label}</span></button>)}
        <div className="sentinel-kpi" style={{"--signal":"#ffda9f",cursor:"default"} as React.CSSProperties}><Clock3 size={20}/><strong>{numero.format(datos.lentas)}</strong><span>Respuestas de 1 s o más</span></div></div>
      <div className="sentinel-chart">
        <div className="sentinel-chart-head"><h3>{indicador.label}</h3><small>Por minuto · Argentina</small></div>
        <svg viewBox="0 0 490 158" role="img" aria-label={`Evolución de ${indicador.label}. Sin datos no equivale a cero. Valores disponibles en la tabla.`}>
          {[0,1,2,3,4].map(i=><g key={i}><line x1="40" x2="478" y1={y(i*paso)} y2={y(i*paso)} stroke="#59566b" strokeDasharray="3 4"/><text x="34" y={y(i*paso)+4} fill="#c6c3d7" fontSize="11" textAnchor="end">{Intl.NumberFormat("es-AR",{notation:"compact"}).format(i*paso)}</text></g>)}
          {segmentos.map((s,i)=>s.length===1?<circle key={i} cx={s[0].split(",")[0]} cy={s[0].split(",")[1]} r="3" fill={indicador.color}/>:<polyline key={i} points={s.join(" ")} fill="none" stroke={indicador.color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round"/>)}
          {valor!==null&&<circle cx={x(punto)} cy={y(valor)} r="4" fill={indicador.color} stroke="#151324" strokeWidth="1.5"/>}
        </svg>
        {serie.length>0&&<><div className="sentinel-axis"><span>{minuto.format(new Date(serie[0].minuto))}</span><span>{minuto.format(new Date(serie[serie.length-1].minuto))}</span></div>
          <label className="sentinel-inspect">Explorar minuto <input type="range" min="0" max={serie.length-1} value={punto} onChange={e=>setPunto(Number(e.target.value))}/></label>
          {seleccionado&&<div className="sentinel-point"><span>{minuto.format(new Date(seleccionado.minuto))}{punto===serie.length-1?" · en curso":""}</span><strong style={{color:indicador.color}}>{texto(valor,indicador.unidad)}</strong></div>}</>}
      </div>
      <details className="sentinel-detail"><summary>Ver tabla de rendimiento</summary><div className="sentinel-table"><table><thead><tr><th scope="col">Hora</th><th scope="col">Solicitudes</th><th scope="col">5xx</th><th scope="col">Prom. ms</th></tr></thead><tbody>{serie.map(p=><tr key={p.minuto}><td>{minuto.format(new Date(p.minuto))}</td><td>{texto(p.solicitudes)}</td><td>{texto(p.errores)}</td><td>{texto(p.promedio_ms)}</td></tr>)}</tbody></table></div></details>
      <small>Proceso iniciado: {fecha.format(new Date(datos.inicio))} · Consultado: {fecha.format(new Date(datos.actualizado_en))}.</small>
    </>}
    <p className="sentinel-note">Métricas temporales de un proceso del servidor. Se reinician al reiniciar la API y no miden el tiempo de red del celular ni la disponibilidad externa. No incluyen sondas de salud, este panel ni solicitudes OPTIONS.</p>
  </section>;
}
