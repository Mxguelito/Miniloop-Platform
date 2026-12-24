import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Package, Search } from "lucide-react";
import Button from "../ui/Button";
import { buscarCatalogo, type CatalogoCliente, type OrdenCatalogo } from "../../services/api/catalogo-cliente";
import "../../styles/components/catalogo-cliente.css";

export default function CatalogoExplorador({consorcio,zonas=[]}:{consorcio?:number;zonas?:{id:number;nombre:string}[]}) {
  const [texto,setTexto]=useState("");
  const [filtros,setFiltros]=useState({texto:"",orden:"nombre" as OrdenCatalogo,zona:"",pagina:1});
  const [datos,setDatos]=useState<CatalogoCliente|null>(null);
  const [cargando,setCargando]=useState(true);
  const [error,setError]=useState("");
  useEffect(()=>{
    const ctrl=new AbortController();
    setCargando(true);setError("");setDatos(null);
    buscarCatalogo(filtros.texto,filtros.orden,filtros.pagina,filtros.zona,consorcio,ctrl.signal)
      .then(r=>{if(!ctrl.signal.aborted)setDatos(r)})
      .catch(e=>{if(!ctrl.signal.aborted)setError(e instanceof Error?e.message:"No pudimos buscar productos.")})
      .finally(()=>{if(!ctrl.signal.aborted)setCargando(false)});
    return()=>ctrl.abort();
  },[filtros,consorcio]);
  return <section className="catalogo-cliente">
    <header><h2>Encontrá lo que necesitás</h2><p>Compará productos disponibles de distintos negocios{consorcio?" de tu comunidad":""}.</p></header>
    <form className="catalogo-cliente-filtros" onSubmit={e=>{e.preventDefault();setFiltros(f=>({...f,texto:texto.trim(),pagina:1}))}}>
      <label><Search size={18}/><input aria-label="Buscar productos" placeholder="Ej.: pan, leche, café..." maxLength={120} value={texto} onChange={e=>setTexto(e.target.value)}/></label>
      <Button type="submit">Buscar</Button>
      <label>Ordenar<select value={filtros.orden} onChange={e=>setFiltros(f=>({...f,orden:e.target.value as OrdenCatalogo,pagina:1}))}><option value="nombre">Nombre</option><option value="precio_asc">Menor precio</option><option value="precio_desc">Mayor precio</option></select></label>
      {!consorcio&&zonas.length>0&&<label>Zona<select value={filtros.zona} onChange={e=>setFiltros(f=>({...f,zona:e.target.value,pagina:1}))}><option value="">Todas las zonas</option>{zonas.map(z=><option key={z.id} value={z.id}>{z.nombre}</option>)}</select></label>}
    </form>
    {cargando&&<p role="status">Buscando productos...</p>}
    {error&&<p role="alert">{error}</p>}
    {datos&&<>{!datos.productos.length?<p>No encontramos productos disponibles. Probá con otra búsqueda.</p>:<div className="catalogo-cliente-grid">
      {datos.productos.map(p=><article className="catalogo-cliente-producto" key={p.producto_id}>
        <Package size={27} aria-hidden="true"/><div><h3>{p.nombre}</h3><p>{p.comercio} · {p.zona}</p><strong>{Number(p.precio).toLocaleString("es-AR",{style:"currency",currency:"ARS"})}</strong></div>
        <Link className="ui-button ui-button--secondary" to={`/comercios/${p.comercio_id}`} state={{consorcioId:consorcio,productoId:p.producto_id}}>Ver producto</Link>
      </article>)}
    </div>}
    <nav className="catalogo-cliente-paginas" aria-label="Páginas de productos"><Button variant="secondary" disabled={filtros.pagina<=1} onClick={()=>setFiltros(f=>({...f,pagina:f.pagina-1}))}>Anterior</Button><span>Página {datos.pagina}</span><Button variant="secondary" disabled={!datos.hay_mas||filtros.pagina>=1000} onClick={()=>setFiltros(f=>({...f,pagina:f.pagina+1}))}>Siguiente</Button></nav>
    <small>Precios por producto; no incluyen envío. Disponibilidad sujeta a confirmación.</small></>}
  </section>;
}
