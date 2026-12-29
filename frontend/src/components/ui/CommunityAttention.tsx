import { Link } from "react-router-dom";
import { Megaphone, ClipboardList, Wallet } from "lucide-react";
import { useActivity } from "../activity/ActivityCenter";
import "../../styles/components/community-attention.css";

export default function CommunityAttention({id,admin}:{id:number;admin:boolean}){
  const activity=useActivity();
  const base="/consorcios/"+id;
  const count=(route:string)=>activity.items.filter(a=>a.area==="consorcio"&&a.contexto===id&&a.accion&&a.ruta===base+"/"+route).length;
  const routes=[{route:"comunicados",label:"Comunicados sin leer",Icon:Megaphone},
    ...(admin?[{route:"solicitudes",label:"Solicitudes abiertas",Icon:ClipboardList},{route:"cuentas-corrientes",label:"Expensas vencidas o sin fecha",Icon:Wallet}]:
    [{route:"mis-expensas",label:"Expensas pendientes",Icon:Wallet}])];
  return <section className="community-attention" aria-label="Actividad de tu comunidad">
    <div className="community-attention__heading"><div><h2>Tu comunidad al día</h2><p>Revisá lo que requiere tu atención.</p></div></div>
    {!activity.ready?<p role="status">Consultando actividad. Si no se actualiza, abrí el centro de actividad.</p>:
      <div className="community-attention__grid">{routes.map(({route,label,Icon})=><Link key={route} to={base+"/"+route} data-pending={count(route)>0}><Icon size={22}/><div><strong>{count(route)}{activity.limited("consorcio")?"+":""}</strong><span>{label}</span></div></Link>)}</div>}
  </section>;
}
