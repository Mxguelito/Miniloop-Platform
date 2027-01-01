import {useEffect,useState} from "react";
import {Link} from "react-router-dom";
import {ArrowLeft,ArrowRight,Award,Bike,CheckCircle2,Flame,LockKeyhole,Orbit,RefreshCw,ShoppingBag,Sparkles,Star,Store,Trophy,type LucideIcon} from "lucide-react";
import {obtenerMisLogrosCompras,type ResumenLogrosCompras} from "../../services/api/orders";
import {obtenerMiPerfilRepartidor,obtenerEstadisticasRepartidor} from "../../services/api/delivery";
import {logrosCompras} from "../../utils/logrosCompras";
import {reconocimientosPulso,trayectoriaPulso} from "../../utils/jornadaDelivery";
import "../../styles/components/vitrina-logros.css";

type Carga<T>={estado:"cargando"}|{estado:"error"}|{estado:"lista";datos:T};
const iconosCompras={ "primer-pedido":ShoppingBag,retiro:Store,delivery:Bike,red:Orbit };
const iconosDelivery:Record<string,LucideIcon>={Chispa:Flame,"Órbita":Orbit,"Constelación":Sparkles,Galaxia:Star};

export function AccesoVitrina(){
  return <Link to="/comercios?vista=logros" className="vitrina-access">
    <span className="vitrina-access-icon"><Trophy size={24} aria-hidden="true"/></span>
    <span><strong>Mi vitrina de logros</strong><small>Tu colección personal</small></span>
    <ArrowRight size={19} aria-hidden="true"/>
  </Link>;
}

function Insignia({Icon,nombre,descripcion,obtenida,area}:{Icon:LucideIcon;nombre:string;descripcion:string;obtenida:boolean;area:"compras"|"delivery"}){
  return <article className="vitrina-medalla" data-earned={obtenida} data-collection={area}>
    <div className="vitrina-medalla-top">
      <span className="vitrina-medalla-icon"><Icon size={30} aria-hidden="true"/></span>
      <span className="vitrina-medalla-estado">{obtenida?<CheckCircle2 size={15}/>:<LockKeyhole size={15}/>} {obtenida?"Obtenida":"Por descubrir"}</span>
    </div>
    <h3>{nombre}</h3><p>{descripcion}</p>
  </article>;
}

export default function VitrinaLogros(){
  const [compras,setCompras]=useState<Carga<ResumenLogrosCompras>>({estado:"cargando"});
  const [delivery,setDelivery]=useState<Carga<number|null>>({estado:"cargando"});
  const [intento,setIntento]=useState(0);
  useEffect(()=>{
    let vigente=true;
    const ctrl=new AbortController(),token=localStorage.getItem("access_token");
    const actual=()=>vigente&&localStorage.getItem("access_token")===token;
    setCompras({estado:"cargando"});setDelivery({estado:"cargando"});
    void obtenerMisLogrosCompras(ctrl.signal).then(datos=>{
      if(actual())setCompras(logrosCompras(datos)?{estado:"lista",datos}:{estado:"error"});
    }).catch(()=>{if(actual())setCompras({estado:"error"});});
    void obtenerMiPerfilRepartidor(ctrl.signal).then(async perfil=>{
      if(!actual())return;
      if(!perfil){setDelivery({estado:"lista",datos:null});return;}
      const stats=await obtenerEstadisticasRepartidor();
      if(actual())setDelivery(trayectoriaPulso(stats.entregas_completadas)?{estado:"lista",datos:stats.entregas_completadas}:{estado:"error"});
    }).catch(()=>{if(actual())setDelivery({estado:"error"});});
    return()=>{vigente=false;ctrl.abort();};
  },[intento]);
  const medallas=compras.estado==="lista"?logrosCompras(compras.datos):null;
  const obtenidas=medallas?.filter(m=>m.obtenido).length??0;
  const niveles=reconocimientosPulso.filter(r=>r.desde>0);
  const entregaCount=delivery.estado==="lista"?delivery.datos:null;
  const deliveryObtenidas=entregaCount===null?0:niveles.filter(r=>entregaCount>=r.desde).length;
  const reintentar=()=>setIntento(x=>x+1);
  return <section className="vitrina-logros" aria-labelledby="vitrina-title">
    <Link className="market-secondary vitrina-back" to="/comercios"><ArrowLeft size={17}/> Volver al mercado</Link>
    <header className="vitrina-hero">
      <div className="vitrina-trophy"><Trophy size={43} aria-hidden="true"/><Sparkles size={19} aria-hidden="true"/></div>
      <div><h2 id="vitrina-title">Mi vitrina de logros</h2><p>Tu historia con AURALOVI, en una colección personal.</p></div>
      {medallas&&delivery.estado==="lista"&&<span className="vitrina-total"><strong>{obtenidas+deliveryObtenidas}</strong><small>insignias obtenidas</small></span>}
      <button className="vitrina-refresh" type="button" onClick={reintentar} disabled={compras.estado==="cargando"||delivery.estado==="cargando"}><RefreshCw size={17}/> Actualizar</button>
    </header>
    <section className="vitrina-section" aria-labelledby="vitrina-compras">
      <div className="vitrina-section-title"><ShoppingBag size={22}/><h2 id="vitrina-compras">Compras</h2>{medallas&&<span>{obtenidas} de {medallas.length}</span>}</div>
      {compras.estado==="cargando"?<p role="status" className="vitrina-info">Consultando tu colección…</p>:!medallas?<div role="alert" className="vitrina-info">No pudimos consultar tus logros de compras. <button type="button" onClick={reintentar}>Reintentar</button></div>:<>
        <div className="vitrina-track"><progress max={medallas.length} value={obtenidas} aria-label="Insignias de compras obtenidas"/><span>{obtenidas===medallas.length?"Colección completa":"Tu colección se completa con compras entregadas"}</span></div>
        <div className="vitrina-grid">{medallas.map(m=><Insignia key={m.id} Icon={iconosCompras[m.id]} nombre={m.nombre} descripcion={m.descripcion} obtenida={m.obtenido} area="compras"/>)}</div>
      </>}
    </section>
    {delivery.estado!=="lista"||entregaCount!==null?<section className="vitrina-section" data-collection="delivery" aria-labelledby="vitrina-delivery">
      <div className="vitrina-section-title"><Bike size={23}/><h2 id="vitrina-delivery">Delivery</h2>{entregaCount!==null&&<span>{deliveryObtenidas} de {niveles.length}</span>}</div>
      {delivery.estado==="cargando"?<p className="vitrina-info" role="status">Consultando tu trayectoria Delivery…</p>:delivery.estado==="error"?<div className="vitrina-info" role="alert">No pudimos consultar tu trayectoria Delivery. <button type="button" onClick={reintentar}>Reintentar</button></div>:entregaCount!==null&&<>
        <div className="vitrina-track"><progress max={niveles.length} value={deliveryObtenidas} aria-label="Insignias de Delivery obtenidas"/><span>{entregaCount.toLocaleString("es-AR")} {entregaCount===1?"entrega completada":"entregas completadas"}</span></div>
        <div className="vitrina-grid">{niveles.map(n=><Insignia key={n.nombre} Icon={iconosDelivery[n.nombre]} nombre={n.nombre} descripcion={`${n.desde} ${n.desde===1?"entrega completada":"entregas completadas"}`} obtenida={entregaCount>=n.desde} area="delivery"/>)}</div>
        <Link className="vitrina-delivery-link" to="/delivery">Ver mi jornada <ArrowRight size={16}/></Link>
      </>}
    </section>:null}
    <footer className="vitrina-note"><Award size={19}/><p>Reconocimientos privados y visuales. No son dinero, descuentos ni puntos canjeables; no dependen del importe ni de fechas límite.</p></footer>
  </section>;
}
