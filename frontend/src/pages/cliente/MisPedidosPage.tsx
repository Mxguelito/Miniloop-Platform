import BrandMark from "../../components/branding/BrandMark";
import pedidos3d from "../../assets/dashboard/pedidos-3d.webp";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ShoppingBag, RefreshCw } from "lucide-react";
import { listarMisPedidos, type Pedido } from "../../services/api";
import LoadingState from "../../components/ui/LoadingState";
import PageContainer from "../../components/ui/PageContainer";
import OrderCard from "../../components/orders/OrderCard";
import { AccesoVitrina } from "../../components/commerce/VitrinaLogros";
import "../../styles/components/mobile-workspaces.css";

export default function MisPedidosPage(){
 const [pedidos,setPedidos]=useState<Pedido[]>([]);
 const [cargando,setCargando]=useState(true),[error,setError]=useState(""),[revision,setRevision]=useState(0);
 useEffect(()=>{
   let vigente=true;setCargando(true);setError("");
   listarMisPedidos().then(data=>{if(vigente)setPedidos(data);})
    .catch(e=>{if(vigente){setPedidos([]);setError(e instanceof Error?e.message:"No pudimos cargar tus pedidos.");}})
    .finally(()=>{if(vigente)setCargando(false);});
   return()=>{vigente=false;};
 },[revision]);
 return <PageContainer className="mobile-workspace orders-workspace">
   <nav className="flow-nav"><Link className="flow-back" to="/app"><ArrowLeft size={17}/> Inicio</Link><button className="flow-back" disabled={cargando} onClick={()=>setRevision(x=>x+1)}><RefreshCw size={17}/> Actualizar</button></nav>
   <header className="flow-header"><img className="module-hero-art" src={pedidos3d} alt=""/><div><div className="auralovi-heading-row"><h1>Mis pedidos</h1><BrandMark /></div><p>Seguí el estado de tus compras y entregas.</p></div></header>
   <AccesoVitrina/>
   {cargando?<LoadingState message="Consultando pedidos…"/>:error?<div className="flow-empty" role="alert"><h2>No pudimos cargar tus pedidos</h2><p>{error}</p><button className="flow-primary" onClick={()=>setRevision(x=>x+1)}>Reintentar</button></div>:pedidos.length===0?<div className="flow-empty"><span className="flow-icon"><ShoppingBag size={28}/></span><h2>Todavía no hiciste pedidos</h2><p>Cuando compres en un comercio, acá podrás seguir tu pedido desde la preparación hasta la entrega.</p><Link className="flow-primary" data-destination="comercio" to="/comercios">Explorar comercios</Link></div>:<section className="customer-orders-section"><div className="flow-results"><h2>Historial de compras</h2><span>{pedidos.length} {pedidos.length===1?"pedido":"pedidos"}</span></div><div className="orders-list">{pedidos.map(p=><OrderCard key={p.id} pedido={p}/>)}</div></section>}
 </PageContainer>;
}
