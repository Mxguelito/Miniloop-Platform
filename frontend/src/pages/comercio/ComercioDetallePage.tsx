import BrandMark from "../../components/branding/BrandMark";
import ConfirmationDialog, { useConfirmation } from "../../components/ui/ConfirmationDialog";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";

import {
  crearPedido,
  listarProductos,
  obtenerComercio,
  obtenerPedido,
} from "../../services/api";

import type {
  Comercio,
  Producto,
  PedidoCreate,
  PedidoDetalle,
} from "../../services/api";

import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import LoadingState from "../../components/ui/LoadingState";
import PageContainer from "../../components/ui/PageContainer";
import { cotizarDelivery, type CotizacionDelivery } from "../../services/api/catalogo-cliente";
import "../../styles/components/catalogo-cliente.css";
import { ValoracionComercio } from "../../components/commerce/ValoracionesComercio";
import FotoComercio from "../../components/commerce/FotoComercio";
import FotoProducto from "../../components/products/FotoProducto";
import { monedaPedido } from "../../components/orders/OrderReceipt";
import ProductCard from "../../components/products/ProductCard";
import { estadoComercio } from "../../utils/estadoComercio";
import { prepararRecompra } from "../../utils/repetirCompra";
import { deliveryListo } from "../../utils/checkoutDelivery";
import { refrescarCatalogo } from "../../utils/refrescarCatalogo";
import { ArrowLeft, ArrowRight, MapPin, RotateCcw, ShoppingBag, Store, Bike, RefreshCw, CheckCircle2, Minus, Plus } from "lucide-react";
import "../../styles/components/commerce-shop-detail.css";
import "../../styles/components/recompra.css";
import "../../styles/components/delivery-operacion.css";

interface ItemCarrito {
  producto: Producto;
  cantidad: number;
}

function ComercioDetallePage() {
  const { id } = useParams();
  return <Detalle key={id} comercioId={Number(id)}/>;
}
function Detalle({comercioId}:{comercioId:number}) {
  const confirmation = useConfirmation();
  const { state } = useLocation();
  const origen = Number(state?.consorcioId);
  const volver = Number.isSafeInteger(origen) && origen > 0 ? `/consorcios/${origen}/comercios` : state?.desdeMiNegocio ? `/mis-comercios/${comercioId}` : state?.desdeDirectorio ? "/comercios?vista=comercios" : "/comercios";

  const productoInicial = Number(state?.productoId);
  const pedidoOrigen = Number(state?.repetirPedidoId);
  const [recompra,setRecompra]=useState<PedidoDetalle|null>(null);
  const [errorRecompra,setErrorRecompra]=useState("");
  const [cargandoRecompra,setCargandoRecompra]=useState(false);
  useEffect(()=>{
    setRecompra(null);setErrorRecompra("");setCargandoRecompra(false);
    if(!Number.isSafeInteger(pedidoOrigen)||pedidoOrigen<=0)return;
    let vigente=true;setCargandoRecompra(true);
    obtenerPedido(pedidoOrigen).then(p=>{if(!vigente)return;if(p.comercio_id!==comercioId||p.estado!=="ENTREGADO")throw new Error("Solo podés repetir compras entregadas de este comercio.");setRecompra(p);})
      .catch(e=>{if(vigente)setErrorRecompra(e instanceof Error?e.message:"No pudimos abrir la compra anterior.");})
      .finally(()=>{if(vigente)setCargandoRecompra(false);});
    return()=>{vigente=false;};
  },[pedidoOrigen,comercioId]);
  const [zonaConfirmada,setZonaConfirmada]=useState<number|null>(null);
  const [cotizacion,setCotizacion] = useState<CotizacionDelivery|null>(null);
  const [cotizando,setCotizando] = useState(true);
  const [actualizarCotizacion,setActualizarCotizacion] = useState(0);
  const [errorCotizacion,setErrorCotizacion] = useState("");
  const [pedidoConfirmado,setPedidoConfirmado]=useState<number|null>(null);
  const [comercio, setComercio] =
    useState<Comercio | null>(null);

  const [productos, setProductos] =
    useState<Producto[]>([]);

  const intentoPedido = useRef<PedidoCreate|null>(null);
  const [enviando, setEnviando] = useState(false);
  const [reintento, setReintento] = useState(false);
  const [carrito, setCarrito] =
    useState<ItemCarrito[]>([]);

  const [cargando, setCargando] =
    useState(true);

  const [error, setError] =
    useState("");

  const [mensaje, setMensaje] =
    useState("");
  const [avisoStock,setAvisoStock]=useState("");
  const [recargar,setRecargar]=useState(0);
  const [carritoVisible,setCarritoVisible]=useState(false);
  const carritoRef=useRef<HTMLElement|null>(null);
  const unidades=carrito.reduce((n,i)=>n+i.cantidad,0);
  useEffect(()=>{if(pedidoConfirmado)document.getElementById("pedido-confirmado")?.scrollIntoView({block:"center",behavior:"instant"});},[pedidoConfirmado]);
  useEffect(()=>{
    const nodo=carritoRef.current;
    if(!nodo||typeof IntersectionObserver==="undefined")return;
    const observer=new IntersectionObserver(([entrada])=>setCarritoVisible(entrada.isIntersecting));
    observer.observe(nodo);
    return()=>observer.disconnect();
  },[cargando,comercio]);

  const [busqueda, setBusqueda] =
    useState("");
  const [categoriaProducto,setCategoriaProducto]=useState("");
  const [soloDisponibles,setSoloDisponibles]=useState(false);

    const [tipoEntrega, setTipoEntrega] =
  useState<"RETIRO" | "DELIVERY">("RETIRO");

const [destino, setDestino] =
  useState("");

  // =========================
  // CARGAR DATOS
  // =========================

  useEffect(()=>{
    const ctrl=new AbortController();
    setCotizando(true);setCotizacion(null);setErrorCotizacion("");setZonaConfirmada(null);
    cotizarDelivery(comercioId,ctrl.signal).then(r=>{if(!ctrl.signal.aborted)setCotizacion(r)})
      .catch(e=>{if(!ctrl.signal.aborted)setErrorCotizacion(e instanceof Error?e.message:"No pudimos consultar el envío.")})
      .finally(()=>{if(!ctrl.signal.aborted)setCotizando(false)});
    return()=>ctrl.abort();
  },[comercioId,actualizarCotizacion]);

  useEffect(() => {
    let vigente=true;
    const cargarDatos = async () => {
      try {
        setError("");
        setCargando(true);

        const [
          comercioData,
          productosData,
        ] = await Promise.all([
          obtenerComercio(comercioId),
          listarProductos(comercioId),
        ]);

        if(!vigente)return;
        setComercio(comercioData);




        setProductos(
  productosData.filter(
    (producto) =>
      producto.estado === "ACTIVO"
  )
);


      } catch (err) {
        if (vigente) setError(err instanceof Error?err.message:"No pudimos cargar el comercio.");
      } finally {
        if(vigente)setCargando(false);
      }
    };

    cargarDatos();
    return()=>{vigente=false};
  }, [comercioId,productoInicial,recargar]);

  // =========================
  // BUSCAR PRODUCTOS
  // =========================

  const focoProducto=useRef<number|null>(null);
  useEffect(()=>{
    if(cargando||!Number.isSafeInteger(productoInicial)||productoInicial<=0||focoProducto.current===productoInicial)return;
    const card=document.getElementById(`producto-${productoInicial}`);
    if(card){focoProducto.current=productoInicial;card.focus({preventScroll:true});card.scrollIntoView({block:"center"});}
  },[cargando,productos,productoInicial]);
  const categoriasProducto=[...new Set(productos.map(p=>p.categoria_producto).filter((v):v is string=>Boolean(v)))].sort();
  const productosFiltrados=productos.filter(p=>
    (!categoriaProducto||p.categoria_producto===categoriaProducto)&&(!soloDisponibles||p.stock>0)&&
    [p.nombre,p.categoria_producto,p.presentacion,p.descripcion].some(v=>v?.toLocaleLowerCase("es-AR").includes(busqueda.trim().toLocaleLowerCase("es-AR")))
  );

  // =========================
  // AGREGAR PRODUCTO
  // =========================

  const agregarProducto = (
    producto: Producto
  ) => {
    if (enviando || avisoStock || intentoPedido.current || comercio?.estado !== "ACTIVO" || comercio.disponibilidad_pedidos !== "RECIBIENDO_PEDIDOS" || producto.stock<=0) return;
    setMensaje("");setPedidoConfirmado(null);

    setCarrito((actual) => {
      const existente = actual.find(
        (item) =>
          item.producto.id === producto.id
      );

      if (existente) {
        if (
          existente.cantidad >= producto.stock
        ) {
          return actual;
        }

        return actual.map((item) =>
          item.producto.id === producto.id
            ? {
                ...item,
                cantidad: item.cantidad + 1,
              }
            : item
        );
      }

      return [
        ...actual,
        {
          producto,
          cantidad: 1,
        },
      ];
    });
  };

  // =========================
  // QUITAR PRODUCTO
  // =========================

  const quitarProducto = (
    productoId: number
  ) => {
    if (intentoPedido.current) return;
    setCarrito((actual) =>
      actual
        .map((item) =>
          item.producto.id === productoId
            ? {
                ...item,
                cantidad: item.cantidad - 1,
              }
            : item
        )
        .filter(
          (item) => item.cantidad > 0
        )
    );
  };

  // =========================
  // CANTIDAD DEL PRODUCTO
  // =========================

  const obtenerCantidad = (
    productoId: number
  ) => {
    return (
      carrito.find(
        (item) =>
          item.producto.id === productoId
      )?.cantidad ?? 0
    );
  };

  // =========================
  // TOTAL
  // =========================

  const total = carrito.reduce(
    (acumulado, item) =>
      acumulado +
      Number(item.producto.precio) *
        item.cantidad,
    0
  );

  // =========================
  // CONFIRMAR PEDIDO
  // =========================

  const confirmarPedido = async () => {
    if (enviando) return;
    try {
      setError("");
      setMensaje("");

      if (carrito.length === 0) {
        setError(
          "Agregá al menos un producto."
        );
        return;
      }

      if (
  tipoEntrega === "DELIVERY" &&
  !destino.trim()
) {
  setError(
    "Ingresá la dirección de entrega."
  );
  return;
}

      if (!intentoPedido.current) {
        if (comercio?.estado !== "ACTIVO" || comercio.disponibilidad_pedidos !== "RECIBIENDO_PEDIDOS") {
          setError("El comercio no está recibiendo pedidos."); return;
        }
        if (tipoEntrega === "DELIVERY" && !deliveryListo(cotizacion,destino,zonaConfirmada,cotizando)) {
          setError("Consultá el envío y confirmá que el destino pertenece a la zona indicada."); return;
        }
        if (tipoEntrega === "DELIVERY" && cotizacion && !await confirmation.ask({title:"Confirmar pedido con delivery",message:"Revisá tu dirección y el importe antes de enviar el pedido. No se realiza un pago electrónico.",detail:`${destino.trim()} · ${cotizacion.zona}\nProductos: ${monedaPedido(total)} · Envío: ${monedaPedido(cotizacion.costo)}\nTotal: ${monedaPedido(total+Number(cotizacion.costo))}`,confirmLabel:"Confirmar pedido"})) return;
        intentoPedido.current = {
          operacion_id: crypto.randomUUID(),
          items: carrito.map(item => ({
            producto_id: item.producto.id, cantidad: item.cantidad,
            precio_unitario: Number(item.producto.precio).toFixed(2),
          })),
          tipo_entrega: tipoEntrega,
          destino: tipoEntrega === "DELIVERY" ? destino.trim() : null,
          ...(tipoEntrega === "DELIVERY" && cotizacion ? {costo_delivery_esperado: Number(cotizacion.costo).toFixed(2), zona_destino_id: zonaConfirmada ?? undefined} : {}),
        };
      }
      setEnviando(true); setReintento(true);
      const pedido = await crearPedido(comercioId, intentoPedido.current);
      intentoPedido.current = null; setReintento(false);

      setCarrito([]);
      setTipoEntrega("RETIRO");
setDestino("");setZonaConfirmada(null);

      setMensaje(pedido.tipo_entrega==="DELIVERY"?`Pedido #${pedido.id} recibido. El envío todavía debe asignarse a un repartidor`:`Pedido #${pedido.id} creado correctamente`);
      setPedidoConfirmado(pedido.id);



      const inventario=await refrescarCatalogo(()=>listarProductos(comercioId));
      if(inventario.ok){
        setProductos(inventario.productos);
        setAvisoStock("");
      }else{
        setAvisoStock("Tu pedido fue creado. No pudimos actualizar las existencias; actualizá el catálogo antes de volver a comprar.");
      }

    } catch (err) {
      setError(err instanceof Error?err.message:"No pudimos confirmar el resultado del pedido.");
    } finally {
      setEnviando(false);
    }
  };

  // =========================
  // ESTADOS DE PANTALLA
  // =========================

  if (cargando) {
    return (
      <div className="commerce-detail-world shop-detail-market"><PageContainer>
        <LoadingState
          message="Cargando comercio..."
        />
      </PageContainer></div>
    );
  }

  if (error && !comercio) {
    return (
      <div className="commerce-detail-world shop-detail-market"><PageContainer>
        <EmptyState
          title="No pudimos abrir el comercio"
          description={error}
        />

        <Button variant="secondary" onClick={()=>setRecargar(n=>n+1)}>Reintentar</Button>
        <Link
          className="back-link"
          to={Number.isSafeInteger(pedidoOrigen)&&pedidoOrigen>0?"/mis-pedidos":volver}
        >
          {Number.isSafeInteger(pedidoOrigen)&&pedidoOrigen>0?"← Volver a mis compras":"← Volver a comercios"}
        </Link>
      </PageContainer></div>
    );
  }

  if (!comercio) {
    return null;
  }

  const lineasRecompra=recompra?prepararRecompra(recompra,comercioId,productos):[];
  const puedeRepetir=comercio.estado==="ACTIVO"&&comercio.disponibilidad_pedidos==="RECIBIENDO_PEDIDOS"&&!reintento&&!enviando&&!avisoStock&&lineasRecompra.some(l=>l.cantidad>0);
  const monedaRecompra=(v:number)=>v.toLocaleString("es-AR",{style:"currency",currency:"ARS"});
  async function cargarRecompra(){
    if(!puedeRepetir||intentoPedido.current)return;
    if(carrito.length&&!await confirmation.ask({title:"Reemplazar carrito",message:"Se reemplazarán los productos actuales por los disponibles de la compra anterior.",confirmLabel:"Reemplazar carrito"}))return;
    setCarrito(lineasRecompra.flatMap(l=>l.producto&&l.cantidad>0?[{producto:l.producto,cantidad:l.cantidad}]:[]));
    setRecompra(null);setTipoEntrega("RETIRO");setDestino("");setZonaConfirmada(null);setMensaje("");setPedidoConfirmado(null);setError("");
    requestAnimationFrame(()=>document.getElementById("tu-pedido")?.scrollIntoView({block:"start"}));
  }

  // =========================
  // PANTALLA
  // =========================

  return (
    <div className="commerce-detail-world shop-detail-market">
      <PageContainer>
        <ConfirmationDialog {...confirmation}/>

        <nav className="shop-detail-nav">
          <Link to={Number.isSafeInteger(pedidoOrigen)&&pedidoOrigen>0?"/mis-pedidos":volver}><ArrowLeft size={19}/> {Number.isSafeInteger(pedidoOrigen)&&pedidoOrigen>0?"Mis compras":state?.desdeMiNegocio?"Mi negocio":Number.isSafeInteger(origen)&&origen>0?"Mi comunidad":"Mercado"}</Link>
          <BrandMark className="auralovi-mark--nav" />
          <Link to="/mis-pedidos"><ShoppingBag size={18}/> Mis pedidos</Link>
        </nav>
        <header className="shop-detail-heading">
          <div className="shop-detail-store-icon"><FotoComercio id={comercio.id} nombre={comercio.nombre} categoria={comercio.categoria} version={comercio.foto_perfil_version} large/></div>
          <span>{comercio.categoria}</span>
          <h1>{comercio.nombre}</h1>
          <p><MapPin size={16}/>{comercio.direccion}</p>
          <span className="shop-detail-status" data-active={estadoComercio(comercio).recibe}>
            {estadoComercio(comercio).etiqueta}
          </span>
        </header>

        {cargandoRecompra&&<p role="status">Cargando tu compra anterior…</p>}
        {errorRecompra&&<p className="error-message" role="alert">{errorRecompra}</p>}
        {recompra&&<section className="recompra-panel" aria-label="Repetir compra">
          <header><RotateCcw size={25}/><div><h2>Volvé a comprar</h2><p>Pedido #{recompra.id}. Revisá los precios y cantidades disponibles hoy.</p></div></header>
          <div className="recompra-lista">{lineasRecompra.map(l=><div className="recompra-linea" key={l.id}><div><strong>{l.nombre}</strong><small>{l.solicitada} solicitadas · {l.cantidad} para agregar</small>{l.cantidad<l.solicitada&&<small className="recompra-alerta">{l.cantidad===0?"No disponible":"Stock insuficiente: cantidad reducida"}</small>}</div><div>{l.producto&&<strong>{monedaRecompra(Number(l.producto.precio))} / u.</strong>}{l.cambioPrecio&&<small className="recompra-alerta">Precio actualizado (antes {monedaRecompra(l.precioAnterior)})</small>}</div></div>)}</div>
          <div className="recompra-total"><span>Subtotal actual de productos</span><strong>{monedaRecompra(lineasRecompra.reduce((n,l)=>n+l.cantidad*Number(l.producto?.precio??0),0))}</strong></div>
          <small>Esto solo prepara el carrito. Elegí nuevamente retiro o delivery; el pedido se crea al confirmar y no se procesa un pago en esta pantalla.</small>
          <div className="recompra-acciones"><Button variant="secondary" onClick={()=>setRecompra(null)}>Cancelar</Button><Button disabled={!puedeRepetir} onClick={cargarRecompra}>Cargar disponibles al carrito</Button></div>
        </section>}
        {/* =====================
            PRODUCTOS
        ===================== */}

        <section className="products-section">
          <h2>Productos de la tienda</h2>
          {comercio.estado !== "ACTIVO" || comercio.disponibilidad_pedidos !== "RECIBIENDO_PEDIDOS" ? <p role="status">Este comercio no recibe pedidos por el momento.</p>:null}
          {avisoStock&&<div className="shop-stock-warning" role="status">{avisoStock}<Button variant="secondary" disabled={enviando} onClick={async()=>{
            setEnviando(true);
            const inventario=await refrescarCatalogo(()=>listarProductos(comercioId));
            if(inventario.ok){setProductos(inventario.productos);setAvisoStock("");}
            else setAvisoStock("Tu pedido sigue confirmado. No pudimos actualizar las existencias.");
            setEnviando(false);
          }}>Actualizar catálogo</Button></div>}

          {productos.length>0&&productos.every(p=>p.stock<=0)&&<p className="shop-stock-warning" role="status">Los productos publicados están agotados por ahora.</p>}
          {productos.length > 0 && (
            <div className="ficha-buscador">
              <label htmlFor="buscar-producto">
                Buscar producto
              </label>

              <input
                id="buscar-producto"
                type="search"
                placeholder="Nombre o categoría"
                value={busqueda}
                onChange={(e) =>
                  setBusqueda(e.target.value)
                }
              />
              <div className="ficha-buscador-filtros">
                <label>Categoría<select value={categoriaProducto} onChange={e=>setCategoriaProducto(e.target.value)}><option value="">Todas</option>{categoriasProducto.map(c=><option key={c} value={c}>{c}</option>)}</select></label>
                <label><input type="checkbox" checked={soloDisponibles} onChange={e=>setSoloDisponibles(e.target.checked)}/> Solo disponibles</label>
                {(busqueda||categoriaProducto||soloDisponibles)&&<button className="catalogo-restablecer" type="button" onClick={()=>{setBusqueda("");setCategoriaProducto("");setSoloDisponibles(false);}}>Ver todos</button>}
              </div>
            </div>
          )}

          {productos.length === 0 ? (
            <EmptyState
              title="Todavía no hay productos"
              description="El comercio aún no publicó su catálogo."
              action={<Link className="commerce-action" to={state?.desdeMiNegocio? `/mis-comercios/${comercioId}/productos` : "/comercios"}>{state?.desdeMiNegocio?"Administrar productos":"Explorar otros comercios"}<ArrowRight size={17}/></Link>}
            />
          ) : productosFiltrados.length === 0 ? (
            <EmptyState
              title="No encontramos productos con esos filtros"
              description="Probá otra búsqueda o restablecé los filtros."
              action={<button type="button" className="commerce-action commerce-action--outline" onClick={()=>{setBusqueda("");setCategoriaProducto("");setSoloDisponibles(false);}}>Restablecer filtros</button>}
            />
          ) : (
            <div className={`products-grid ${productosFiltrados.length===1?"products-grid--single":""}`}>
              {productosFiltrados.map(
                (producto) => (
                  <ProductCard
                    key={producto.id}
                    bloqueado={enviando || Boolean(avisoStock) || reintento || comercio.estado !== "ACTIVO" || comercio.disponibilidad_pedidos !== "RECIBIENDO_PEDIDOS"}
                    producto={producto}
                    cantidad={
                      obtenerCantidad(
                        producto.id
                      )
                    }
                    onAgregar={
                      agregarProducto
                    }
                    onQuitar={
                      quitarProducto
                    }
                  />
                )
              )}
            </div>
          )}
        </section>

        {/* =====================
            TU PEDIDO
        ===================== */}

        {(productos.length>0||carrito.length>0||Boolean(mensaje))&&<section className="cart-section" id="tu-pedido" ref={carritoRef}>
          <header className="checkout-heading"><h2>Tu pedido</h2>{carrito.length>0&&<span>{unidades} {unidades===1?"unidad":"unidades"}</span>}</header>

          {carrito.length === 0 &&
            !mensaje && (
              <div className="shop-empty-cart"><ShoppingBag size={24}/><p>Elegí productos para armar tu pedido.</p></div>
            )}

          {carrito.length > 0 && (
            <Card className="cart-card">

              <div className="cart-card__items">
                {carrito.map(item=><div className="cart-item" key={item.producto.id}>
                  <FotoProducto comercioId={item.producto.comercio_id} productoId={item.producto.id} nombre={item.producto.nombre} version={item.producto.foto_version}/>
                  <div className="checkout-item-info"><strong>{item.producto.nombre}</strong><small>{monedaPedido(item.producto.precio)} / unidad</small></div>
                  <strong className="checkout-item-price">{monedaPedido(Number(item.producto.precio)*item.cantidad)}</strong>
                  <div className="checkout-quantity">
                    <button type="button" disabled={enviando||reintento} aria-label={`Quitar una unidad de ${item.producto.nombre}`} onClick={()=>quitarProducto(item.producto.id)}><Minus size={18}/></button>
                    <output aria-label="Cantidad">{item.cantidad}</output>
                    <button type="button" disabled={enviando||reintento||Boolean(avisoStock)||!estadoComercio(comercio).recibe||item.cantidad>=item.producto.stock} aria-label={`Agregar una unidad de ${item.producto.nombre}`} onClick={()=>agregarProducto(item.producto)}><Plus size={18}/></button>
                  </div>
                </div>)}
              </div>
              <fieldset className="cart-delivery-options">
                <legend>¿Cómo querés recibir tu pedido?</legend>
                <label className="checkout-method" data-selected={tipoEntrega==="RETIRO"}>
                  <input type="radio" name="tipo-entrega" value="RETIRO" checked={tipoEntrega==="RETIRO"} disabled={enviando||reintento} onChange={()=>{setTipoEntrega("RETIRO");setDestino("");setZonaConfirmada(null);}}/>
                  <Store size={23}/><span><strong>Retiro en el local</strong><small>Sin costo de envío</small></span>
                </label>
                <label className="checkout-method" data-selected={tipoEntrega==="DELIVERY"} data-unavailable={!cotizacion?.disponible}>
                  <input type="radio" name="tipo-entrega" value="DELIVERY" checked={tipoEntrega==="DELIVERY"} disabled={enviando||reintento||!cotizacion?.disponible} onChange={()=>setTipoEntrega("DELIVERY")}/>
                  <Bike size={23}/><span><strong>Delivery</strong><small>{cotizando?"Consultando disponibilidad…":cotizacion?.disponible?`Envío ${monedaPedido(cotizacion.costo)} · ${cotizacion.zona ?? "Zona del comercio"}`:"No disponible por ahora"}</small></span>
                </label>
                <div className="checkout-quote" data-available={Boolean(cotizacion?.disponible)}><small role="status">{cotizando?"Consultando repartidores…":errorCotizacion||cotizacion?.motivo||"El repartidor podrá aceptar el envío cuando el comercio empiece a preparar tu pedido."}</small><button className="checkout-secondary" type="button" disabled={cotizando||reintento||enviando} onClick={()=>setActualizarCotizacion(n=>n+1)}><RefreshCw size={16}/> Actualizar envío</button></div>
              </fieldset>

{tipoEntrega === "DELIVERY" && (
  <div className="cart-delivery-address checkout-destination">
    <div className="checkout-destination-heading"><MapPin size={19}/><strong>Destino del envío</strong></div>

    <label htmlFor="direccion-delivery">
      Dirección de entrega
    </label>

    <input
      id="direccion-delivery"
      type="text"
      value={destino}
      disabled={reintento||enviando}
      onChange={(e) => {setDestino(e.target.value);setZonaConfirmada(null);}}
      placeholder="Ej: Av. Rivadavia 1234"
      maxLength={255}
    />
    {cotizacion?.zona_id&&<label className="delivery-zona-confirmacion"><input type="checkbox" disabled={reintento||enviando||cotizando} checked={zonaConfirmada===cotizacion.zona_id} onChange={e=>setZonaConfirmada(e.target.checked?cotizacion.zona_id:null)}/><span>Confirmo que la dirección de entrega está dentro de <strong>{cotizacion.zona}</strong>.</span></label>}
    <small>La zona se comprueba contra la del comercio; la dirección no se verifica por GPS. Si está fuera de la zona, elegí retiro.</small>
  </div>
)}
              <div className="checkout-totals">
                <div><span>Productos</span><strong>{monedaPedido(total)}</strong></div>
                {tipoEntrega==="RETIRO"?<div><span>Retiro</span><strong>Sin cargo</strong></div>:<div><span>Envío</span><strong>{intentoPedido.current?.costo_delivery_esperado!=null||cotizacion?.disponible?monedaPedido(intentoPedido.current?.costo_delivery_esperado??cotizacion!.costo):"Por confirmar"}</strong></div>}
                <div className="checkout-total-final"><span>Total {tipoEntrega==="DELIVERY"?"con envío":""}</span><strong>{tipoEntrega==="RETIRO"?monedaPedido(total):intentoPedido.current?.costo_delivery_esperado!=null||cotizacion?.disponible?monedaPedido(total+Number(intentoPedido.current?.costo_delivery_esperado??cotizacion!.costo)):"Por confirmar"}</strong></div>
              </div>
              {error&&<p className="checkout-error" role="alert">{error}</p>}
              <small className="checkout-payment-note">Confirmar el pedido no realiza un pago electrónico.</small>
              <Button
                fullWidth
                onClick={confirmarPedido}
                disabled={enviando || (!reintento && (comercio.estado !== "ACTIVO" || comercio.disponibilidad_pedidos !== "RECIBIENDO_PEDIDOS" || (tipoEntrega==="DELIVERY"&&!deliveryListo(cotizacion,destino,zonaConfirmada,cotizando))))}
              >
                {enviando ? "Enviando..." : reintento ? "Reintentar mismo pedido" : tipoEntrega==="DELIVERY" ? "Confirmar pedido con delivery" : "Confirmar pedido"}
              </Button>
              {reintento && <><p>Ante un error de conexión, reintentá la misma operación para evitar duplicados.</p><Button variant="secondary" disabled={enviando} onClick={async()=>{if(!await confirmation.ask({title:"Descartar intento",message:"Revisá Mis pedidos antes de volver a comprar: el intento podría haberse registrado.",confirmLabel:"Descartar intento",tone:"danger"}))return;intentoPedido.current=null;setReintento(false);setCarrito([]);try{setProductos((await listarProductos(comercioId)).filter(p=>p.estado==="ACTIVO"))}catch{setError("No pudimos actualizar los productos.")}}}>Descartar intento y actualizar</Button><Link to="/mis-pedidos">Revisar mis pedidos</Link></>}

            </Card>
          )}
          {mensaje&&<section id="pedido-confirmado" className="checkout-confirmed" role="status"><span className="checkout-confirmed-icon"><CheckCircle2 size={30}/></span><div><h3>¡Pedido recibido!</h3><p>{mensaje}. Podés consultar su estado en Mis pedidos.</p></div>{pedidoConfirmado&&<Link className="checkout-confirmed-link" to={`/mis-pedidos/${pedidoConfirmado}`}>Seguir mi pedido <ArrowRight size={19}/></Link>}</section>}
        </section>}
        <ValoracionComercio comercioId={comercioId}/>

        {/* =====================
            MENSAJES
        ===================== */}

        {error && carrito.length===0 && (
          <div
            className="error-message"
            role="alert"
          >
            {error}
          </div>
        )}

        {carrito.length>0&&!carritoVisible&&<aside className="shop-cart-bar" aria-label="Resumen de tu pedido">
          <div><small>{unidades} {unidades===1?"unidad":"unidades"} · Subtotal</small><strong>{total.toLocaleString("es-AR",{style:"currency",currency:"ARS"})}</strong></div>
          <a href="#tu-pedido"><ShoppingBag size={18}/> Ver pedido <ArrowRight size={17}/></a>
        </aside>}
      </PageContainer>
    </div>
  );
}

export default ComercioDetallePage;