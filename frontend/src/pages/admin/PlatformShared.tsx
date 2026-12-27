import { Link } from "react-router-dom";
import { ArrowLeft, BarChart3, Building2, CreditCard, LayoutDashboard, MapPin, Package, ReceiptText, Store, Truck, Users, Bike, ShieldCheck, ClipboardList, FileText, Scale } from "lucide-react";

export const areas=[
  {id:"usuarios",titulo:"Usuarios",icono:Users},
  {id:"consorcios",titulo:"Consorcios",icono:Building2},
  {id:"comercios",titulo:"Comercios",icono:Store},
  {id:"pedidos",titulo:"Pedidos",icono:Package},
  {id:"entregas",titulo:"Entregas",icono:Truck},
  {id:"repartidores",titulo:"Repartidores",icono:Bike},
  {id:"suscripciones",titulo:"Suscripciones",icono:CreditCard},
  {id:"cobros",titulo:"Cobros propios",icono:ReceiptText},
] as const;
export const numero=(n:number)=>n.toLocaleString("es-AR");
export const dinero=(n:number|string,c="ARS")=>Number(n).toLocaleString("es-AR",{style:"currency",currency:c});
export { mesArgentina as mesActual } from "../../utils/periodoAdmin";
import { porcentajeSobreTotal } from "../../utils/periodoAdmin";
export const fecha=(v:string)=>new Date(v).toLocaleString("es-AR",{timeZone:"America/Argentina/Buenos_Aires",dateStyle:"short",timeStyle:"short"});
export const etiqueta=(s:string)=>s.replaceAll("_"," ").toLowerCase().replace(/^./,x=>x.toUpperCase());
export function PlatformNavigation({actual}:{actual:string}){
  return <nav className="owner-nav" aria-label="Administración de plataforma">
    <Link to="/admin" aria-current={actual==="inicio"?"page":undefined}><LayoutDashboard size={16}/> Resumen</Link>
    <Link to="/admin/operaciones" aria-current={actual==="operaciones"?"page":undefined}><LayoutDashboard size={16}/> Operaciones</Link>
    <Link to="/admin/contratos" aria-current={actual==="contratos"?"page":undefined}><FileText size={16}/> Contratos</Link>
    <Link to="/admin/propuesta-comercial" aria-current={actual==="propuesta"?"page":undefined}><FileText size={16}/> Propuesta comercial</Link>
    <Link to="/admin/solicitudes-legales" aria-current={actual==="legal"?"page":undefined}><ClipboardList size={16}/> Solicitudes legales</Link>
    <Link to="/admin/auditoria" aria-current={actual==="auditoria"?"page":undefined}><ShieldCheck size={16}/> Seguridad y auditoría</Link>
    <Link to="/legal"><Scale size={16}/> Centro legal</Link>
    {areas.map(({id,titulo,icono:Icono})=><Link key={id} to={`/admin/gestion/${id}`} aria-current={actual===id?"page":undefined}><Icono size={16}/>{titulo}</Link>)}
    <Link to="/admin/zonas"><MapPin size={16}/> Zonas</Link>
    <Link to="/admin/soporte" aria-current={actual==="soporte"?"page":undefined}><ReceiptText size={16}/> Soporte</Link>
    <Link to="/admin/delivery"><Truck size={16}/> Incidencias</Link>
    <Link to="/admin/estadisticas" aria-current={actual==="estadisticas"?"page":undefined}><BarChart3 size={16}/> Estadísticas</Link>
  </nav>;
}
export function OwnerHeader({titulo,descripcion,actual}:{titulo:string;descripcion:string;actual:string}){
  return <><header className="platform-header"><nav className="platform-top"><Link to="/app"><ArrowLeft size={18}/> MiniLoop</Link><span>Superadministración</span></nav><div className="platform-title"><div><h1>{titulo}</h1><p>{descripcion}</p></div></div></header><PlatformNavigation actual={actual}/></>;
}
export function Metrics({items}:{items:{label:string;value:string|number;detail?:string}[]}){
  return <div className="platform-kpis">{items.map(x=><article key={x.label}><span>{x.label}</span><strong>{x.value}</strong>{x.detail&&<small>{x.detail}</small>}</article>)}</div>;
}
export function EstadoBars({items}:{items:{estado:string;cantidad:number}[]}){
  const total=items.reduce((a,b)=>a+b.cantidad,0);
  return items.length?<div className="owner-bars">{items.map(e=><div key={e.estado}><div><span>{etiqueta(e.estado)}</span><strong>{numero(e.cantidad)} · {porcentajeSobreTotal(e.cantidad,total)??"—"}</strong></div><div className="owner-track"><span style={{width:`${total?100*e.cantidad/total:0}%`}}/></div></div>)}</div>:<p>No hay registros para este filtro.</p>;
}

