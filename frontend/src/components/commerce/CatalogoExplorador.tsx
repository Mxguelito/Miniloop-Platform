import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Search, ArrowRight, SlidersHorizontal, ShoppingBag, X, Heart } from "lucide-react";
import Button from "../ui/Button";
import FotoProducto from "../products/FotoProducto";
import { buscarCatalogo, cambiarFavorito, limpiarFavoritosInactivos, type CatalogoCliente, type OrdenCatalogo } from "../../services/api/catalogo-cliente";
import "../../styles/components/catalogo-cliente.css";
import "../../styles/components/fichas-producto.css";

export default function CatalogoExplorador({consorcio,zonas=[]}:{consorcio?:number;zonas?:{id:number;nombre:string}[]}) {
  const [texto,setTexto]=useState("");
  const [filtros,setFiltros]=useState({texto:"",orden:"nombre" as OrdenCatalogo,zona:"",categoria:"",pagina:1,favoritos:false});
  const [datos,setDatos]=useState<CatalogoCliente|null>(null);
  const [categorias,setCategorias]=useState<string[]>([]);
  const [cargando,setCargando]=useState(true);
  const [error,setError]=useState("");
  const [guardando,setGuardando]=useState(false);
  const [aviso,setAviso]=useState("");
  async function favorito(id:number,guardar:boolean){
    if(guardando)return;setGuardando(true);setAviso("");
    try{await cambiarFavorito(id,guardar);setAviso(guardar?"Producto guardado en tus favoritos.":"Producto quitado de tus favoritos.");setFiltros(f=>({...f,pagina:1}));}
    catch(e){setAviso(e instanceof Error?e.message:"No pudimos actualizar tus favoritos.");}
    finally{setGuardando(false);}
  }
  async function limpiarInactivos(){
    if(guardando||!window.confirm("¿Quitar los favoritos de productos o comercios inactivos de todas tus zonas?"))return;
    setGuardando(true);setAviso("");try{const r=await limpiarFavoritosInactivos();setAviso(`${r.eliminados} favoritos inactivos eliminados.`);setFiltros(f=>({...f,pagina:1}));}
    catch(e){setAviso(e instanceof Error?e.message:"No pudimos limpiar los favoritos.");}finally{setGuardando(false);}
  }
  useEffect(()=>{
    const ctrl=new AbortController();
    setCargando(true);setError("");setDatos(null);
    buscarCatalogo(filtros.texto,filtros.orden,filtros.pagina,filtros.zona,consorcio,ctrl.signal,filtros.categoria,filtros.favoritos)
      .then(r=>{if(!ctrl.signal.aborted){setDatos(r);setCategorias(r.categorias??[]);}})
      .catch(e=>{if(!ctrl.signal.aborted)setError(e instanceof Error?e.message:"No pudimos buscar productos.")})
      .finally(()=>{if(!ctrl.signal.aborted)setCargando(false)});
    return()=>ctrl.abort();
  },[filtros,consorcio]);
  const limpiar=()=>{setTexto("");setFiltros(f=>({...f,texto:"",orden:"nombre",zona:"",categoria:"",pagina:1}))};
  const hayFiltro=Boolean(filtros.texto||filtros.zona||filtros.categoria||filtros.orden!=="nombre");
  return <section className="catalogo-cliente">
    <header className="catalogo-cabecera"><div><h2>Encontrá lo que necesitás</h2><p>Productos de {consorcio?"tu barrio":"comercios registrados"}, en un solo lugar.</p></div><ShoppingBag aria-hidden="true" size={28}/></header>
    <div className="catalogo-pestanas" aria-label="Vista de catálogo">
      <button type="button" aria-pressed={!filtros.favoritos} onClick={()=>{setTexto("");setFiltros(f=>({...f,favoritos:false,texto:"",categoria:"",pagina:1}));}}><ShoppingBag size={17}/> Explorar</button>
      <button type="button" aria-pressed={filtros.favoritos} onClick={()=>{setTexto("");setFiltros(f=>({...f,favoritos:true,texto:"",categoria:"",pagina:1}));}}><Heart size={17}/> Mis favoritos</button>
    </div>
    {aviso&&<p role="status" className="catalogo-aviso">{aviso}</p>}
    {filtros.favoritos&&!consorcio&&<div className="catalogo-favoritos-info"><small>Guardados en tu cuenta. Los productos activos sin stock siguen visibles; los inactivos se ocultan.</small><Button variant="secondary" disabled={guardando} onClick={()=>void limpiarInactivos()}>Quitar inactivos</Button></div>}
    <form className="catalogo-busqueda" onSubmit={e=>{e.preventDefault();setFiltros(f=>({...f,texto:texto.trim(),pagina:1}))}}>
      <label><Search size={21}/><input aria-label="Buscar productos" placeholder="¿Qué estás buscando?" maxLength={120} value={texto} onChange={e=>setTexto(e.target.value)}/>{texto&&<button type="button" className="catalogo-limpiar" aria-label="Limpiar búsqueda" onClick={()=>{setTexto("");setFiltros(f=>({...f,texto:"",pagina:1}))}}><X size={17}/></button>}</label>
      <Button type="submit">Buscar</Button>
    </form>
    <div className="catalogo-filtros">
      <SlidersHorizontal size={18} aria-hidden="true"/>
      <label>Ordenar<select value={filtros.orden} onChange={e=>setFiltros(f=>({...f,orden:e.target.value as OrdenCatalogo,pagina:1}))}><option value="nombre">Nombre</option><option value="precio_asc">Menor precio</option><option value="precio_desc">Mayor precio</option></select></label>
      <label>Categoría<select value={filtros.categoria} onChange={e=>setFiltros(f=>({...f,categoria:e.target.value,pagina:1}))}><option value="">Todas</option>{categorias.map(c=><option key={c} value={c}>{c}</option>)}</select></label>
      {!consorcio&&zonas.length>0&&<label>Zona<select value={filtros.zona} onChange={e=>setFiltros(f=>({...f,zona:e.target.value,categoria:"",pagina:1}))}><option value="">Todas</option>{zonas.map(z=><option key={z.id} value={z.id}>{z.nombre}</option>)}</select></label>}
      {hayFiltro&&<button className="catalogo-restablecer" type="button" onClick={limpiar}>Restablecer</button>}
    </div>
    {cargando&&<div className="catalogo-estado" role="status">Buscando productos…</div>}
    {error&&<div className="catalogo-estado" role="alert">{error}<Button variant="secondary" onClick={()=>setFiltros(f=>({...f}))}>Reintentar</Button></div>}
    {datos&&<>{!datos.productos.length?<div className="catalogo-estado"><ShoppingBag size={28}/><strong>{filtros.favoritos?"No hay favoritos en esta búsqueda":"No encontramos productos disponibles"}</strong><p>{filtros.favoritos?"Guardá productos con el corazón desde Explorar.":"Probá otro nombre, categoría o zona."}</p>{hayFiltro&&<Button variant="secondary" onClick={limpiar}>Ver todos</Button>}</div>:<>
      <div className="catalogo-resultados"><span>{datos.productos.length} {datos.productos.length===1?"producto":"productos"} en esta página</span><span>{filtros.favoritos?"Guardados en tu cuenta":"Disponibles para pedir"}</span></div>
      <div className="catalogo-cliente-grid">{datos.productos.map(p=><article className="catalogo-cliente-producto" key={p.producto_id}>
        <div className="catalogo-foto-wrap"><FotoProducto comercioId={p.comercio_id} productoId={p.producto_id} nombre={p.nombre} version={p.foto_version}/><button className="catalogo-corazon" type="button" aria-pressed={p.favorito} aria-label={`${p.favorito?"Quitar de favoritos":"Guardar en favoritos"}: ${p.nombre}`} disabled={guardando} onClick={()=>void favorito(p.producto_id,!p.favorito)}><Heart size={19} fill={p.favorito?"currentColor":"none"}/></button></div>
        <div className="catalogo-producto-contenido">
          <small className="catalogo-producto-comercio">{p.comercio} · {p.zona}</small>
          <h3>{p.nombre}</h3>
          {p.presentacion&&<span className="ficha-presentacion">{p.presentacion}</span>}
          {p.descripcion&&<p className="ficha-descripcion">{p.descripcion}</p>}
          <div className="catalogo-producto-precio">{Number(p.precio).toLocaleString("es-AR",{style:"currency",currency:"ARS"})}</div>
          {!p.disponible&&<small className="catalogo-no-disponible">No disponible para pedir ahora</small>}
          <Link className="catalogo-ver-producto" to={`/comercios/${p.comercio_id}`} state={{consorcioId:consorcio,productoId:p.producto_id}}>Ver producto <ArrowRight size={16}/></Link>
        </div>
      </article>)}</div>
    </>}
    {(datos.hay_mas||filtros.pagina>1)&&<nav className="catalogo-cliente-paginas" aria-label="Páginas de productos"><Button variant="secondary" disabled={filtros.pagina<=1} onClick={()=>setFiltros(f=>({...f,pagina:f.pagina-1}))}>Anterior</Button><span>Página {datos.pagina}</span><Button variant="secondary" disabled={!datos.hay_mas||filtros.pagina>=1000} onClick={()=>setFiltros(f=>({...f,pagina:f.pagina+1}))}>Siguiente</Button></nav>}
    <small>Precios sin envío. Stock y precio se verifican al confirmar.</small></>}
  </section>;
}
