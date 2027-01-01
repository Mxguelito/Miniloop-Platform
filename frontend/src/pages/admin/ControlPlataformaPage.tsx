import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Activity, ArrowRight, Bike, Building2, CircleAlert, CreditCard, MapPin, RefreshCw, ShoppingBag, Store, Users } from "lucide-react";
import PageContainer from "../../components/ui/PageContainer";
import { obtenerControlPlataforma, type ControlPlataforma } from "../../services/api/control-plataforma";
import "../../styles/components/control-plataforma.css";
import { adminThemeFor } from "../../utils/adminNavigation";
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
    {nombre:"Incidencias de delivery abiertas",valor:datos.incidencias_abiertas,link:"/admin/delivery"},
    {nombre:"Entregas sin asignar",valor:datos.entregas_sin_repartidor,link:"/admin/gestion/entregas?mes=todo&estado=SIN_ASIGNAR"},
    {nombre:"Comercios sin zona activa",valor:datos.comercios_sin_zona_activa,link:"/admin/gestion/comercios?estado=SIN_ZONA_ACTIVA"},
    {nombre:"Suscripciones que vencen en 7 días",valor:datos.suscripciones_vencen_7_dias,link:"/admin/gestion/suscripciones?estado=POR_VENCER"},
  ]:[];
  const kpis=datos?[
    {nombre:"Usuarios activos",valor:datos.usuarios_activos,icono:Users,link:"/admin/gestion/usuarios"},
    {nombre:"Consorcios activos",valor:datos.consorcios_activos,icono:Building2,link:"/admin/gestion/consorcios"},
    {nombre:"Comercios activos",valor:datos.comercios_activos,icono:Store,link:"/admin/gestion/comercios"},
    {nombre:"Pedidos creados hoy",valor:datos.pedidos_hoy,icono:ShoppingBag,link:"/admin/gestion/pedidos"},
  ]:[];
  return <div className="platform-control"><PageContainer className="platform-container">
    <header className="platform-header">

      <div className="platform-title"><div><h1>Centro de control</h1><p>El estado de AURALOVI, en una sola vista.</p></div>
        <button className="platform-refresh" aria-label="Actualizar indicadores" disabled={cargando} onClick={()=>setRevision(n=>n+1)}><RefreshCw size={19}/><span>Actualizar</span></button>
      </div>
      {datos&&<p className="platform-timestamp">Actualizado: {new Date(datos.actualizado_en).toLocaleString("es-AR",{timeZone:"America/Argentina/Buenos_Aires",dateStyle:"short",timeStyle:"short"})} (Argentina)</p>}
    </header>
    <PlatformNavigation actual="inicio"/>
    {cargando&&<p className="platform-note" role="status">Consultando indicadores…</p>}
    {error&&<div className="platform-error" role="alert">{error} <button onClick={()=>setRevision(n=>n+1)}>Reintentar</button></div>}
    {datos&&<>
      <section className="platform-section"><h2>Indicadores principales</h2>
        <div className="platform-kpis">{kpis.map(({nombre,valor,icono:Icono,link})=><article key={nombre} data-admin-theme={adminThemeFor(link.split("/").at(-1)??"")}><Link className="admin-kpi-link" to={link}><Icono size={20}/><span>{nombre}</span><strong>{numero(valor)}</strong><ArrowRight size={16} className="admin-kpi-arrow"/></Link></article>)}</div>
      </section>
      <div className="platform-two">
        <section className="platform-panel"><h2><CircleAlert size={20}/> Pendientes de atención</h2>
          <p>Revisá los casos desde su área correspondiente.</p>
          <div className="platform-alerts">{alertas.map(a=><div key={a.nombre}><span>{a.nombre}</span><strong data-alert={a.valor>0}>{numero(a.valor)}</strong>{a.link&&<Link to={a.link} aria-label={`Abrir ${a.nombre}`}><ArrowRight size={17}/></Link>}</div>)}</div>
          <small>{numero(datos.pedidos_abiertos)} pedidos en preparación o pendientes de completar.</small>
          <Link className="platform-link" to="/admin/operaciones">Abrir torre de control <ArrowRight size={16}/></Link>
        </section>
        <section className="platform-panel" data-admin-theme="finance"><h2><CreditCard size={20}/> Suscripciones</h2>
          <div className="platform-sub-count"><strong>{numero(datos.suscripciones_vigentes)}</strong><span>Suscripciones vigentes</span></div>
          <h3>Cobros registrados este mes</h3>
          <div className="platform-money">{datos.cobros_suscripcion_mes.length?datos.cobros_suscripcion_mes.map(c=><div key={c.moneda}><strong>{moneda(c.importe,c.moneda)}</strong><small>{c.moneda} · {numero(c.cantidad)} cobros</small></div>):<p>No hay cobros de suscripción registrados en el mes.</p>}</div>
          <Link className="platform-link" to="/admin/gestion/cobros">Ver registro de cobros <ArrowRight size={16}/></Link><small>Importes brutos registrados. No representan ganancias netas, saldo bancario ni fondos de expensas.</small>
        </section>
      </div>
      <section className="platform-panel" data-admin-theme="orders"><h2><Activity size={20}/> Actividad comercial del mes</h2>
        <p>Pedidos creados en {datos.periodo}, según su estado actual.</p>
        <div className="platform-order-grid"><div><strong>{numero(datos.pedidos_mes)}</strong><span>Creados</span></div><div><strong>{numero(datos.pedidos_mes_entregados)}</strong><span>Entregados</span></div><div><strong>{numero(datos.pedidos_mes_cancelados)}</strong><span>Cancelados</span></div></div>
        {datos.pedidos_mes>0&&<div className="platform-order-track" role="img" aria-label={`${datos.pedidos_mes_entregados} entregados de ${datos.pedidos_mes} creados`}><span style={{width:`${100*datos.pedidos_mes_entregados/datos.pedidos_mes}%`}}/><span style={{width:`${100*datos.pedidos_mes_cancelados/datos.pedidos_mes}%`}}/></div>}
        <Link className="platform-section-action" to="/admin/estadisticas">Ver estadísticas detalladas <ArrowRight size={16}/></Link>
      </section>
      <section className="platform-panel" data-admin-theme="commerce"><div className="platform-panel-title"><h2><MapPin size={20}/> Cobertura comercial</h2><span>{numero(datos.zonas_activas)} {datos.zonas_activas===1?"zona activa":"zonas activas"}</span></div>
        {datos.consorcios_sin_zona_activa!==undefined&&datos.consorcios_sin_zona_activa>0&&<Link className="platform-zone-warning" to="/admin/gestion/consorcios?sin_zona_activa=true&estado=ACTIVO"><CircleAlert size={20}/><span><strong>{numero(datos.consorcios_sin_zona_activa)} {datos.consorcios_sin_zona_activa===1?"consorcio activo":"consorcios activos"} sin zona activa</strong><small>Revisar consorcios pendientes de vinculación</small></span><ArrowRight size={17}/></Link>}
        {datos.cobertura.length===0?<p>No hay zonas activas. Creá la primera para organizar el barrio.</p>:<div className="platform-zone-list">{datos.cobertura.slice(0,3).map(z=><article className="platform-zone-summary" key={z.zona_id}><h3><MapPin size={17}/> {z.nombre}</h3><div className="zone-summary-metrics"><span data-admin-theme="commerce"><Store size={17}/><strong>{numero(z.comercios)}</strong><small>Comercios activos</small></span><Link data-admin-theme="community" to={`/admin/gestion/consorcios?zona_id=${z.zona_id}&estado=ACTIVO`}><Building2 size={17}/><strong>{numero(z.consorcios)}</strong><small>Consorcios activos</small><ArrowRight size={14}/></Link><span data-admin-theme="delivery"><Bike size={17}/><strong>{numero(z.repartidores)}</strong><small>Repartidores activos</small></span></div></article>)}</div>}
        {datos.cobertura.length>3&&<small>Se muestran 3 de {numero(datos.cobertura.length)} zonas.</small>}<small>Consorcios con zona elegida por su administrador y perfiles activos. No representa GPS ni disponibilidad en tiempo real.</small>
        <Link className="platform-section-action" to="/admin/zonas"><MapPin size={19}/> Gestionar zonas <ArrowRight size={16}/></Link>
      </section>
    </>}
  </PageContainer></div>;
}
