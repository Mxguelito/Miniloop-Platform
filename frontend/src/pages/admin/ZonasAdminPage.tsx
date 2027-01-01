import { useEffect, useState } from "react";
import { MapPin, Plus, Building2, Store, Bike, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { obtenerControlPlataforma, type ControlPlataforma } from "../../services/api/control-plataforma";
import PageContainer from "../../components/ui/PageContainer";
import { crearZonaAdmin, listarZonasAdmin } from "../../services/api/zonas-admin";
import type { Zona } from "../../services/api/delivery";
import { OwnerHeader } from "./PlatformShared";

export default function ZonasAdminPage(){
  const [errorCobertura,setErrorCobertura]=useState(false);
  const [cobertura,setCobertura]=useState<ControlPlataforma|null>(null);
  const [zonas,setZonas]=useState<Zona[]|null>(null);
  const [error,setError]=useState("");
  const [errorCrear,setErrorCrear]=useState("");
  const [nombre,setNombre]=useState("");
  const [guardando,setGuardando]=useState(false);
  const [aviso,setAviso]=useState("");
  const [intento,setIntento]=useState(0);
  useEffect(()=>{
    let activo=true;
    setZonas(null);setError("");
    setCobertura(null);setErrorCobertura(false);
    obtenerControlPlataforma().then(r=>{if(activo)setCobertura(r);}).catch(()=>{if(activo)setErrorCobertura(true);});
    listarZonasAdmin().then(z=>{if(activo)setZonas(z);})
      .catch(e=>{if(activo)setError(e instanceof Error?e.message:"No pudimos cargar las zonas.");});
    return()=>{activo=false;};
  },[intento]);
  async function crear(){
    if(guardando||!nombre.trim())return;
    setGuardando(true);setErrorCrear("");setAviso("");
    try{
      const nueva=await crearZonaAdmin(nombre.trim());
      setIntento(n=>n+1);setNombre("");setAviso(`Zona "${nueva.nombre}" creada. Ya está disponible para seleccionar.`);
    }catch(e){setErrorCrear(e instanceof Error?e.message:"No pudimos crear la zona.");}
    finally{setGuardando(false);}
  }
  const coberturaPorZona=new Map(cobertura?.cobertura.map(c=>[c.zona_id,c]));
  return <div className="platform-control"><PageContainer className="platform-container admin-zones">
    <OwnerHeader titulo="Zonas comerciales" descripcion="Organizá comercios, consorcios y repartidores por cobertura acordada, sin utilizar GPS." actual="zonas"/>
    <section className="platform-panel">
      <div className="platform-panel-title"><div><h2>Crear una zona</h2><p>Usá un nombre reconocible, como el barrio o sector donde operará AURALOVI.</p></div><MapPin size={25}/></div>
      <form className="owner-filters" onSubmit={e=>{e.preventDefault();void crear();}}>
        <label>Nombre de la zona<input required maxLength={100} value={nombre} onChange={e=>setNombre(e.target.value)} placeholder="Ej. Barrio Centro" disabled={guardando}/></label>
        <button type="submit" className="platform-refresh" disabled={guardando||!nombre.trim()||zonas===null}><Plus size={18}/>{guardando?"Creando…":"Crear zona activa"}</button>
        {aviso&&<p role="status" className="admin-success">{aviso}</p>}
        {errorCrear&&<p role="alert" className="platform-error">{errorCrear}</p>}
      </form>
    </section>
    <section className="platform-panel">
      <h2 className="platform-panel-title">Zonas registradas</h2>
      {errorCobertura&&<p role="alert">No pudimos cargar los indicadores. <button className="platform-refresh" onClick={()=>setIntento(n=>n+1)}>Actualizar</button></p>}
      {!cobertura&&!errorCobertura&&<p role="status">Consultando cobertura…</p>}
      <p>Para vincular un consorcio, su administrador elige el barrio en Comercios de mi comunidad.</p>
      {cobertura?.consorcios_sin_zona_activa!==undefined&&cobertura.consorcios_sin_zona_activa>0&&<Link className="platform-zone-warning" to="/admin/gestion/consorcios?sin_zona_activa=true&estado=ACTIVO"><Building2 size={20}/><span><strong>{cobertura.consorcios_sin_zona_activa.toLocaleString("es-AR")} sin zona activa</strong><small>Revisar consorcios activos</small></span><ArrowRight size={16}/></Link>}
      {error?<div role="alert" className="platform-error">{error} <button onClick={()=>setIntento(n=>n+1)}>Reintentar</button></div>:zonas===null?<p role="status">Cargando zonas…</p>:zonas.length===0?<p role="status">Todavía no hay zonas. Creá la primera para habilitar el registro de comercios.</p>:<div className="platform-zone-list">{zonas.map(z=>{const c=coberturaPorZona.get(z.id);return <article className="admin-zone" key={z.id}><div className="admin-zone-icon"><MapPin size={24}/></div><div className="admin-zone-info"><h3>{z.nombre}</h3><span className="owner-state" data-tone={z.estado==="ACTIVA"?"success":"neutral"}><i/>{z.estado==="ACTIVA"?"Activa":"Inactiva"}</span></div>{c&&<div className="zone-summary-metrics"><span data-admin-theme="commerce"><Store size={17}/><strong>{c.comercios.toLocaleString("es-AR")}</strong><small>Comercios activos</small></span><span data-admin-theme="community"><Building2 size={17}/><strong>{c.consorcios.toLocaleString("es-AR")}</strong><small>Consorcios activos</small></span><span data-admin-theme="delivery"><Bike size={17}/><strong>{c.repartidores.toLocaleString("es-AR")}</strong><small>Repartidores activos</small></span></div>}<Link className="platform-section-action" to={`/admin/gestion/consorcios?zona_id=${z.id}`}><Building2 size={17}/> Ver consorcios vinculados <ArrowRight size={16}/></Link></article>})}</div>}
    </section>
  </PageContainer></div>;
}
