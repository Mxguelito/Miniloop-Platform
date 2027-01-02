import BrandMark from "../../components/branding/BrandMark";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, BarChart3, Eye, MapPin, Pause, Play, RefreshCw, ShoppingBag, Tag, Wallet } from "lucide-react";
import { listarMisComercios, actualizarDisponibilidadPedidos, type Comercio } from "../../services/api";
import { obtenerResumenComercial, type ResumenComercial } from "../../services/api/resumen-comercial";
import { estadoComercio } from "../../utils/estadoComercio";
import PageContainer from "../../components/ui/PageContainer";
import LoadingState from "../../components/ui/LoadingState";
import FotoComercio from "../../components/commerce/FotoComercio";
import EditarFotoComercio from "../../components/commerce/EditarFotoComercio";
import productos3d from "../../assets/merchant/productos-3d.webp";
import pedidos3d from "../../assets/merchant/mis-pedidos-3d.webp";

const moneda = (valor: string) => Number(valor).toLocaleString("es-AR", {style:"currency",currency:"ARS"});
const mensaje = (e:unknown, fallback:string) => e instanceof Error ? e.message : fallback;

export default function MiComercioPage() {
  const {id}=useParams();
  return <PanelComercio key={id} comercioId={Number(id)}/>;
}

function PanelComercio({comercioId}:{comercioId:number}) {
  const [comercio,setComercio]=useState<Comercio|null>(null);
  const [resumen,setResumen]=useState<ResumenComercial|null>(null);
  const [cargando,setCargando]=useState(true);
  const [cargandoResumen,setCargandoResumen]=useState(false);
  const [error,setError]=useState("");
  const [errorResumen,setErrorResumen]=useState("");
  const [errorAccion,setErrorAccion]=useState("");
  const [aviso,setAviso]=useState("");
  const [ocupado,setOcupado]=useState(false);
  const [fotoOcupada,setFotoOcupada]=useState(false);
  const [revision,setRevision]=useState(0);
  const [revisionResumen,setRevisionResumen]=useState(0);

  useEffect(()=>{
    let vigente=true;
    setCargando(true);setError("");
    listarMisComercios().then(lista=>{
      if(!vigente)return;
      const c=lista.find(c=>c.id===comercioId);
      if(!c)throw new Error("No tenés acceso a este negocio.");
      setComercio(c);
    }).catch(e=>{if(vigente){setComercio(null);setError(mensaje(e,"No pudimos abrir tu negocio."));}})
      .finally(()=>{if(vigente)setCargando(false);});
    return()=>{vigente=false;};
  },[comercioId,revision]);

  const autorizado=comercio!==null;
  useEffect(()=>{
    if(!autorizado)return;
    const ctrl=new AbortController();
    setCargandoResumen(true);setErrorResumen("");
    obtenerResumenComercial(comercioId,undefined,ctrl.signal)
      .then(r=>{if(!ctrl.signal.aborted)setResumen(r);})
      .catch(e=>{if(!ctrl.signal.aborted){setResumen(null);setErrorResumen(mensaje(e,"No pudimos consultar los indicadores."));}})
      .finally(()=>{if(!ctrl.signal.aborted)setCargandoResumen(false);});
    return()=>ctrl.abort();
  },[comercioId,autorizado,revisionResumen]);

  const estado=comercio?estadoComercio(comercio):null;
  const recibe=estado?.recibe??false;
  const activo=estado?.activo??false;
  async function alternar(){
    if(!comercio||ocupado||fotoOcupada||!activo)return;
    setOcupado(true);setErrorAccion("");setAviso("");
    try{
      const c=await actualizarDisponibilidadPedidos(comercio.id,recibe?"PAUSADO":"RECIBIENDO_PEDIDOS");
      setComercio(c);
      setAviso(c.disponibilidad_pedidos==="RECIBIENDO_PEDIDOS"?"Tu negocio recibe nuevos pedidos.":"Nuevos pedidos pausados. Los pedidos en curso siguen disponibles.");
    }catch(e){setErrorAccion(mensaje(e,"No pudimos cambiar la disponibilidad."));}
    finally{setOcupado(false);}
  }

  const ruta=`/mis-comercios/${comercioId}`;
  return <div className="merchant-console"><PageContainer className="merchant-console-container">
    <nav className="merchant-console-nav" aria-label="Navegación del negocio">
      <Link className="commerce-action" to="/comercios?vista=negocio"><ArrowLeft size={19}/> Mis negocios</Link>
      <BrandMark className="auralovi-mark--nav" />
      {comercio&&activo&&<Link className="commerce-action commerce-action--outline" to={`/comercios/${comercioId}`} state={{desdeMiNegocio:true}}><Eye size={18}/> Ver tienda</Link>}
    </nav>
    {cargando?<LoadingState message="Cargando tu negocio…"/>:error||!comercio?<section className="merchant-console-panel" role="alert">
      <h1>No pudimos abrir tu negocio</h1><p>{error||"Comercio no encontrado."}</p>
      <button className="commerce-action" onClick={()=>setRevision(n=>n+1)}>Reintentar</button>
    </section>:<>
      <header className="merchant-console-hero">
        <FotoComercio id={comercio.id} nombre={comercio.nombre} categoria={comercio.categoria} version={comercio.foto_perfil_version} large/>
        <div><span className="merchant-console-kicker">Mi negocio · {comercio.categoria}</span><h1>{comercio.nombre}</h1><p><MapPin size={16}/>{comercio.direccion}</p></div>
      </header>
      <EditarFotoComercio comercio={comercio} disabled={ocupado} onBusy={setFotoOcupada} onChange={c=>setComercio(prev=>prev?{...prev,foto_perfil_version:c.foto_perfil_version}:c)}/>
      <section className="merchant-console-panel merchant-console-status" aria-label="Disponibilidad del comercio">
        <div><span className="merchant-console-pill" data-open={activo&&recibe}>{estado?.etiqueta}</span>
          <p>{!activo?"El comercio no está habilitado para recibir pedidos.":recibe?"Podés pausar nuevas compras sin perder los pedidos en curso.":"Reactivá la recepción cuando estés listo para vender."}</p></div>
        <button className={`commerce-action ${recibe?"commerce-action--outline":""}`} disabled={ocupado||fotoOcupada||!activo} onClick={()=>void alternar()}>
          {recibe?<Pause size={18}/>:<Play size={18}/>} {ocupado?"Actualizando…":recibe?"Pausar pedidos":"Recibir pedidos"}
        </button>
        {aviso&&<p className="merchant-console-success" role="status">{aviso}</p>}
        {errorAccion&&<p className="merchant-console-error" role="alert">{errorAccion}</p>}
      </section>
      <section className="merchant-console-panel" aria-label="Actividad del negocio">
        <div className="merchant-console-sectionhead"><div><h2>Actividad del negocio</h2><p>Pedidos e inventario actuales · ventas últimos 7 días</p></div><button className="commerce-action commerce-action--outline commerce-action--icon" aria-label="Actualizar actividad" disabled={cargandoResumen} onClick={()=>setRevisionResumen(n=>n+1)}><RefreshCw size={19}/></button></div>
        {errorResumen&&<p role="alert" className="merchant-console-error">{errorResumen}</p>}
        {cargandoResumen&&<p role="status">Actualizando indicadores…</p>}
        <div className="merchant-console-metrics">
          <Link to={ruta+"/pedidos"}><span>Pedidos abiertos</span><strong>{resumen?.pedidos_abiertos??"—"}</strong><small>Ver pedidos <ArrowRight size={14}/></small></Link>
          <Link to={ruta+"/productos?stock=alertas"}><span>Alertas de stock</span><strong>{resumen?resumen.productos_agotados+resumen.productos_stock_bajo:"—"}</strong><small>Revisar inventario <ArrowRight size={14}/></small></Link>
          <Link to={ruta+"/ventas"}><span>Ventas presenciales</span><strong>{resumen?.ventas_presenciales??"—"}</strong><small>Ver ventas <ArrowRight size={14}/></small></Link>
          <Link to={ruta+"/resumen"}><span>Cobros presenciales</span><strong>{resumen?moneda(resumen.cobros_presenciales):"—"}</strong><small>Ver resumen <ArrowRight size={14}/></small></Link>
        </div>
        {resumen&&resumen.productos_activos===0&&<div className="merchant-console-guidance"><ShoppingBag size={21}/><div><strong>Publicá un producto</strong><p>Tu tienda todavía no tiene productos activos. Agregá nombre, precio, stock y una foto real.</p></div><Link className="commerce-action" to={ruta+"/productos"}>Ir a productos <ArrowRight size={16}/></Link></div>}
      </section>
      <section className="merchant-console-tools">
        <h2>Gestioná tu negocio</h2>
        <div className="merchant-console-toolsgrid">
          <Link className="merchant-console-tool" to={ruta+"/pedidos"}><img src={pedidos3d} alt=""/><div><h3>Pedidos online</h3><p>Confirmá, prepará y entregá.</p></div>{!!resumen?.pedidos_abiertos&&<b className="merchant-console-count">{resumen.pedidos_abiertos}</b>}<ArrowRight size={20}/></Link>
          <Link className="merchant-console-tool" to={ruta+"/productos"}><img src={productos3d} alt=""/><div><h3>Productos y stock</h3><p>Actualizá precios, fotos y existencias.</p></div><ArrowRight size={20}/></Link>
          <Link className="merchant-console-tool" to={ruta+"/ventas"}><span className="merchant-console-icon"><Wallet size={25}/></span><div><h3>Ventas presenciales</h3><p>Registrá ventas y cobros de tu local.</p></div><ArrowRight size={20}/></Link>
          <Link className="merchant-console-tool" to={ruta+"/promocion"}><span className="merchant-console-icon"><Tag size={25}/></span><div><h3>Beneficios para vecinos</h3><p>Publicá promociones para tu comunidad.</p></div><ArrowRight size={20}/></Link>
          <Link className="merchant-console-tool" to={ruta+"/resumen"}><span className="merchant-console-icon"><BarChart3 size={25}/></span><div><h3>Resumen comercial</h3><p>Consultá cobros, ventas y reposición.</p></div><ArrowRight size={20}/></Link>
        </div>
      </section>
    </>}
  </PageContainer></div>;
}
