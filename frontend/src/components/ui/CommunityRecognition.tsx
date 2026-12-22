import { useState } from "react";
import { Trophy, Medal, ChevronDown } from "lucide-react";
import { API_URL } from "../../services/api/client";
import "../../styles/components/community-recognition.css";

type Personal = {meses_consecutivos: number; reconocimientos: string[]; unidad_asignada: boolean; puesto_pago?: number | null};
type Ranking = {participa: boolean; mes: number; anio: number; destacados: {nombre: string; puesto: number}[]};
const labels: Record<string,string> = {CONSTANCIA:"Constancia · 3 meses", CONSTANCIA_EJEMPLAR:"Constancia ejemplar · 6 meses", COMPROMISO_ANUAL:"Compromiso anual · 12 meses", PAGO_DESTACADO:"Pago destacado"};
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
    try {
      if (aceptar !== undefined) {
        await request("participacion", aceptar);
        setRanking(null);
      }
      const [p,r] = await Promise.all([request("personales"),request("ranking")]);
      setPersonal(p); setRanking(r);
    } catch(e) {setError(e instanceof Error ? e.message : "Error inesperado.");}
    finally {setBusy(false);}
  }
  return <section className="community-recognition">
    <button className="community-recognition__toggle" aria-expanded={open} onClick={()=>{setOpen(!open); if(!open) void cargar();}}>
      <Trophy size={25}/><span><strong>Reconocimientos comunitarios</strong><small>Celebramos la constancia y el compromiso</small></span><ChevronDown size={20}/>
    </button>
    {open && <div className="community-recognition__body">
      {busy && <p role="status">Actualizando reconocimientos...</p>}
      {error && <p role="alert">{error} <button onClick={()=>void cargar()} disabled={busy}>Reintentar</button></p>}
      {personal?.unidad_asignada && <><h3>Historial de tu unidad</h3><div className="community-recognition__score"><strong>{personal.meses_consecutivos}</strong> meses consecutivos pagados</div>
        <div className="community-recognition__badges">{personal.reconocimientos.map(x=><span key={x}><Medal size={18}/>{labels[x] || x}</span>)}</div>
        {!personal.reconocimientos.length && <p>Los reconocimientos aparecerán al alcanzar los objetivos.</p>}
        {personal.puesto_pago != null && <p>Tu unidad alcanzó el puesto {personal.puesto_pago} del mes.</p>}</>}
      {personal && !personal.unidad_asignada && <p>Necesitás una unidad asignada para recibir reconocimientos personales.</p>}
      {ranking && <><h3>Pagos destacados · {String(ranking.mes).padStart(2,"0")}/{ranking.anio}</h3>
        {ranking.destacados.length ? ranking.destacados.map((x,i)=><div className="community-recognition__rank" key={i}><strong>{x.puesto}°</strong><span>{x.nombre}</span><Medal size={20}/></div>) : <p>Todavía no hay participantes destacados.</p>}
        {(personal?.unidad_asignada || ranking.participa) && <label className="community-recognition__consent"><input type="checkbox" checked={ranking.participa} disabled={busy} onChange={e=>{const aceptar=e.target.checked;if(!aceptar || window.confirm("¿Compartir tu nombre y posición destacada con los miembros del consorcio?")) void cargar(aceptar);}}/><span>Participar voluntariamente en el ranking<small>Se comparte tu nombre y posición destacada. Podés retirarte cuando quieras.</small></span></label>}
      </>}
    </div>}
  </section>;
}
