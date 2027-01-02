import BrandMark from "../../components/branding/BrandMark";
import { useActivity } from "../../components/activity/ActivityCenter";
import comprar3d from "../../assets/dashboard/comprar-3d.webp";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, BriefcaseBusiness, MapPin, Package, Plus, Search, ShoppingBag, Store, X } from "lucide-react";
import { crearComercio, listarComercios, listarMisComercios, listarZonas } from "../../services/api";
import type { Comercio, Zona } from "../../services/api";
import PageContainer from "../../components/ui/PageContainer";
import FotoComercio from "../../components/commerce/FotoComercio";
import CatalogoExplorador from "../../components/commerce/CatalogoExplorador";
import VitrinaLogros, { AccesoVitrina } from "../../components/commerce/VitrinaLogros";
import { obtenerResumenComercial } from "../../services/api/resumen-comercial";
import { estadoComercio } from "../../utils/estadoComercio";
import { filtrarComercios } from "../../utils/filtrarComercios";
import "../../styles/components/commerce-market.css";

type Vista = "productos" | "comercios" | "negocio" | "logros";
type Carga<T> = { estado:"cargando" } | { estado:"error"; mensaje:string } | { estado:"lista"; datos:T };
const mensajeError = (error:unknown, alternativa:string) => error instanceof Error ? error.message : alternativa;
const tabs = [
  { id:"productos", etiqueta:"Productos", icono:ShoppingBag },
  { id:"comercios", etiqueta:"Comercios", icono:Store },
  { id:"negocio", etiqueta:"Mi negocio", icono:BriefcaseBusiness },
] as const;

function Estado({ titulo, texto, accion, onClick, error=false }:
  { titulo:string; texto:string; accion?:string; onClick?:()=>void; error?:boolean }) {
  return <div className="market-state" role={error?"alert":"status"}>
    <div className="market-state-icon"><Store size={25} aria-hidden="true"/></div>
    <div><h3>{titulo}</h3><p>{texto}</p></div>
    {accion&&onClick&&<button className="market-secondary" onClick={onClick}>{accion}<ArrowRight size={16}/></button>}
  </div>;
}

export default function ComerciosPage() {
  const actividad=useActivity();
  const [params,setParams]=useSearchParams();
  const vista:Vista=params.get("vista")==="logros"?"logros":params.get("vista")==="comercios"?"comercios":params.get("vista")==="negocio"?"negocio":"productos";
  const cambiarVista=(v:Vista)=>setParams(prev=>{const siguiente=new URLSearchParams(prev); if(v==="productos")siguiente.delete("vista");else siguiente.set("vista",v);return siguiente;});
  const [zonas,setZonas]=useState<Carga<Zona[]>>({estado:"cargando"});
  const [reintento,setReintento]=useState(0);

  useEffect(()=>{
    let vigente=true;
    setZonas({estado:"cargando"});
    listarZonas().then(datos=>{if(vigente)setZonas({estado:"lista",datos});})
      .catch(e=>{if(vigente)setZonas({estado:"error",mensaje:mensajeError(e,"No pudimos cargar zonas.")});});
    return()=>{vigente=false;};
  },[reintento]);

  return <div className="commerce-world market-world"><PageContainer className="market-container">
    <header className="market-header">
      <nav className="market-nav" aria-label="Navegación principal">
        <Link to="/app" className="market-home"><ArrowLeft size={19}/><span>Inicio</span></Link>
        <Link to="/mis-pedidos" className="market-orders"><Package size={18}/>Mis pedidos{actividad.count("pedidos")>0&&<b className="module-count">{actividad.count("pedidos")}</b>}</Link>
      </nav>
      <div className="market-heading module-hero"><img src={comprar3d} alt=""/><div>
        <div className="auralovi-heading-row"><h1>Mercado</h1><BrandMark /></div>
        <p>Descubrí productos y negocios por zona, y comprá local.</p>
      </div></div>
    </header>
    {vista==="logros"?<VitrinaLogros/>:<>
    <AccesoVitrina/>
    <nav className="market-tabs" aria-label="Secciones del mercado">
      {tabs.map(({id,etiqueta,icono:Icono})=><button key={id} type="button" aria-pressed={vista===id}
        onClick={()=>cambiarVista(id)}><Icono size={19} aria-hidden="true"/><span>{etiqueta}</span>{id==="negocio"&&actividad.count("comercio")>0&&<b className="module-count">{actividad.count("comercio")}</b>}</button>)}
    </nav>
    {vista==="productos"&&<>
      <CatalogoExplorador zonas={zonas.estado==="lista"?zonas.datos:[]} onBrowseShops={()=>cambiarVista("comercios")}/>
      {zonas.estado==="error"&&<div className="market-inline-error" role="status">No pudimos cargar el filtro por zona. <button onClick={()=>setReintento(n=>n+1)}>Reintentar</button></div>}
    </>}
    {vista==="comercios"&&<Directorio zonas={zonas.estado==="lista"?zonas.datos:[]} abrirProductos={()=>cambiarVista("productos")} abrirNegocio={()=>cambiarVista("negocio")}/>}
    {vista==="negocio"&&<MisNegocios zonas={zonas} reintentarZonas={()=>setReintento(n=>n+1)}/>}
    </>}
  </PageContainer></div>;
}

function Directorio({zonas,abrirProductos,abrirNegocio}:{zonas:Zona[];abrirProductos:()=>void;abrirNegocio:()=>void}) {
  const [carga,setCarga]=useState<Carga<Comercio[]>>({estado:"cargando"});
  const [intento,setIntento]=useState(0);
  const [busqueda,setBusqueda]=useState("");
  const [categoria,setCategoria]=useState("");
  const [zona,setZona]=useState("");
  useEffect(()=>{
    let vigente=true;
    setCarga({estado:"cargando"});
    listarComercios().then(datos=>{if(vigente)setCarga({estado:"lista",datos});})
      .catch(e=>{if(vigente)setCarga({estado:"error",mensaje:mensajeError(e,"No pudimos cargar los comercios.")});});
    return()=>{vigente=false;};
  },[intento]);
  const comercios=carga.estado==="lista"?carga.datos:[];
  const categorias=[...new Set(comercios.map(c=>c.categoria).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"es-AR"));
  const visibles=filtrarComercios(comercios,busqueda,categoria,zona);
  const limpiar=()=>{setBusqueda("");setCategoria("");setZona("");};

  return <section className="market-panel">
    <div className="market-section-heading"><div><h2>Descubrí los negocios</h2><p>Encontrá un negocio y explorá lo que ofrece.</p></div><Store size={25} aria-hidden="true"/></div>
    {carga.estado==="cargando"&&<p className="market-loading" role="status">Cargando comercios…</p>}
    {carga.estado==="error"&&<Estado titulo="No pudimos cargar los comercios" texto={carga.mensaje} accion="Reintentar" onClick={()=>setIntento(n=>n+1)} error/>}
    {carga.estado==="lista"&&comercios.length===0&&<Estado titulo="Aún no hay comercios publicados" texto="Cuando se habiliten negocios en zonas activas, vas a encontrarlos acá." accion="Registrar mi negocio" onClick={abrirNegocio}/>}
    {carga.estado==="lista"&&comercios.length>0&&<>
      <div className="market-search"><Search size={20}/><input type="search" aria-label="Buscar comercios" placeholder="Nombre, categoría o dirección" value={busqueda} onChange={e=>setBusqueda(e.target.value)}/>{busqueda&&<button aria-label="Limpiar búsqueda" onClick={()=>setBusqueda("")}><X size={18}/></button>}</div>
      <div className="market-filters">
        {categorias.length>1&&<label>Categoría<select value={categoria} onChange={e=>setCategoria(e.target.value)}><option value="">Todas</option>{categorias.map(c=><option key={c}>{c}</option>)}</select></label>}
        {zonas.length>0&&<label>Zona comercial<select value={zona} onChange={e=>setZona(e.target.value)}><option value="">Todas</option>{zonas.map(z=><option key={z.id} value={z.id}>{z.nombre}</option>)}</select></label>}
      </div>
      <p className="market-result-count" role="status">{visibles.length} {visibles.length===1?"comercio":"comercios"}</p>
      {!visibles.length?<Estado titulo="Sin coincidencias" texto="Probá otro nombre o ajustá los filtros." accion="Restablecer filtros" onClick={limpiar}/>:
        <div className="market-shop-grid">{visibles.map(c=><article key={c.id} className="market-shop">
          <FotoComercio id={c.id} nombre={c.nombre} categoria={c.categoria} version={c.foto_perfil_version}/>
          <div className="market-shop-info"><span className="market-category">{c.categoria}</span><h3>{c.nombre}</h3>
            <p><MapPin size={14}/>{c.direccion}</p>
            <span className="market-shop-status" data-active={estadoComercio(c).recibe}><i/>{estadoComercio(c).etiqueta}</span>
          </div>
          <Link to={`/comercios/${c.id}`} state={{desdeDirectorio:true}} className="market-shop-link" aria-label={`Ver comercio ${c.nombre}`}>Ver tienda <ArrowRight size={18}/></Link>
        </article>)}</div>}
      <button className="market-secondary" onClick={abrirProductos}><ShoppingBag size={18}/>Buscar productos</button>
    </>}
  </section>;
}

function MisNegocios({zonas,reintentarZonas}:{zonas:Carga<Zona[]>;reintentarZonas:()=>void}) {
  const [carga,setCarga]=useState<Carga<Comercio[]>>({estado:"cargando"});
  const [intento,setIntento]=useState(0);
  const [pedidos,setPedidos]=useState<Record<number,number|null>>({});
  const [mostrar,setMostrar]=useState(false);
  const [nombre,setNombre]=useState("");
  const [categoria,setCategoria]=useState("");
  const [direccion,setDireccion]=useState("");
  const [zona,setZona]=useState("");
  const [guardando,setGuardando]=useState(false);
  const [error,setError]=useState("");
  const [aviso,setAviso]=useState("");
  useEffect(()=>{
    let vigente=true;
    setCarga({estado:"cargando"});setPedidos({});
    listarMisComercios().then(datos=>{
      if(!vigente)return;
      setCarga({estado:"lista",datos});
      for(const c of datos)obtenerResumenComercial(c.id).then(resumen=>{
        if(vigente)setPedidos(p=>({...p,[c.id]:resumen.pedidos_abiertos}));
      }).catch(()=>{if(vigente)setPedidos(p=>({...p,[c.id]:null}));});
    }).catch(e=>{if(vigente)setCarga({estado:"error",mensaje:mensajeError(e,"No pudimos cargar tus negocios.")});});
    return()=>{vigente=false;};
  },[intento]);
  async function registrar(){
    if(guardando)return;
    setError("");setAviso("");
    if(!nombre.trim()||!categoria.trim()||!direccion.trim()||zonas.estado!=="lista"||!zonas.datos.some(z=>String(z.id)===zona)){
      setError("Completá los datos y elegí una zona activa.");return;
    }
    setGuardando(true);
    try{
      await crearComercio({nombre:nombre.trim(),categoria:categoria.trim(),direccion:direccion.trim(),zona_id:Number(zona)});
      setNombre("");setCategoria("");setDireccion("");setZona("");setMostrar(false);setAviso("Comercio registrado. Ya podés administrar sus productos.");setIntento(n=>n+1);
    }catch(e){setError(mensajeError(e,"No pudimos registrar el negocio."));}
    finally{setGuardando(false);}
  }
  return <section className="market-panel">
    <div className="market-section-heading"><div><h2>Gestioná tu negocio</h2><p>Catálogo, pedidos y actividad comercial.</p></div><BriefcaseBusiness size={25}/></div>
    {aviso&&<p role="status" className="market-success">{aviso}</p>}
    {carga.estado==="cargando"&&<p role="status" className="market-loading">Cargando tus negocios…</p>}
    {carga.estado==="error"&&<Estado titulo="No pudimos cargar tus negocios" texto={carga.mensaje} accion="Reintentar" onClick={()=>setIntento(n=>n+1)} error/>}
    {carga.estado==="lista"&&<>
      {carga.datos.length===0&&!mostrar&&<Estado titulo="Tu negocio empieza acá" texto="Registrá tu tienda y administrá productos y pedidos desde AURALOVI." accion="Registrar comercio" onClick={()=>setMostrar(true)}/>}
      {carga.datos.length>0&&<div className="market-shop-grid">{carga.datos.map(c=><article className="market-shop market-shop-owned" key={c.id}>
        <FotoComercio id={c.id} nombre={c.nombre} categoria={c.categoria} version={c.foto_perfil_version}/><div className="market-shop-info"><span className="market-category">{c.categoria}</span><h3>{c.nombre}</h3><span className="market-shop-status" data-active={estadoComercio(c).recibe}><i/>{estadoComercio(c).etiqueta}</span>
          {c.zona_id===null&&<p>Sin zona comercial asignada</p>}
          <p>{pedidos[c.id]===undefined?"Consultando pedidos…":pedidos[c.id]===null?"Pedidos no disponibles":`${pedidos[c.id]} pedidos abiertos`}</p>
        </div><Link to={`/mis-comercios/${c.id}`} className="market-shop-link market-owner-link" aria-label={`Administrar ${c.nombre}`}>Administrar <ArrowRight size={19}/></Link>
      </article>)}</div>}
      {carga.datos.length>0&&!mostrar&&<button className="market-primary" onClick={()=>setMostrar(true)}><Plus size={18}/>Registrar otro comercio</button>}
    </>}
    {mostrar&&<form className="market-form" onSubmit={e=>{e.preventDefault();void registrar();}}>
      <h3>Registrar comercio</h3>
      <label>Nombre comercial<input required maxLength={120} value={nombre} onChange={e=>setNombre(e.target.value)} disabled={guardando}/></label>
      <label>Categoría<input required maxLength={80} value={categoria} onChange={e=>setCategoria(e.target.value)} disabled={guardando}/></label>
      <label>Dirección comercial<input required maxLength={200} value={direccion} onChange={e=>setDireccion(e.target.value)} disabled={guardando}/></label>
      {zonas.estado==="error"?<div role="alert" className="market-inline-error">{zonas.mensaje} <button type="button" onClick={reintentarZonas}>Reintentar</button></div>:
        <label>Zona comercial<select required value={zona} onChange={e=>setZona(e.target.value)} disabled={guardando||zonas.estado!=="lista"}><option value="">{zonas.estado==="cargando"?"Cargando zonas…":"Seleccioná una zona"}</option>{zonas.estado==="lista"&&zonas.datos.map(z=><option value={z.id} key={z.id}>{z.nombre}</option>)}</select></label>}
      {zonas.estado==="lista"&&zonas.datos.length===0&&<p role="status">Todavía no hay zonas comerciales activas. Pedile a la administración de AURALOVI que habilite la zona donde opera tu negocio.</p>}
      {error&&<p role="alert" className="market-inline-error">{error}</p>}
      <div className="market-form-actions"><button type="submit" className="market-primary" disabled={guardando||zonas.estado!=="lista"||!zonas.datos.length}>{guardando?"Registrando…":"Crear comercio"}</button><button type="button" className="market-secondary" disabled={guardando} onClick={()=>{setMostrar(false);setError("");}}>Cancelar</button></div>
    </form>}
  </section>;
}
