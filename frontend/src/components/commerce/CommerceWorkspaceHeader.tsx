import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
export default function CommerceWorkspaceHeader({id,title,description,icon,action}:{id:number;title:string;description:string;icon:ReactNode;action?:ReactNode}){
  return <>
    <nav className="merchant-console-nav" aria-label="Navegación del negocio"><Link className="commerce-action" to={`/mis-comercios/${id}`}><ArrowLeft size={19}/> Mi negocio</Link>{action}</nav>
    <header className="merchant-console-hero merchant-workspace-hero"><span className="merchant-console-icon">{icon}</span><div><h1>{title}</h1><p>{description}</p></div></header>
  </>;
}
