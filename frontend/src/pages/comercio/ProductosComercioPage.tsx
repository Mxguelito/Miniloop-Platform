import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Camera, ImagePlus, Package, Plus, RefreshCw, Search } from "lucide-react";
import { actualizarProducto, crearProducto, desactivarProducto, listarProductos, type Producto } from "../../services/api";
import { subirFotoProducto, eliminarFotoProducto } from "../../services/api/commerce";
import PageContainer from "../../components/ui/PageContainer";
import LoadingState from "../../components/ui/LoadingState";
import Button from "../../components/ui/Button";
import FotoProducto from "../../components/products/FotoProducto";
import SelectorFotoProducto from "../../components/products/SelectorFotoProducto";
import { normalizarPrecioARS, precioVisible, precioGuardadoCoincide } from "../../utils/precioARS";
import { prepararFotoCatalogo } from "../../utils/fotoCatalogo";
import "../../styles/components/fichas-producto.css";
import "../../styles/components/gestion-catalogo.css";

import { coincideStock, estadoStock, UMBRAL_STOCK_BAJO, type FiltroStock } from "../../utils/operacionComercial";

type Formulario = {nombre:string;precio:string;stock:string;categoria_producto:string;presentacion:string;descripcion:string};
const vacio:Formulario={nombre:"",precio:"",stock:"",categoria_producto:"",presentacion:"",descripcion:""};
const moneda=precioVisible;

export default function ProductosComercioPage() {
  const {id}=useParams();
  return <GestionCatalogo key={id} comercioId={Number(id)}/>;
}

function GestionCatalogo({comercioId}:{comercioId:number}) {
  const [parametros,setParametros]=useSearchParams();
  const rawStock=parametros.get("stock")?.toUpperCase();
  const filtroStock:FiltroStock=rawStock==="ALERTAS"||rawStock==="AGOTADO"||rawStock==="BAJO"?rawStock:"TODOS";
  const cambiarStock=(f:FiltroStock)=>{const next=new URLSearchParams(parametros);if(f==="TODOS")next.delete("stock");else next.set("stock",f.toLowerCase());setParametros(next,{replace:true});};
  const [cargaValida,setCargaValida]=useState(false);
  const [productos,setProductos]=useState<Producto[]>([]);
  const [cargando,setCargando]=useState(true);
  const [error,setError]=useState("");
  const [aviso,setAviso]=useState("");
  const [busqueda,setBusqueda]=useState("");
  const [estado,setEstado]=useState("TODOS");
  const [form,setForm]=useState<Formulario|null>(null);
  const [editando,setEditando]=useState<Producto|null>(null);
  const [foto,setFoto]=useState<Producto|null>(null);
  const [archivo,setArchivo]=useState<File|null>(null);
  const [preview,setPreview]=useState("");
  const [guardando,setOcupado]=useState(false);
  const [preparando,setPreparando]=useState(false);
  const [errorFoto,setErrorFoto]=useState("");
  const ocupado=guardando||preparando;

  useEffect(()=>{
    let activo=true;
    listarProductos(comercioId).then(p=>{if(activo){setProductos(p);setCargaValida(true);}})
      .catch(e=>{if(activo)setError(e instanceof Error?e.message:"No pudimos cargar los productos.")})
      .finally(()=>{if(activo)setCargando(false)});
    return()=>{activo=false};
  },[comercioId]);
  useEffect(()=>{
    if(!archivo){setPreview("");return;}
    const url=URL.createObjectURL(archivo);
    setPreview(url);return()=>URL.revokeObjectURL(url);
  },[archivo]);

  const editorAbierto=form!==null||foto!==null;
  useEffect(()=>{
    if(editorAbierto)document.getElementById("gestion-catalogo-editor")?.scrollIntoView({block:"start"});
  },[editorAbierto,editando?.id,foto?.id]);

  const reemplazar=(p:Producto)=>setProductos(lista=>lista.some(item=>item.id===p.id)?lista.map(item=>item.id===p.id?p:item):[p,...lista]);
  const abrirForm=(p?:Producto)=>{
    setFoto(null);setArchivo(null);setErrorFoto("");setError("");setAviso("");setEditando(p??null);
    setForm(p?{nombre:p.nombre,precio:Number(p.precio).toFixed(2).replace(".",","),stock:String(p.stock),categoria_producto:p.categoria_producto??"",presentacion:p.presentacion??"",descripcion:p.descripcion??""}:{...vacio});
  };
  const cambiar=(campo:keyof Formulario,valor:string)=>setForm(f=>f?{...f,[campo]:valor}:null);
  const abrirFoto=(p:Producto)=>{setForm(null);setEditando(null);setFoto(p);setArchivo(null);setErrorFoto("");setError("");setAviso("");};

  async function guardar() {
    if(!form||ocupado||errorFoto)return;
    setError("");setAviso("");
    const precio=normalizarPrecioARS(form.precio),stock=Number(form.stock);
    if(!form.nombre.trim()||!precio||!form.stock.trim()||!Number.isSafeInteger(stock)||stock<0){
      setError("Revisá el nombre, el precio (ej. 2500 o 2.500,50) y el stock entero.");return;
    }
    setOcupado(true);
    try{
      const data={nombre:form.nombre.trim(),precio,stock,categoria_producto:form.categoria_producto.trim()||null,presentacion:form.presentacion.trim()||null,descripcion:form.descripcion.trim()||null};
      const p=editando?await actualizarProducto(comercioId,editando.id,{...data,stock_esperado:editando.stock}):await crearProducto(comercioId,data);
      reemplazar(p);setForm(null);setEditando(null);
      const precioConfirmado=precioGuardadoCoincide(p.precio,precio);
      const confirmacion=precioConfirmado?`Precio guardado: ${moneda(p.precio)}.`:`El servidor devolvió ${moneda(p.precio)} en lugar de ${moneda(precio)}. Revisá el producto antes de vender.`;
      if(!precioConfirmado){
        setError(confirmacion+" No crees otro producto: corregí la ficha guardada.");
        if(archivo)setFoto(p);
        return;
      }
      if(archivo){
        // El producto ya existe; si la foto falla, reintentar solo la foto.
        setFoto(p);
        try {
          const actualizado=await subirFotoProducto(comercioId,p.id,archivo);
          reemplazar(actualizado);setFoto(null);setArchivo(null);
          if(precioGuardadoCoincide(actualizado.precio,precio))setAviso("Producto y foto guardados. "+confirmacion);
          else setError(`La foto se guardó, pero el precio cambió a ${moneda(actualizado.precio)}. Revisá la ficha antes de vender.`);
        } catch(e) {
          setAviso(confirmacion+" Falta publicar la foto; podés reintentar sin crear otro producto.");
          setErrorFoto(e instanceof Error?e.message:"No pudimos publicar la foto.");
        }
      } else setAviso(confirmacion);
    }catch(e){setError(e instanceof Error?e.message:"No pudimos guardar el producto.");}
    finally{setOcupado(false);}
  }

  async function elegirArchivo(file:File){
    setErrorFoto("");setArchivo(null);setPreparando(true);
    try{setArchivo(await prepararFotoCatalogo(file));}
    catch(e){setErrorFoto(e instanceof Error?e.message:"No pudimos preparar la foto.");}
    finally{setPreparando(false);}
  }
  async function guardarFoto(eliminar=false){
    if(!foto||ocupado||(!eliminar&&!archivo))return;
    if(eliminar&&!window.confirm("¿Quitar la foto pública de este producto?"))return;
    setOcupado(true);setErrorFoto("");setAviso("");
    try{
      const p=eliminar?await eliminarFotoProducto(comercioId,foto.id):await subirFotoProducto(comercioId,foto.id,archivo!);
      reemplazar(p);setFoto(p);setArchivo(null);setAviso(eliminar?"Foto eliminada.":"Foto publicada en el catálogo.");
    }catch(e){setErrorFoto(e instanceof Error?e.message:"No pudimos publicar la foto.");}
    finally{setOcupado(false);}
  }
  async function desactivar(p:Producto){
    if(ocupado||!window.confirm(`¿Desactivar "${p.nombre}"? Dejará de estar disponible para nuevos pedidos.`))return;
    setOcupado(true);setError("");setAviso("");
    try{reemplazar(await desactivarProducto(comercioId,p.id));if(foto?.id===p.id)setFoto(null);if(editando?.id===p.id){setForm(null);setEditando(null);}setAviso("Producto desactivado.");}
    catch(e){setError(e instanceof Error?e.message:"No pudimos desactivar el producto.");}
    finally{setOcupado(false);}
  }
  async function actualizar(){
    if(ocupado)return;setOcupado(true);setError("");
    try{setProductos(await listarProductos(comercioId));setCargaValida(true);}
    catch(e){setCargaValida(false);setError(e instanceof Error?e.message:"No pudimos actualizar el catálogo.");}
    finally{setOcupado(false)}
  }
  const activos=productos.filter(p=>p.estado==="ACTIVO");
  const visibles=productos.filter(p=>coincideStock(p,filtroStock)&&(estado==="TODOS"||p.estado===estado)&&[p.nombre,p.categoria_producto,p.presentacion].some(t=>t?.toLocaleLowerCase("es-AR").includes(busqueda.trim().toLocaleLowerCase("es-AR"))));
  return <div className="merchant-products-world"><PageContainer><section className="gestion-catalogo">
    <Link className="gestion-volver" to={`/mis-comercios/${comercioId}`}><ArrowLeft size={18}/> Mi comercio</Link>
    <header className="gestion-hero"><div><h1>Mi catálogo</h1><p>Productos, presentación, precios y stock.</p></div><Button disabled={ocupado||cargando||!cargaValida} onClick={()=>abrirForm()}><Plus size={18}/> Nuevo producto</Button></header>
    <div className="gestion-metricas gestion-metricas-filtrables">
      <button aria-pressed={filtroStock==="TODOS"&&estado==="ACTIVO"} onClick={()=>{setEstado("ACTIVO");cambiarStock("TODOS");}}><span>Productos activos</span><strong>{cargaValida?activos.length:"—"}</strong></button>
      <button aria-pressed={filtroStock==="AGOTADO"} onClick={()=>{setEstado("ACTIVO");cambiarStock("AGOTADO");}}><span>Agotados</span><strong>{cargaValida?activos.filter(p=>estadoStock(p)==="AGOTADO").length:"—"}</strong></button>
      <button aria-pressed={filtroStock==="BAJO"} onClick={()=>{setEstado("ACTIVO");cambiarStock("BAJO");}}><span>Stock bajo</span><strong>{cargaValida?activos.filter(p=>estadoStock(p)==="BAJO").length:"—"}</strong></button>
    </div>
    <p className="gestion-stock-guia">Stock bajo: de 1 a {UMBRAL_STOCK_BAJO} unidades. Las alertas incluyen productos agotados y con stock bajo.</p>
    {error&&<div className="gestion-error" role="alert">{error}<Button variant="secondary" disabled={ocupado} onClick={()=>void actualizar()}>Actualizar listado</Button></div>}
    {aviso&&<p className="gestion-aviso" role="status">{aviso}</p>}
    {form&&<form id="gestion-catalogo-editor" className="gestion-editor" onSubmit={e=>{e.preventDefault();void guardar();}}>
      <h2>{editando?"Editar producto":"Nuevo producto"}</h2>
      <SelectorFotoProducto producto={editando} preview={preview} archivo={archivo} ocupado={guardando} preparando={preparando} error={errorFoto} elegir={f=>void elegirArchivo(f)} limpiar={()=>{setArchivo(null);setErrorFoto("");}}/>
      <div className="gestion-campos">
        <label className="gestion-ancho">Nombre<input required maxLength={120} disabled={ocupado} value={form.nombre} onChange={e=>cambiar("nombre",e.target.value)} placeholder="Ej. Café tostado"/></label>
        <label className="gestion-precio-campo">Precio de venta (ARS)<input type="text" inputMode="decimal" maxLength={16} required disabled={ocupado} value={form.precio} onChange={e=>cambiar("precio",e.target.value)} placeholder="Ej. 2500" aria-describedby="gestion-precio-ayuda" aria-invalid={!!form.precio&&!normalizarPrecioARS(form.precio)}/><span id="gestion-precio-ayuda">{normalizarPrecioARS(form.precio)?<strong>El cliente verá {moneda(normalizarPrecioARS(form.precio)!)} por unidad</strong>:"Ingresá 2500 o 2.500,50 (pesos argentinos)."}</span></label>
        <label>Stock (unidades)<input type="number" min="0" max="2147483647" step="1" required disabled={ocupado} value={form.stock} onChange={e=>cambiar("stock",e.target.value)}/></label>
        <label>Categoría<input maxLength={60} disabled={ocupado} value={form.categoria_producto} onChange={e=>cambiar("categoria_producto",e.target.value)} placeholder="Ej. Almacén"/></label>
        <label>Presentación<input maxLength={80} disabled={ocupado} value={form.presentacion} onChange={e=>cambiar("presentacion",e.target.value)} placeholder="Ej. Paquete de 250 g"/></label>
        <label className="gestion-ancho">Descripción<textarea rows={3} maxLength={500} disabled={ocupado} value={form.descripcion} onChange={e=>cambiar("descripcion",e.target.value)} placeholder="Características reales del producto, variedad o contenido."/></label>
      </div>
      {error&&<p className="gestion-foto-error" role="alert">{error}</p>}
      <div className="gestion-acciones"><Button variant="secondary" type="button" disabled={ocupado} onClick={()=>{setForm(null);setEditando(null);setArchivo(null);setErrorFoto("");}}>Cancelar</Button><Button type="submit" disabled={ocupado||!!errorFoto||!normalizarPrecioARS(form.precio)}>{guardando?"Guardando…":preparando?"Preparando imagen…":archivo?"Guardar producto y foto":"Guardar producto"}</Button></div>
    </form>}
    {foto&&<section id="gestion-catalogo-editor" className="gestion-editor">
      <h2><Camera size={22}/> Foto de {foto.nombre}</h2>
      <SelectorFotoProducto producto={foto} preview={preview} archivo={archivo} ocupado={guardando} preparando={preparando} error={errorFoto} elegir={f=>void elegirArchivo(f)} limpiar={()=>{setArchivo(null);setErrorFoto("");}} quitar={()=>void guardarFoto(true)}/>
      <div className="gestion-acciones">
        <Button type="button" variant="secondary" disabled={ocupado} onClick={()=>{setFoto(null);setArchivo(null);setErrorFoto("");}}>Cerrar</Button>
        {foto.estado==="ACTIVO"&&<Button type="button" disabled={!archivo||ocupado} onClick={()=>void guardarFoto()}>{guardando?"Guardando…":"Publicar foto"}</Button>}
      </div>
    </section>}
    <div className="gestion-filtros"><label><Search size={18}/><input aria-label="Buscar mis productos" value={busqueda} onChange={e=>setBusqueda(e.target.value)} placeholder="Buscar en mi catálogo"/></label><select aria-label="Estado del producto" value={estado} onChange={e=>setEstado(e.target.value)}><option value="TODOS">Todos</option><option value="ACTIVO">Activos</option><option value="INACTIVO">Inactivos</option></select><select aria-label="Filtrar por stock" value={filtroStock} onChange={e=>{setEstado("TODOS");cambiarStock(e.target.value as FiltroStock);}}><option value="TODOS">Todo el stock</option><option value="ALERTAS">Alertas de stock</option><option value="AGOTADO">Agotados</option><option value="BAJO">Stock bajo</option></select><Button variant="secondary" disabled={ocupado||cargando||editorAbierto} onClick={()=>void actualizar()}><RefreshCw size={16}/> Actualizar</Button></div>
    {cargando?<LoadingState message="Cargando productos…"/>:!cargaValida?<div className="gestion-vacio"><h2>No pudimos verificar el catálogo</h2><p>Actualizá el listado antes de hacer cambios.</p></div>:visibles.length===0?<div className="gestion-vacio"><Package size={35}/><h2>{productos.length?"No encontramos coincidencias":"Tu catálogo está vacío"}</h2><p>{productos.length?"Cambiá los filtros.":"Agregá tu primer producto para empezar."}</p>{productos.length>0&&<Button variant="secondary" onClick={()=>{setEstado("TODOS");cambiarStock("TODOS");setBusqueda("");}}>Limpiar filtros</Button>}</div>:
      <div className="gestion-grid">{visibles.map(p=><article key={p.id} className="gestion-producto">
        <FotoProducto comercioId={p.comercio_id} productoId={p.id} nombre={p.nombre} version={p.foto_version}/>
        <div className="gestion-producto-datos">
          <span className={p.estado==="ACTIVO"?"gestion-estado":"gestion-estado gestion-estado--inactivo"}>{p.estado==="ACTIVO"?"Activo":"Inactivo"}</span>
          <h3>{p.nombre}</h3>
          {p.presentacion&&<span className="ficha-presentacion">{p.presentacion}</span>}
          {p.categoria_producto&&<small>{p.categoria_producto}</small>}
          <div className="gestion-precio-stock"><strong>{moneda(p.precio)}</strong><span className="gestion-stock-badge" data-stock={estadoStock(p)}>{p.stock} u. · {estadoStock(p)==="AGOTADO"?"Agotado":estadoStock(p)==="BAJO"?"Stock bajo":estadoStock(p)==="INACTIVO"?"Inactivo":"Disponible"}</span></div>
          {p.estado==="ACTIVO"&&<div className="gestion-acciones"><Button variant="secondary" disabled={ocupado} onClick={()=>abrirForm(p)}>Editar precio y datos</Button><Button variant="secondary" disabled={ocupado} onClick={()=>abrirFoto(p)}><ImagePlus size={16}/> {p.foto_version?"Cambiar foto":"Agregar foto"}</Button><Button variant="danger" disabled={ocupado} onClick={()=>void desactivar(p)}>Desactivar</Button></div>}
          {p.estado!=="ACTIVO"&&p.foto_version&&<Button variant="secondary" disabled={ocupado} onClick={()=>abrirFoto(p)}>Gestionar foto</Button>}
        </div>
      </article>)}</div>}
  </section></PageContainer></div>;
}
