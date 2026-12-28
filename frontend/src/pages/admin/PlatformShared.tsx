import { Link } from "react-router-dom";
import { ArrowLeft, Building2, CreditCard, LayoutDashboard, Package, ReceiptText, Store, Truck, Users, Bike, ShieldCheck, Headphones, Activity } from "lucide-react";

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
import { adminGroups, adminGroupFor, adminThemeFor, adminStatusTone } from "../../utils/adminNavigation";
import "../../styles/components/control-plataforma.css";

export function PlatformNavigation({actual}:{actual:string}){
  const group=adminGroupFor(actual);
  const icons={resumen:LayoutDashboard,clientes:Building2,comercial:CreditCard,operaciones:Activity,atencion:Headphones,seguridad:ShieldCheck};
  return <nav className="admin-navigation" data-admin-theme={adminThemeFor(actual)} aria-label="Administración de plataforma">
    <div className="admin-nav-groups">{adminGroups.map(g=>{
      const Icon=icons[g.id];
      return <Link key={g.id} to={g.links[0].path} data-admin-theme={adminThemeFor(g.id)} data-active={g.id===group.id}><Icon size={18}/><span>{g.label}</span></Link>;
    })}</div>
    <div className="admin-nav-links" role="group" aria-label={group.label}>{group.links.map(l=><Link key={l.id} to={l.path} data-admin-theme={adminThemeFor(l.id)} aria-current={actual===l.id?"page":undefined}>{l.label}</Link>)}</div>
  </nav>;
}
export function OwnerHeader({titulo,descripcion,actual}:{titulo:string;descripcion:string;actual:string}){
  return <><header className="platform-header" data-admin-theme={adminThemeFor(actual)}><nav className="platform-top"><Link to="/app"><ArrowLeft size={18}/> MiniLoop</Link><span>Superadministración</span></nav><div className="platform-title"><div><h1>{titulo}</h1><p>{descripcion}</p></div></div></header><PlatformNavigation actual={actual}/></>;
}
export function Metrics({items}:{items:{label:string;value:string|number;detail?:string}[]}){
  return <div className="platform-kpis">{items.map(x=><article key={x.label}><span>{x.label}</span><strong>{x.value}</strong>{x.detail&&<small>{x.detail}</small>}</article>)}</div>;
}
export function EstadoBars({items}:{items:{estado:string;cantidad:number}[]}){
  const total=items.reduce((a,b)=>a+b.cantidad,0);
  return items.length?<div className="owner-bars">{items.map(e=><div key={e.estado}><div><span>{etiqueta(e.estado)}</span><strong>{numero(e.cantidad)} · {porcentajeSobreTotal(e.cantidad,total)??"—"}</strong></div><div className="owner-track" data-tone={adminStatusTone(e.estado)}><span style={{width:`${total?100*e.cantidad/total:0}%`}}/></div></div>)}</div>:<p>No hay registros para este filtro.</p>;
}

