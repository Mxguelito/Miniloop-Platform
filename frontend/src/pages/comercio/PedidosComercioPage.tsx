import BrandMark from "../../components/branding/BrandMark";
import ConfirmationDialog, { useConfirmation } from "../../components/ui/ConfirmationDialog";
import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Bike, Clock, Package, RefreshCw, Search, Store, CheckCircle2, ClipboardList, CookingPot, PackageCheck, History, Layers, CircleDot } from "lucide-react";
import { cambiarEstadoPedido, listarPedidosComercio, type Pedido } from "../../services/api";
import PageContainer from "../../components/ui/PageContainer";
import LoadingState from "../../components/ui/LoadingState";
import StatusBadge from "../../components/ui/StatusBadge";
import { esPedidoAbierto, filtrarPedidos, siguienteAccionPedido, type FiltroPedido } from "../../utils/operacionComercial";

const filtros = [{valor:"ABIERTOS",nombre:"En curso",icon:CircleDot},{valor:"PENDIENTE",nombre:"Nuevos",icon:ClipboardList},{valor:"PREPARANDO",nombre:"Preparando",icon:CookingPot},{valor:"LISTO",nombre:"Listos",icon:PackageCheck},{valor:"HISTORIAL",nombre:"Historial",icon:History},{valor:"TODOS",nombre:"Todos",icon:Layers}] as const;
const moneda=(v:number)=>Number(v).toLocaleString("es-AR",{style:"currency",currency:"ARS"});
const fecha=(v:string)=>new Date(v).toLocaleString("es-AR",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"});
const mensaje=(e:unknown)=>e instanceof Error?e.message:"No pudimos completar la operación.";
export default function PedidosComercioPage(){const {id}=useParams();return <BandejaPedidos key={id} comercioId={Number(id)}/>;}
function BandejaPedidos({comercioId}:{comercioId:number}){
  const confirmation = useConfirmation();
  const [pedidos,setPedidos]=useState<Pedido[]|null>(null);
  const [filtro,setFiltro]=useState<FiltroPedido>("ABIERTOS");
  const [busqueda,setBusqueda]=useState("");
  const [cargando,setCargando]=useState(true);
  const [error,setError]=useState("");
  const [aviso,setAviso]=useState("");
  const [ocupado,setOcupado]=useState<number|null>(null);
  const [revision,setRevision]=useState(0);
  const operando=useRef(false);
  useEffect(()=>{
    let vigente=true;
    setCargando(true);setError("");
    listarPedidosComercio(comercioId).then(p=>{if(vigente)setPedidos(p);}).catch(e=>{if(vigente){setPedidos(null);setError(mensaje(e));}}).finally(()=>{if(vigente)setCargando(false);});
    return()=>{vigente=false;};
  },[comercioId,revision]);
  async function avanzar(p:Pedido){
    const accion=siguienteAccionPedido(p);
    if(!accion||operando.current||cargando)return;
    if(accion.estado==="ENTREGADO"&&!await confirmation.ask({title:"Confirmar entrega",message:"Confirmá únicamente si el cliente recibió físicamente todos los productos. El pedido quedará registrado como entregado.",detail:`Pedido #${p.id} · Retiro en el local`,confirmLabel:"Confirmar entrega"}))return;
    operando.current=true;setOcupado(p.id);setError("");setAviso("");
    try{
      const actualizado=await cambiarEstadoPedido(p.id,accion.estado);
      setPedidos(lista=>lista?.map(item=>item.id===p.id?actualizado:item)??null);
      setAviso(`Pedido #${p.id} · ${actualizado.estado==="PREPARANDO"?"En preparación":actualizado.estado==="LISTO"?(actualizado.tipo_entrega==="DELIVERY"?"Listo para envío":"Listo para retirar"):actualizado.estado==="ENTREGADO"?"Entregado":"Actualizado"}`);
    }catch(e){setError(mensaje(e));}
    finally{operando.current=false;setOcupado(null);}
  }
  const visibles=filtrarPedidos(pedidos??[],filtro,busqueda);
  const contar=(valor:FiltroPedido)=>pedidos===null?"—":filtrarPedidos(pedidos,valor,"").length;
  const ruta=`/mis-comercios/${comercioId}`;
  return <PageContainer className="merchant-console merchant-console-container merchant-operaciones merchant-order-workspace">
    <ConfirmationDialog {...confirmation}/>
    <nav className="merchant-console-nav"><Link className="commerce-action" to={ruta}><ArrowLeft size={19}/> Mi negocio</Link><BrandMark className="auralovi-mark--nav" /><button className="commerce-action commerce-action--outline" disabled={cargando||ocupado!==null} onClick={()=>setRevision(n=>n+1)}><RefreshCw size={18}/> Actualizar</button></nav>
    <header className="merchant-console-hero"><span className="merchant-console-icon"><Package size={29}/></span><div><h1>Pedidos recibidos</h1><p>Atendé los pedidos en curso y revisá el historial.</p></div></header>
    <section className="merchant-console-panel" aria-label="Bandeja de pedidos">
      <div className="merchant-order-filters" aria-label="Filtrar pedidos">{filtros.map(f=><button key={f.valor} type="button" aria-pressed={filtro===f.valor} onClick={()=>setFiltro(f.valor)}><span><f.icon size={16}/>{f.nombre}</span><strong>{contar(f.valor)}</strong></button>)}</div>
      <label className="merchant-order-search"><Search size={18}/><input aria-label="Buscar por número de pedido o comprador" placeholder="Número de pedido o comprador" value={busqueda} onChange={e=>setBusqueda(e.target.value)}/></label>
      {aviso&&<p role="status" className="merchant-order-update"><CheckCircle2 size={21}/><span>{aviso}</span></p>}
      {error&&<p role="alert" className="merchant-console-error">{error}</p>}
      {cargando?<LoadingState message="Actualizando pedidos…"/>:pedidos===null?<div className="merchant-order-empty"><h2>No pudimos consultar los pedidos</h2><button className="commerce-action" onClick={()=>setRevision(n=>n+1)}>Reintentar</button></div>:visibles.length===0?<div className="merchant-order-empty"><Package size={32}/><h2>{pedidos.length===0?"Todavía no recibiste pedidos":filtro==="ABIERTOS"&&!busqueda?"Estás al día":"No hay coincidencias"}</h2><p>{pedidos.length===0?"Los nuevos pedidos aparecerán acá.":"Podés cambiar el filtro o consultar el historial."}</p>{pedidos.length>0&&<button className="commerce-action commerce-action--outline" onClick={()=>{setFiltro("TODOS");setBusqueda("");}}>Ver todos</button>}</div>:<>
        <p className="merchant-order-count">{visibles.length} {visibles.length===1?"pedido":"pedidos"} · {filtro==="HISTORIAL"?"más recientes primero":"en curso, más antiguos primero"}</p>
        <div className="merchant-order-grid">{visibles.map(p=>{const accion=siguienteAccionPedido(p);const delivery=p.tipo_entrega==="DELIVERY";return <article className="merchant-order-row" data-order-state={p.estado} key={p.id}>
          <div className="merchant-order-row-head"><div><span>Pedido #{p.id}</span><h2>{p.usuario.nombre}</h2></div><StatusBadge status={p.estado} label={delivery&&p.estado==="LISTO"?"Listo para envío":undefined}/></div>
          <div className="merchant-order-meta"><span>{delivery?<Bike size={17}/>:<Store size={17}/>} {delivery?"Delivery":p.tipo_entrega==="RETIRO"?"Retiro en local":"Tipo sin identificar"}</span><span><Clock size={17}/> {fecha(p.fecha_creacion)}</span></div>
          <div className="merchant-order-money"><span>Total del pedido</span><strong className="merchant-order-total">{moneda(p.total)}</strong></div>
          {delivery&&esPedidoAbierto(p.estado)&&p.estado!=="PENDIENTE"&&<p className="merchant-order-handoff">Gestioná las confirmaciones del repartidor desde el detalle.</p>}
          <div className="merchant-order-actions"><Link className={`commerce-action ${accion?"commerce-action--outline":""}`} to={`${ruta}/pedidos/${p.id}`}>Ver pedido <ArrowRight size={17}/></Link>{accion&&<button className="commerce-action" disabled={ocupado!==null} onClick={()=>void avanzar(p)}>{ocupado===p.id?"Actualizando…":accion.texto}</button>}</div>
        </article>;})}</div>
      </>}
    </section>
  </PageContainer>;
}
