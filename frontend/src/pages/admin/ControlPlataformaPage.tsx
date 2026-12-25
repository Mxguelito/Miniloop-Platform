import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Activity, ArrowLeft, ArrowRight, BarChart3, Bike, Building2, CircleAlert, CreditCard, MapPin, RefreshCw, ShoppingBag, Store, Users } from "lucide-react";
import PageContainer from "../../components/ui/PageContainer";
import { obtenerControlPlataforma, type ControlPlataforma } from "../../services/api/control-plataforma";
import "../../styles/components/control-plataforma.css";
import { PlatformNavigation } from "./PlatformShared";

const numero=(n:number)=>n.toLocaleString("es-AR");
const moneda=(n:string,c:string)=>Number(n).toLocaleString("es-AR",{style:"currency",currency:c});

export default function ControlPlataformaPage(){
  const [datos,setDatos]=useState<ControlPlataforma|null>(null);
  const [error,setError]=useState("");
  const [cargando,setCargando]=useState(true);
  const [revision,setRevision]=useState(0);
  useEffect(()=>{
    const ctrl=new AbortController();
    setCargando(true);setError("");
    obtenerControlPlataforma(ctrl.signal).then(r=>{if(!ctrl.signal.aborted)setDatos(r);})
      .catch(e=>{if(!ctrl.signal.aborted){setDatos(null);setError(e instanceof Error?e.message:"No pudimos cargar el resumen.");}})
      .finally(()=>{if(!ctrl.signal.aborted)setCargando(false);});
    return()=>ctrl.abort();
  },[revision]);

  const alertas=datos?[
    {nombre:"Reclamos de pedidos pendientes",valor:datos.reclamos_pendientes,link:"/admin/soporte"},
    {nombre:"Incidencias abiertas",valor:datos.incidencias_abiertas,link:"/admin/delivery"},
    {nombre:"Entregas sin asignar",valor:datos.entregas_sin_repartidor,link:"/admin/gestion/entregas?mes=todo&estado=SIN_ASIGNAR"},
    {nombre:"Comercios sin zona activa",valor:datos.comercios_sin_zona_activa,link:"/admin/gestion/comercios?estado=SIN_ZONA_ACTIVA"},
    {nombre:"Suscripciones que vencen en 7 días",valor:datos.suscripciones_vencen_7_dias,link:"/admin/gestion/suscripciones?estado=POR_VENCER"},
  ]:[];
  const kpis=datos?[
    {nombre:"Usuarios activos",valor:datos.usuarios_activos,icono:Users},
    {nombre:"Consorcios activos",valor:datos.consorcios_activos,icono:Building2},
    {nombre:"Comercios activos",valor:datos.comercios_activos,icono:Store},
    {nombre:"Pedidos creados hoy",valor:datos.pedidos_hoy,icono:ShoppingBag},
  ]:[];
  return <div className="platform-control"><PageContainer className="platform-container">
    <header className="platform-header">
      <nav className="platform-top"><Link to="/app"><ArrowLeft size={18}/> MiniLoop</Link><span>Superadministración</span></nav>
      <div className="platform-title"><div><h1>Centro de control</h1><p>El estado de MiniLoop, en una sola vista.</p></div>
        <button className="platform-refresh" aria-label="Actualizar indicadores" disabled={cargando} onClick={()=>setRevision(n=>n+1)}><RefreshCw size={19}/><span>Actualizar</span></button>
      </div>
      {datos&&<p className="platform-timestamp">Actualizado: {new Date(datos.actualizado_en).toLocaleString("es-AR",{timeZone:"America/Argentina/Buenos_Aires",dateStyle:"short",timeStyle:"short"})} (Argentina)</p>}
    </header>
    <PlatformNavigation actual="inicio"/>
    <nav className="platform-nav" aria-label="Herramientas del propietario">
      {[
        {titulo:"Torre de control",texto:"Demoras, riesgos y calidad",link:"/admin/operaciones",icono:Activity},
        {titulo:"Zonas comerciales",texto:"Cobertura y altas",link:"/admin/zonas",icono:MapPin},
        {titulo:"Atención al cliente",texto:"Reclamos y seguimiento",link:"/admin/soporte",icono:CircleAlert},
        {titulo:"Delivery",texto:"Incidencias y atención",link:"/admin/delivery",icono:Bike},
        {titulo:"Estadísticas",texto:"Análisis y evolución",link:"/admin/estadisticas",icono:BarChart3},
      ].map(({titulo,texto,link,icono:Icono})=><Link key={link} to={link}><span className="platform-nav-icon"><Icono size={22}/></span><span><strong>{titulo}</strong><small>{texto}</small></span><ArrowRight size={18}/></Link>)}
    </nav>
    {cargando&&<p className="platform-note" role="status">Consultando indicadores…</p>}
    {error&&<div className="platform-error" role="alert">{error} <button onClick={()=>setRevision(n=>n+1)}>Reintentar</button></div>}
    {datos&&<>
      <section className="platform-section"><h2>Comunidad y actividad</h2>
        <div className="platform-kpis">{kpis.map(({nombre,valor,icono:Icono})=><article key={nombre}><Icono size={22}/><span>{nombre}</span><strong>{numero(valor)}</strong></article>)}</div>
      </section>
      <div className="platform-two">
        <section className="platform-panel"><h2><CircleAlert size={20}/> Atención operativa</h2>
          <p>Indicadores que requieren revisión.</p>
          <div className="platform-alerts">{alertas.map(a=><div key={a.nombre}><span>{a.nombre}</span><strong data-alert={a.valor>0}>{numero(a.valor)}</strong>{a.link&&<Link to={a.link} aria-label={`Abrir ${a.nombre}`}><ArrowRight size={17}/></Link>}</div>)}</div>
          <small>{numero(datos.pedidos_abiertos)} pedidos en preparación o pendientes de completar.</small>
          <Link className="platform-link" to="/admin/operaciones">Abrir torre de control <ArrowRight size={16}/></Link>
        </section>
        <section className="platform-panel"><h2><CreditCard size={20}/> Suscripciones</h2>
          <div className="platform-sub-count"><strong>{numero(datos.suscripciones_vigentes)}</strong><span>Suscripciones vigentes</span></div>
          <h3>Cobros registrados este mes</h3>
          <div className="platform-money">{datos.cobros_suscripcion_mes.length?datos.cobros_suscripcion_mes.map(c=><div key={c.moneda}><strong>{moneda(c.importe,c.moneda)}</strong><small>{c.moneda} · {numero(c.cantidad)} cobros</small></div>):<p>No hay cobros de suscripción registrados en el mes.</p>}</div>
          <Link className="platform-link" to="/admin/gestion/cobros">Ver registro de cobros <ArrowRight size={16}/></Link><small>Importes brutos registrados. No representan ganancias netas, saldo bancario ni fondos de expensas.</small>
        </section>
      </div>
      <section className="platform-panel"><h2><Activity size={20}/> Actividad comercial del mes</h2>
        <p>Pedidos creados en {datos.periodo}, según su estado actual.</p>
        <div className="platform-order-grid"><div><strong>{numero(datos.pedidos_mes)}</strong><span>Creados</span></div><div><strong>{numero(datos.pedidos_mes_entregados)}</strong><span>Entregados</span></div><div><strong>{numero(datos.pedidos_mes_cancelados)}</strong><span>Cancelados</span></div></div>
        {datos.pedidos_mes>0&&<div className="platform-order-track" role="img" aria-label={`${datos.pedidos_mes_entregados} entregados de ${datos.pedidos_mes} creados`}><span style={{width:`${100*datos.pedidos_mes_entregados/datos.pedidos_mes}%`}}/><span style={{width:`${100*datos.pedidos_mes_cancelados/datos.pedidos_mes}%`}}/></div>}
        <Link className="platform-link" to="/admin/estadisticas">Ver estadísticas detalladas <ArrowRight size={16}/></Link>
      </section>
      <section className="platform-panel"><div className="platform-panel-title"><h2><MapPin size={20}/> Cobertura comercial</h2><span>{numero(datos.zonas_activas)} zonas activas</span></div>
        {datos.cobertura.length===0?<p>No hay zonas activas. Creá la primera para organizar el barrio.</p>:<div className="platform-zone-list">{datos.cobertura.map(z=><article key={z.zona_id}><h3>{z.nombre}</h3><div><span><Store size={16}/> {numero(z.comercios)} comercios</span><span><Building2 size={16}/> {numero(z.consorcios)} consorcios</span><span><Bike size={16}/> {numero(z.repartidores)} repartidores</span></div></article>)}</div>}
        <small>Perfiles activos y consorcios vinculados; no indica ubicación GPS ni repartidores libres en tiempo real.</small>
        <Link className="platform-link" to="/admin/zonas">Gestionar zonas <ArrowRight size={16}/></Link>
      </section>
    </>}
  </PageContainer></div>;
}
