import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Search, ArrowRight, SlidersHorizontal, ShoppingBag, X, Heart, MapPin, RefreshCw } from "lucide-react";
import Button from "../ui/Button";
import FotoComercio from "./FotoComercio";
import FotoProducto from "../products/FotoProducto";
import { buscarCatalogo, cambiarFavorito, limpiarFavoritosInactivos, type CatalogoCliente, type OrdenCatalogo, type ProductoCatalogo } from "../../services/api/catalogo-cliente";
import { agruparCatalogo } from "../../utils/agruparCatalogo";
import "../../styles/components/catalogo-cliente.css";
import "../../styles/components/fichas-producto.css";

export default function CatalogoExplorador({consorcio,zonas=[],onBrowseShops}:{consorcio?:number;zonas?:{id:number;nombre:string}[];onBrowseShops?:()=>void}) {
  const [texto,setTexto]=useState("");
  const [filtros,setFiltros]=useState({texto:"",orden:"nombre" as OrdenCatalogo,zona:"",categoria:"",pagina:1,favoritos:false});
  const [datos,setDatos]=useState<CatalogoCliente|null>(null);
  const [categorias,setCategorias]=useState<string[]>([]);
  const [cargando,setCargando]=useState(true);
  const [error,setError]=useState("");
  const [guardando,setGuardando]=useState(false);
  const [aviso,setAviso]=useState("");
  useEffect(()=>{
    const refrescar=()=>{if(document.visibilityState==="visible")setFiltros(f=>({...f}));};
    document.addEventListener("visibilitychange",refrescar);
    return()=>document.removeEventListener("visibilitychange",refrescar);
  },[]);
  async function favorito(id:number,guardar:boolean){
    if(guardando)return;setGuardando(true);setAviso("");
    try{await cambiarFavorito(id,guardar);setAviso(guardar?"Producto guardado en tus favoritos.":"Producto quitado de tus favoritos.");setFiltros(f=>({...f,pagina:f.favoritos?1:f.pagina}));}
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
  // Search while typing, without sending a request for every keystroke.
  useEffect(()=>{
    const consulta=texto.trim();
    if(consulta===filtros.texto)return;
    const timer=window.setTimeout(()=>setFiltros(f=>({...f,texto:consulta,pagina:1})),400);
    return()=>window.clearTimeout(timer);
  },[texto,filtros.texto]);
  const categoriasRapidas=categorias.slice(0,6);
  if(filtros.categoria&&!categoriasRapidas.includes(filtros.categoria))categoriasRapidas.push(filtros.categoria);
  const limpiar=()=>{setTexto("");setFiltros(f=>({...f,texto:"",orden:"nombre",zona:"",categoria:"",pagina:1}))};
  const productos=datos?.productos??[];
  const grupos=agruparCatalogo(productos);
  const porComercio=filtros.orden==="nombre";
  const tarjeta=(p:ProductoCatalogo)=><article className="catalogo-cliente-producto" key={p.producto_id}>
    <div className="catalogo-foto-wrap"><FotoProducto comercioId={p.comercio_id} productoId={p.producto_id} nombre={p.nombre} version={p.foto_version}/></div>
    <div className="catalogo-producto-contenido">
      {!porComercio&&<Link className="catalogo-producto-comercio" to={`/comercios/${p.comercio_id}`} state={{consorcioId:consorcio}}><FotoComercio id={p.comercio_id} nombre={p.comercio} categoria={p.categoria} version={p.comercio_foto_version}/><span>{p.comercio}<small>{p.zona}</small></span></Link>}
      <h3>{p.nombre}</h3>
      {p.presentacion&&<span className="ficha-presentacion">{p.presentacion}</span>}
      <div className="catalogo-producto-precio">{Number(p.precio).toLocaleString("es-AR",{style:"currency",currency:"ARS"})}</div>
      {!p.disponible&&<small className="catalogo-no-disponible">No disponible para pedir ahora</small>}
    </div>
    <div className="catalogo-producto-acciones"><Link className="catalogo-ver-producto" to={`/comercios/${p.comercio_id}`} state={{consorcioId:consorcio,productoId:p.producto_id}}><span>Ver producto</span><ArrowRight size={16}/></Link><button className="catalogo-corazon" type="button" aria-pressed={p.favorito} aria-label={`${p.favorito?"Quitar de favoritos":"Guardar en favoritos"}: ${p.nombre}`} disabled={guardando} onClick={()=>void favorito(p.producto_id,!p.favorito)}><Heart size={19} fill={p.favorito?"currentColor":"none"}/></button></div>
  </article>;
  const hayFiltro=Boolean(filtros.texto||filtros.zona||filtros.categoria||filtros.orden!=="nombre");
  return <section className="catalogo-cliente">
    <header className="catalogo-cabecera"><div><h2>{consorcio?"Productos de tu comunidad":"Explorá el catálogo"}</h2><p>Buscá por producto, comercio o categoría.</p></div><button className="catalogo-actualizar" type="button" disabled={cargando} onClick={()=>setFiltros(f=>({...f}))} aria-label="Actualizar precios y catálogo"><RefreshCw size={20}/></button></header>
    <div className="catalogo-pestanas" aria-label="Vista de catálogo">
      <button type="button" aria-pressed={!filtros.favoritos} onClick={()=>{setTexto("");setFiltros(f=>({...f,favoritos:false,texto:"",categoria:"",pagina:1}));}}><ShoppingBag size={17}/> Explorar</button>
      <button type="button" aria-pressed={filtros.favoritos} onClick={()=>{setTexto("");setFiltros(f=>({...f,favoritos:true,texto:"",categoria:"",pagina:1}));}}><Heart size={17}/> Mis favoritos</button>
    </div>
    {aviso&&<p role="status" className="catalogo-aviso">{aviso}</p>}
    {filtros.favoritos&&!consorcio&&<div className="catalogo-favoritos-info"><small>Guardados en tu cuenta. Los productos activos sin stock siguen visibles; los inactivos se ocultan.</small><Button variant="secondary" disabled={guardando} onClick={()=>void limpiarInactivos()}>Quitar inactivos</Button></div>}
    <form className="catalogo-busqueda" role="search" onSubmit={e=>{e.preventDefault();setFiltros(f=>({...f,texto:texto.trim(),pagina:1}))}}>
      <label><Search size={21}/><input aria-label="Buscar productos o comercios" placeholder="Producto o comercio" type="search" enterKeyHint="search" maxLength={120} value={texto} onChange={e=>setTexto(e.target.value)}/>{texto&&<button type="button" className="catalogo-limpiar" aria-label="Limpiar búsqueda" onClick={()=>{setTexto("");setFiltros(f=>({...f,texto:"",pagina:1}))}}><X size={17}/></button>}</label>
      <Button type="submit">Buscar</Button>
    </form>
    {categoriasRapidas.length>0&&<div className="catalogo-categorias" role="group" aria-label="Categorías rápidas">
      <button type="button" aria-pressed={!filtros.categoria} onClick={()=>setFiltros(f=>({...f,categoria:"",pagina:1}))}>Todas</button>
      {categoriasRapidas.map(c=><button type="button" key={c} aria-pressed={filtros.categoria===c} onClick={()=>setFiltros(f=>({...f,categoria:f.categoria===c?"":c,pagina:1}))}>{c}</button>)}
    </div>}
    {(cargando||Boolean(datos?.productos.length)||hayFiltro||(!consorcio&&zonas.length>0))&&<div className="catalogo-filtros">
      <SlidersHorizontal size={18} aria-hidden="true"/>
      <label>Ordenar<select value={filtros.orden} onChange={e=>setFiltros(f=>({...f,orden:e.target.value as OrdenCatalogo,pagina:1}))}><option value="nombre">Por comercio</option><option value="precio_asc">Menor precio</option><option value="precio_desc">Mayor precio</option></select></label>
      {categorias.length>6&&<label>Categoría<select value={filtros.categoria} onChange={e=>setFiltros(f=>({...f,categoria:e.target.value,pagina:1}))}><option value="">Todas</option>{categorias.map(c=><option key={c} value={c}>{c}</option>)}</select></label>}
      {!consorcio&&zonas.length>0&&<label>Zona<select value={filtros.zona} onChange={e=>setFiltros(f=>({...f,zona:e.target.value,categoria:"",pagina:1}))}><option value="">Todas</option>{zonas.map(z=><option key={z.id} value={z.id}>{z.nombre}</option>)}</select></label>}
      {hayFiltro&&<button className="catalogo-restablecer" type="button" onClick={limpiar}>Restablecer</button>}
    </div>}
    {cargando&&<div className="catalogo-carga" role="status">
      <span>Buscando productos…</span>
      <div className="catalogo-cliente-grid" aria-hidden="true">{Array.from({length:6},(_,i)=><div key={i} className="catalogo-esqueleto"><div/><i/><i/><i/></div>)}</div>
    </div>}
    {error&&<div className="catalogo-estado" role="alert">{error}<Button variant="secondary" onClick={()=>setFiltros(f=>({...f}))}>Reintentar</Button></div>}
    {datos&&<>{!datos.productos.length?<div className="catalogo-estado"><ShoppingBag size={28}/><strong>{hayFiltro?"Sin coincidencias":filtros.favoritos?"Todavía no guardaste productos":"No hay productos para pedir por ahora"}</strong><p>{hayFiltro?"Probá otra búsqueda o cambiá los filtros.":filtros.favoritos?"Guardá productos con el corazón desde Explorar.":"Los productos aparecerán cuando los comercios tengan stock y reciban pedidos."}</p>{hayFiltro?<Button variant="secondary" onClick={limpiar}>Restablecer filtros</Button>:!filtros.favoritos&&onBrowseShops?<Button variant="secondary" onClick={onBrowseShops}>Ver comercios <ArrowRight size={16}/></Button>:null}</div>:<>
      <div className="catalogo-resultados" role="status"><span>{productos.length} {productos.length===1?"producto":"productos"} · {grupos.length} {grupos.length===1?"comercio":"comercios"} en esta página</span>{!porComercio&&<span>Comparar precios</span>}</div>
      {porComercio?<div className="catalogo-grupos">{grupos.map(g=><section className="catalogo-grupo" key={g.id} aria-labelledby={`catalogo-tienda-${g.id}`}>
        <header className="catalogo-grupo-cabecera"><FotoComercio id={g.id} nombre={g.nombre} categoria={g.productos[0]?.categoria} version={g.productos[0]?.comercio_foto_version}/><div className="catalogo-grupo-identidad"><span className="catalogo-grupo-categoria">{g.productos[0]?.categoria}</span><h3 id={`catalogo-tienda-${g.id}`}>{g.nombre}</h3><small><MapPin size={13}/> {g.zona}</small></div><Link to={`/comercios/${g.id}`} state={{consorcioId:consorcio}} className="catalogo-grupo-link" aria-label={`Ver tienda ${g.nombre}`}><span>Ver tienda</span><ArrowRight size={16}/></Link></header>
        <div className={`catalogo-cliente-grid catalogo-grupo-productos ${g.productos.length===1?"catalogo-cliente-grid--single":""}`}>{g.productos.map(tarjeta)}</div>
      </section>)}</div>:<div className={`catalogo-cliente-grid ${productos.length===1?"catalogo-cliente-grid--single":""}`}>{productos.map(tarjeta)}</div>}
    </>}
    {(datos.hay_mas||filtros.pagina>1)&&<nav className="catalogo-cliente-paginas" aria-label="Páginas de productos"><Button variant="secondary" disabled={filtros.pagina<=1} onClick={()=>setFiltros(f=>({...f,pagina:f.pagina-1}))}>Anterior</Button><span>Página {datos.pagina}</span><Button variant="secondary" disabled={!datos.hay_mas||filtros.pagina>=1000} onClick={()=>setFiltros(f=>({...f,pagina:f.pagina+1}))}>Siguiente</Button></nav>}
    {!!datos.productos.length&&<small>Precios sin envío. Stock y precio se verifican al confirmar.</small>}</>}
  </section>;
}
