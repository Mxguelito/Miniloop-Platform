import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, Megaphone, ClipboardList, Wallet } from "lucide-react";
import { listarComunicados, listarLecturasComunicados, listarMisExpensas } from "../../services/api";
import { listarSolicitudes } from "../../services/api/community-requests";
import "../../styles/components/community-attention.css";

export default function CommunityAttention({id, admin}: {id:number;admin:boolean}) {
  const [counts,setCounts]=useState<{unread:number;open:number;pending:number;paid:number}|null>(null);
  const [expanded,setExpanded]=useState(false);
  const [error,setError]=useState(false);
  useEffect(()=>{
    let active=true;
    let loading=false;
    async function load(){
      if (!active || loading || document.hidden) return;
      loading=true;
      try {
        const [announcements,reads,requests,expenses]=await Promise.all([admin?Promise.resolve([]):listarComunicados(id),admin?Promise.resolve([]):listarLecturasComunicados(id),listarSolicitudes(id),admin?Promise.resolve([]):listarMisExpensas(id)]);
        if(active){setCounts({unread:admin?0:announcements.filter(a=>!reads.includes(a.id)).length,open:requests.filter(r=>r.estado!=="RESUELTA").length,pending:expenses.filter(e=>e.estado==="PENDIENTE").length,paid:expenses.filter(e=>e.estado==="PAGADA").length});setError(false);}
      } catch {if(active)setError(true);} finally {loading=false;}
    }
    setCounts(null);setExpanded(false);void load();
    const timer=window.setInterval(()=>void load(),60000);
    window.addEventListener("focus",load);
    document.addEventListener("visibilitychange",load);
    return ()=>{active=false;window.clearInterval(timer);window.removeEventListener("focus",load);document.removeEventListener("visibilitychange",load);};
  },[id,admin]);
  return <section className="community-attention" aria-label="Actividad de tu comunidad">
    <div className="community-attention__heading"><div><h2>Tu comunidad al día</h2><p>Información que requiere tu atención.</p></div><button type="button" aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)} className="community-attention__bell"><Bell size={20}/>{counts!==null && counts.unread+counts.open+counts.pending>0 && <span>{counts.unread+counts.open+counts.pending}</span>}<span className="community-attention__label">Actividad</span></button></div>
    {error?<p role="status">No pudimos actualizar la actividad.</p>:counts===null?<p>Cargando actividad...</p>:<div className="community-attention__grid">
      {!admin && <Link to={`/consorcios/${id}/comunicados`}><Megaphone size={22}/><div><strong>{counts.unread}</strong><span>Comunicados sin leer</span></div></Link>}
      <Link to={`/consorcios/${id}/solicitudes`}><ClipboardList size={22}/><div><strong>{counts.open}</strong><span>{admin?"Solicitudes abiertas":"Mis solicitudes abiertas"}</span></div></Link>
      {!admin && <Link to={`/consorcios/${id}/mis-expensas`}><Wallet size={22}/><div><strong>{counts.pending}</strong><span>Expensas pendientes</span><small>{counts.paid} pagadas</small></div></Link>}
    </div>}
    {expanded && counts && <div className="community-attention__detail"><strong>Actividad pendiente</strong><p>{counts.unread+counts.open+counts.pending===0?"Estás al día.":"Consultá las secciones de arriba para revisar los pendientes."}</p><small>Se actualiza cada minuto mientras estás en esta pantalla.</small></div>}
  </section>;
}
