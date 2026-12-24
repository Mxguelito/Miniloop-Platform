import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, MapPin, Plus } from "lucide-react";
import PageContainer from "../../components/ui/PageContainer";
import { crearZonaAdmin, listarZonasAdmin } from "../../services/api/zonas-admin";
import type { Zona } from "../../services/api/delivery";
import "../../styles/components/commerce-market.css";

export default function ZonasAdminPage(){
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
    listarZonasAdmin().then(z=>{if(activo)setZonas(z);})
      .catch(e=>{if(activo)setError(e instanceof Error?e.message:"No pudimos cargar las zonas.");});
    return()=>{activo=false;};
  },[intento]);
  async function crear(){
    if(guardando||!nombre.trim())return;
    setGuardando(true);setErrorCrear("");setAviso("");
    try{
      const nueva=await crearZonaAdmin(nombre.trim());
      setZonas(z=>z?[...z,nueva].sort((a,b)=>a.nombre.localeCompare(b.nombre,"es-AR")):z);
      setNombre("");setAviso(`Zona "${nueva.nombre}" creada. Ya está disponible para seleccionar.`);
    }catch(e){setErrorCrear(e instanceof Error?e.message:"No pudimos crear la zona.");}
    finally{setGuardando(false);}
  }
  return <div className="commerce-world market-world"><PageContainer className="market-container">
    <header className="market-header"><nav className="market-nav"><Link to="/admin" className="market-home"><ArrowLeft size={19}/>Administración</Link></nav>
      <div className="market-heading"><h1>Zonas comerciales</h1><p>Organizá comercios, consorcios y repartidores por cobertura acordada, sin utilizar GPS.</p></div>
    </header>
    <section className="market-panel">
      <div className="market-section-heading"><div><h2>Crear una zona</h2><p>Usá un nombre reconocible, como el barrio o sector donde operará MiniLoop.</p></div><MapPin size={25}/></div>
      <form className="market-form" onSubmit={e=>{e.preventDefault();void crear();}}>
        <label>Nombre de la zona<input required maxLength={100} value={nombre} onChange={e=>setNombre(e.target.value)} placeholder="Ej. Barrio Centro" disabled={guardando}/></label>
        <button type="submit" className="market-primary" disabled={guardando||!nombre.trim()||zonas===null}><Plus size={18}/>{guardando?"Creando…":"Crear zona activa"}</button>
        {aviso&&<p role="status" className="market-success">{aviso}</p>}
        {errorCrear&&<p role="alert" className="market-inline-error">{errorCrear}</p>}
      </form>
    </section>
    <section className="market-panel">
      <h2 className="market-section-heading">Zonas registradas</h2>
      {error?<div role="alert" className="market-inline-error">{error} <button onClick={()=>setIntento(n=>n+1)}>Reintentar</button></div>:zonas===null?<p role="status">Cargando zonas…</p>:zonas.length===0?<p role="status">Todavía no hay zonas. Creá la primera para habilitar el registro de comercios.</p>:<div className="market-shop-grid">{zonas.map(z=><article className="market-shop market-zone" key={z.id}><div className="market-shop-icon"><MapPin size={24}/></div><div className="market-shop-info"><h3>{z.nombre}</h3><span className="market-shop-status" data-active={z.estado==="ACTIVA"}><i/>{z.estado==="ACTIVA"?"Activa":"Inactiva"}</span></div></article>)}</div>}
    </section>
  </PageContainer></div>;
}
