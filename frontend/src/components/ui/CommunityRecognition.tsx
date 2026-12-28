import { useState } from "react";
import { Trophy, Medal, ChevronDown, ShieldCheck, Star, Gem, CheckCircle2, LockKeyhole } from "lucide-react";
import { API_URL } from "../../services/api/client";
import "../../styles/components/community-recognition.css";

type Personal = {meses_consecutivos: number; reconocimientos: string[]; unidad_asignada: boolean; puesto_pago?: number | null};
type Ranking = {participa: boolean; mes: number; anio: number; destacados: {nombre: string; puesto: number}[]};
const insignias = [
  {codigo:"CONSTANCIA",nombre:"Constancia",detalle:"3 meses consecutivos",Icon:ShieldCheck},
  {codigo:"CONSTANCIA_EJEMPLAR",nombre:"Constancia ejemplar",detalle:"6 meses consecutivos",Icon:Star},
  {codigo:"COMPROMISO_ANUAL",nombre:"Compromiso anual",detalle:"12 meses consecutivos",Icon:Gem},
];
export default function CommunityRecognition({id}: {id:number}) {
  const [open,setOpen] = useState(false);
  const [personal,setPersonal] = useState<Personal|null>(null);
  const [ranking,setRanking] = useState<Ranking|null>(null);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  async function request(path:string, aceptar?:boolean) {
    const token = localStorage.getItem("access_token");
    if (!token) throw new Error("Iniciá sesión nuevamente.");
    const r = await fetch(`${API_URL}/consorcios/${id}/reconocimientos/${path}`, {
      cache:"no-store", method: aceptar === undefined ? "GET" : "PUT",
      headers:{Authorization:`Bearer ${token}`, "Content-Type":"application/json"},
      ...(aceptar === undefined ? {} : {body:JSON.stringify({aceptar})})
    });
    if (!r.ok) throw new Error("No se pudo completar la operación.");
    return r.json();
  }
  async function cargar(aceptar?:boolean) {
    if (busy) return;
    setBusy(true); setError("");
    const token = localStorage.getItem("access_token");
    try {
      if (aceptar !== undefined) {
        await request("participacion", aceptar);
        setRanking(null);
      }
      const [p,r] = await Promise.all([request("personales"),request("ranking")]);
      if(localStorage.getItem("access_token")===token){setPersonal(p); setRanking(r);}
    } catch(e) {setError(e instanceof Error ? e.message : "Error inesperado.");}
    finally {setBusy(false);}
  }
  return <section className="community-recognition">
    <button className="community-recognition__toggle" aria-expanded={open} onClick={()=>{setOpen(!open); if(!open) void cargar();}}>
      <Trophy size={25}/><span><strong>Mi vitrina comunitaria</strong><small>Reconocimientos de tu unidad</small></span><ChevronDown size={20}/>
    </button>
    {open && <div className="community-recognition__body">
      {busy && <p role="status">Actualizando reconocimientos...</p>}
      {error && <p role="alert">{error} <button onClick={()=>void cargar()} disabled={busy}>Reintentar</button></p>}
      {!busy && !error && personal?.unidad_asignada && <><h3>Historial de tu unidad</h3><div className="community-recognition__score"><strong>{personal.meses_consecutivos}</strong> meses consecutivos pagados</div>
        <div className="community-recognition__badges">{insignias.map(({codigo,nombre,detalle,Icon})=>{
          const obtenida=personal.reconocimientos.includes(codigo);
          return <article key={codigo} className="community-recognition__medal" data-earned={obtenida}>
            <span className="community-recognition__medal-icon"><Icon size={24} aria-hidden="true"/></span>
            <strong>{nombre}</strong><small>{detalle}</small>
            <span className="community-recognition__medal-status">{obtenida?<CheckCircle2 size={14}/>:<LockKeyhole size={14}/>} {obtenida?"Obtenida":"No obtenida"}</span>
          </article>;
        })}{personal.reconocimientos.includes("PAGO_DESTACADO")&&<article className="community-recognition__medal" data-earned="true"><span className="community-recognition__medal-icon"><Medal size={24}/></span><strong>Pago destacado</strong><small>Del período vigente</small><span className="community-recognition__medal-status"><CheckCircle2 size={14}/> Obtenida</span></article>}</div>
        <p className="community-recognition__private">Reconocimientos privados y visuales, sin premios económicos ni penalizaciones.</p>
        {personal.puesto_pago != null && <p>Tu unidad alcanzó el puesto {personal.puesto_pago} del mes.</p>}</>}
      {!busy && !error && personal && !personal.unidad_asignada && <p>Necesitás una unidad asignada para recibir reconocimientos personales.</p>}
      {!busy && !error && ranking && <><h3 className="community-recognition__ranking-title">Ranking voluntario · Pagos destacados · {String(ranking.mes).padStart(2,"0")}/{ranking.anio}</h3>
        {ranking.destacados.length ? ranking.destacados.map((x,i)=><div className="community-recognition__rank" key={i}><strong>{x.puesto}°</strong><span>{x.nombre}</span><Medal size={20}/></div>) : <p>Todavía no hay participantes destacados.</p>}
        {(personal?.unidad_asignada || ranking.participa) && <label className="community-recognition__consent"><input type="checkbox" checked={ranking.participa} disabled={busy} onChange={e=>{const aceptar=e.target.checked;if(!aceptar || window.confirm("¿Compartir tu nombre y posición destacada con los miembros del consorcio?")) void cargar(aceptar);}}/><span>Participar voluntariamente en el ranking<small>Se comparte tu nombre y posición destacada. Podés retirarte cuando quieras.</small></span></label>}
      </>}
    </div>}
  </section>;
}
