import BrandMark from "../../components/branding/BrandMark";
import ConfirmationDialog, { useConfirmation } from "../../components/ui/ConfirmationDialog";
import ReclamosPedido from "../../components/commerce/ReclamosPedido";
import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  cancelarPedido,
  obtenerPedido,
  obtenerCodigoFinal,
  calificarRepartidor,
  resolverSinRepartidor,
} from "../../services/api";

import type {
  PedidoDetalle,
} from "../../services/api";

import { ValorarCompra } from "../../components/commerce/ValoracionesComercio";
import { RotateCcw, ArrowLeft, RefreshCw, Store, Truck, Clock, ShieldCheck, AlertCircle } from "lucide-react";
import OrderReceipt from "../../components/orders/OrderReceipt";
import OrderProgress from "../../components/orders/OrderProgress";
import OrderSyncStatus from "../../components/orders/OrderSyncStatus";
import "../../styles/components/recompra.css";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import LoadingState from "../../components/ui/LoadingState";
import PageContainer from "../../components/ui/PageContainer";
import StatusBadge from "../../components/ui/StatusBadge";

import "../../styles/components/catalogo-cliente.css";
import auraloviOrderStore from "../../assets/orders/auralovi-order-store.webp";


function PedidoDetallePage() {

  const { id } = useParams();
  return <DetallePedido key={id} id={Number(id)}/>;
}
function DetallePedido({id}:{id:number}) {
  const confirmation = useConfirmation();
  const [actualizando,setActualizando]=useState(false);
  const [resolviendo,setResolviendo]=useState(false);
  const [ultimaConsulta,setUltimaConsulta]=useState<Date|null>(null);
  const [seguimientoInterrumpido,setSeguimientoInterrumpido]=useState(false);
  const revisionConsulta=useRef(0);

  const [pedido, setPedido] =
    useState<PedidoDetalle | null>(null);

  const [cargando, setCargando] =
    useState(true);

  const [cancelando, setCancelando] =
    useState(false);

  const [error, setError] =
    useState("");

    const [codigoFinal, setCodigoFinal] =
  useState<string | null>(null);



  const [puntuacion, setPuntuacion] =
  useState<number>(5);

const [comentarioCalificacion, setComentarioCalificacion] =
  useState("");

const [calificando, setCalificando] =
  useState(false);

const [calificacionEnviada, setCalificacionEnviada] =
  useState(false);


  // =========================
  // CARGAR PEDIDO
  // =========================

  const cargarPedido = async () => {
    const revision=++revisionConsulta.current;
    try {
      setError("");

      const pedidoId = Number(id);

      if (Number.isNaN(pedidoId)) {
        throw new Error("Pedido inválido");
      }

      const data =
        await obtenerPedido(pedidoId);

      if(revision!==revisionConsulta.current)return;
      setPedido(data);setUltimaConsulta(new Date());setSeguimientoInterrumpido(false);
      if(!["EN_CAMINO","ESPERANDO_AL_CLIENTE"].includes(data.estado_entrega??""))setCodigoFinal(null);

    } catch (err) {

      if(revision!==revisionConsulta.current)return;
      setSeguimientoInterrumpido(true);
      if (err instanceof Error) {
        setError(err.message);
      }

    } finally {
      setCargando(false);
    }
  };


  useEffect(() => {
    cargarPedido();
    return()=>{revisionConsulta.current++;};
  }, [id]);

  const seguimientoActivo=Boolean(pedido&&!["ENTREGADO","CANCELADO"].includes(pedido.estado)&&(pedido.tipo_entrega==="RETIRO"||pedido.tipo_entrega==="DELIVERY"&&pedido.entrega_id));
  useEffect(()=>{
    if(!seguimientoActivo||actualizando||resolviendo||cancelando||confirmation.options)return;
    let solicitud:AbortController|null=null;
    async function consultar(){
      if(document.visibilityState!=="visible"||solicitud)return;
      const ctrl=new AbortController();solicitud=ctrl;const revision=revisionConsulta.current;
      try{
        const data=await obtenerPedido(id,ctrl.signal);
        if(ctrl.signal.aborted||revision!==revisionConsulta.current)return;
        setPedido(data);setUltimaConsulta(new Date());setSeguimientoInterrumpido(false);
        if(!["EN_CAMINO","ESPERANDO_AL_CLIENTE"].includes(data.estado_entrega??""))setCodigoFinal(null);
      }catch{if(!ctrl.signal.aborted&&revision===revisionConsulta.current)setSeguimientoInterrumpido(true);}
      finally{if(solicitud===ctrl)solicitud=null;}
    }
    const intervalo=window.setInterval(()=>void consultar(),15000);
    const visibilidad=()=>{if(document.visibilityState==="visible")void consultar();else solicitud?.abort();};
    document.addEventListener("visibilitychange",visibilidad);
    return()=>{window.clearInterval(intervalo);document.removeEventListener("visibilitychange",visibilidad);solicitud?.abort();};
  },[id,seguimientoActivo,actualizando,resolviendo,cancelando,confirmation.options]);


  // =========================
  // CANCELAR
  // =========================

  const handleCancelarPedido =
    async () => {

      if (!pedido) {
        return;
      }

      const confirmar =
        await confirmation.ask({title:"¿Cancelar pedido?",message:"Si el estado actual permite cancelar, el pedido dejará de estar en curso.",detail:`Pedido #${pedido.id}`,confirmLabel:"Cancelar pedido",tone:"danger"});

      if (!confirmar) {
        return;
      }

      try {
        setError("");
        setCancelando(true);

        await cancelarPedido(
          pedido.id
        );

        await cargarPedido();

      } catch (err) {

        if (err instanceof Error) {
          setError(err.message);
        }

      } finally {
        setCancelando(false);
      }
    };

    // =========================
// OBTENER CÓDIGO FINAL
// =========================

const handleObtenerCodigoFinal = async () => {
  if (!pedido?.entrega_id) {
    setError("Este pedido no tiene una entrega asociada");
    return;
  }

  try {
    setError("");

    const data = await obtenerCodigoFinal(
      pedido.entrega_id
    );

    setCodigoFinal(data.codigo_final);

  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "No pudimos obtener el código final"
    );
  }
};


const handleCalificarRepartidor = async () => {
  if (!pedido?.entrega_id) {
    return;
  }

  try {
    setCalificando(true);
    setError("");

    await calificarRepartidor(
      pedido.entrega_id,
      {
        puntuacion,
        comentario:
          comentarioCalificacion.trim() || null,
      }
    );

    setCalificacionEnviada(true);
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "No pudimos registrar la calificación"
    );
  } finally {
    setCalificando(false);
  }
};

  // =========================
  // CARGANDO
  // =========================

  if (cargando) {
    return (
      <PageContainer>

        <LoadingState
          message="Cargando tu pedido..."
        />

      </PageContainer>
    );
  }


  // =========================
  // ERROR
  // =========================

  if (error && !pedido) {
    return (
      <PageContainer>

        <Link
          className="back-link"
          to="/mis-pedidos"
        >
          ← Volver a mis pedidos
        </Link>

        <EmptyState
          title="No pudimos abrir el pedido"
          description={error}
        />

      </PageContainer>
    );
  }


  // =========================
  // SIN PEDIDO
  // =========================

  if (!pedido) {
    return (
      <PageContainer>

        <EmptyState
          title="Pedido no encontrado"
          description="No encontramos el pedido que buscás."
        />

      </PageContainer>
    );
  }


  // =========================
  // PRESENTACIÓN
  // =========================

  const puedeCancelar = (pedido.estado === "PENDIENTE" || pedido.estado === "PREPARANDO")
    && (pedido.tipo_entrega !== "DELIVERY" || pedido.estado_entrega === "PENDIENTE");
  const etiquetasEntrega: Record<string,string> = {
    PENDIENTE: "Esperando asignación", ASIGNADA: "Repartidor asignado", EN_COMERCIO: "Repartidor en el comercio",
    LLEGADA_CONFIRMADA:"Preparando retiro", RETIRADO:"Pedido retirado", EN_CAMINO:"En camino",
    ESPERANDO_AL_CLIENTE:"El repartidor llegó", SIN_REPARTIDOR:"No se consiguió repartidor",
    ENTREGADO:"Entregado", CANCELADA:"Cancelada", EN_DEVOLUCION:"En devolución",
    CONVERTIDA_A_RETIRO:"Convertida a retiro", DEVOLUCION_EN_COMERCIO:"Devolución en el comercio",
    DEVOLUCION_CONFIRMADA:"Devolución confirmada", DEVUELTO:"Devuelto al comercio", DEVOLUCION_CON_PROBLEMA:"Incidencia en la devolución",
    BLOQUEADA_CODIGO_LLEGADA:"Incidencia de verificación de llegada", BLOQUEADA_CODIGO_RETIRO:"Incidencia de verificación de retiro",
    BLOQUEADA_CODIGO_FINAL:"Incidencia de verificación de entrega", BLOQUEADA_CODIGO_DEVOLUCION:"Incidencia de verificación de devolución",
  };
  async function refrescar() {
    if(actualizando||resolviendo)return;
    setActualizando(true);try{await cargarPedido()}finally{setActualizando(false)}
  }
  async function resolver(opcion:"RETIRO"|"CANCELAR") {
    if(!pedido?.entrega_id||resolviendo)return;
    if(!await confirmation.ask(opcion==="RETIRO"?{title:"Cambiar a retiro",message:"Retirá el pedido en el comercio. Se descontará el costo de envío.",detail:`Pedido #${pedido.id}`,confirmLabel:"Cambiar a retiro"}:{title:"Cancelar pedido",message:"El pedido sin repartidor dejará de estar en curso.",detail:`Pedido #${pedido.id}`,confirmLabel:"Cancelar pedido",tone:"danger"}))return;
    setResolviendo(true);setError("");
    try{await resolverSinRepartidor(pedido.entrega_id,opcion);await cargarPedido()}
    catch(e){setError(e instanceof Error?e.message:"No pudimos actualizar la entrega.")}
    finally{setResolviendo(false)}
  }


  const fecha =
    new Date(
      pedido.fecha_creacion
    ).toLocaleString(
      "es-AR",
      {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }
    );


  return (
    <PageContainer className="customer-order-workspace order-workspace">
      <ConfirmationDialog {...confirmation}/>
      <nav className="order-workspace-nav"><Link className="back-link" to="/mis-pedidos"><ArrowLeft size={18}/> Mis pedidos</Link><BrandMark className="auralovi-mark--nav" /><button className="order-secondary" disabled={actualizando||resolviendo||cancelando} onClick={()=>void refrescar()}><RefreshCw size={17}/> {actualizando?"Actualizando…":"Actualizar"}</button></nav>
      <header className="order-workspace-header">
        <div><h1>Pedido #{pedido.id}</h1><p><Clock size={15}/> {fecha}</p></div>
        <StatusBadge status={pedido.estado} label={pedido.tipo_entrega==="DELIVERY"&&pedido.estado==="LISTO"?"Listo para envío":undefined}/>
      </header>
      <section className="order-surface order-identity"><img src={auraloviOrderStore} alt="" className="order-identity-image"/><div><small>Comercio</small><h2>{pedido.comercio.nombre}</h2><p>{pedido.tipo_entrega==="DELIVERY"?<Truck size={16}/>:<Store size={16}/>} {pedido.tipo_entrega==="DELIVERY"?"Delivery":pedido.tipo_entrega==="RETIRO"?"Retiro en el local":"Tipo de entrega no identificado"}</p></div></section>
      <section className="order-surface order-tracking">
        <header className="order-section-heading"><span className="order-section-icon">{pedido.tipo_entrega==="DELIVERY"?<Truck size={23}/>:<Store size={23}/>}</span><div><h2>{pedido.tipo_entrega==="DELIVERY"?"Seguimiento del envío":"Seguimiento del pedido"}</h2><p role="status">{pedido.estado==="CANCELADO"?"Pedido cancelado":pedido.tipo_entrega==="DELIVERY"?etiquetasEntrega[pedido.estado_entrega??""]||"Estado del envío no disponible":pedido.estado==="ENTREGADO"?"Retiro completado":pedido.estado==="LISTO"?"Tu pedido está listo para retirar":pedido.estado==="PREPARANDO"?"El comercio está preparando tu pedido":"El comercio recibió tu pedido"}</p></div></header>
        <OrderProgress estado={pedido.estado} tipo={pedido.tipo_entrega} estadoEntrega={pedido.estado_entrega}/>
        {ultimaConsulta&&<OrderSyncStatus fecha={ultimaConsulta} activo={seguimientoActivo} interrumpido={seguimientoInterrumpido} actualizando={actualizando||resolviendo||cancelando}/>}
        {seguimientoInterrumpido&&<p role="status" className="order-warning">No pudimos actualizar. Mostramos el último estado conocido.</p>}
        {pedido.tipo_entrega==="DELIVERY"&&pedido.entrega_id&&<>
  {pedido.estado_entrega==="SIN_REPARTIDOR"&&pedido.estado!=="CANCELADO"&&<>
    <p>Podés retirar tu pedido en el comercio sin costo de envío o cancelarlo.</p>
    <Button disabled={resolviendo||actualizando||cancelando} onClick={()=>void resolver("RETIRO")}>Retirar en el local</Button>
    <Button variant="secondary" disabled={resolviendo||actualizando||cancelando} onClick={()=>void resolver("CANCELAR")}>Cancelar pedido</Button>
  </>}
  </>}
      </section>
      <OrderReceipt pedido={pedido} cliente/>
      {pedido.estado==="ENTREGADO"&&<ValorarCompra pedidoId={pedido.id}/>}
      {pedido.estado==="ENTREGADO"&&<section className="recompra-panel recompra-acceso"><div><h2>¿Querés volver a comprar?</h2><p>Revisá disponibilidad y precios actuales antes de confirmar.</p></div><Link className="recompra-link" to={`/comercios/${pedido.comercio_id}`} state={{repetirPedidoId:pedido.id}}><RotateCcw size={18}/> Repetir compra</Link></section>}
{pedido.tipo_entrega === "DELIVERY" &&
  pedido.entrega_id &&
  ["EN_CAMINO","ESPERANDO_AL_CLIENTE"].includes(pedido.estado_entrega??"") &&
  pedido.estado !== "ENTREGADO" &&
  pedido.estado !== "CANCELADO" && (

    <Card className="customer-order-delivery-code">

      <div>
        <span>
          Delivery
        </span>

        <h2><ShieldCheck size={22}/> Código de entrega</h2>

        {!codigoFinal ? (
          <Button
            onClick={handleObtenerCodigoFinal}
          >
            Mostrar código de entrega
          </Button>
       
     ) : (
  <div>
    <p>
      Tu código final es:
    </p>

    <strong>
      {codigoFinal}
    </strong>

  </div>
)}


      </div>

    </Card>
)}




{/* =====================
    CALIFICACIÓN DELIVERY
===================== */}

{pedido.tipo_entrega === "DELIVERY" &&
  pedido.estado === "ENTREGADO" &&
  pedido.entrega_id &&
  !calificacionEnviada && (
    <Card className="delivery-rating">
      <div className="delivery-rating__header">
        <span className="delivery-rating__eyebrow">
          TU EXPERIENCIA
        </span>

        <h2>¿Cómo fue tu entrega?</h2>

        <p>
          Calificá al repartidor y ayudanos a mejorar
          la experiencia de AURALOVI.
        </p>
      </div>

      <div className="delivery-rating__stars">
        {[1, 2, 3, 4, 5].map((estrella) => (
          <button
            key={estrella}
            type="button"
            className={`delivery-rating__star ${
              estrella <= puntuacion
                ? "delivery-rating__star--active"
                : ""
            }`}
            onClick={() => setPuntuacion(estrella)}
            aria-label={`Calificar con ${estrella} estrellas`}
            aria-pressed={puntuacion === estrella}
            disabled={calificando}
          >
            {estrella <= puntuacion ? "★" : "☆"}
          </button>
        ))}
      </div>

      <p className="delivery-rating__score">
        {puntuacion} de 5 estrellas
      </p>

      <div className="delivery-rating__field">
        <label htmlFor="comentario-delivery">
          Contanos tu experiencia
        </label>

        <textarea
          id="comentario-delivery"
          value={comentarioCalificacion}
          onChange={(e) =>
            setComentarioCalificacion(e.target.value)
          }
          placeholder="¿Cómo fue la atención del repartidor? (opcional)"
          rows={4}
          disabled={calificando}
        />
      </div>

      <Button
        onClick={handleCalificarRepartidor}
        disabled={calificando}
      >
        {calificando
          ? "Enviando..."
          : "Enviar calificación"}
      </Button>
    </Card>
  )}

{calificacionEnviada && (
  <Card className="delivery-rating delivery-rating--success">
    <div className="delivery-rating__success-icon">
      ✓
    </div>

    <h2>¡Gracias por calificar!</h2>

    <p>
      Tu opinión sobre la entrega fue registrada
      correctamente.
    </p>
  </Card>
)}


      {/* =====================
          CANCELAR
      ===================== */}

      {puedeCancelar && (

        <Card className="order-cancel-card">
          <div className="order-cancel-card__icon" aria-hidden="true"><AlertCircle size={23}/></div>
          <div className="order-cancel-card__content">
            <div>
              <h2>¿Necesitás cancelar?</h2>
              <p>Podés cancelar el pedido antes de que esté listo.</p>
            </div>
          </div>
          <Button variant="danger" disabled={cancelando||resolviendo||actualizando} onClick={handleCancelarPedido}>
            {cancelando ? "Cancelando…" : "Cancelar pedido"}
          </Button>
        </Card>

      )}


      {/* =====================
          ENTREGADO
      ===================== */}

      {pedido.estado === "ENTREGADO" && (

        <div className="customer-order-success">

          <div className="customer-order-success__icon">
            ✓
          </div>

          <div>
            <strong>
              Pedido completado
            </strong>

            <p>
              Tu pedido fue entregado correctamente.
            </p>
          </div>

        </div>

      )}


      {/* =====================
          CANCELADO
      ===================== */}

      {pedido.estado === "CANCELADO" && (

        <div className="customer-order-cancelled">

          <div className="customer-order-cancelled__icon">
            ×
          </div>

          <div>
            <strong>
              Pedido cancelado
            </strong>

            <p>
              Este pedido fue cancelado.
            </p>
          </div>

        </div>

      )}


      {error && (

        <div
          className="error-message"
          role="alert"
        >
          {error}
        </div>

      )}

      <ReclamosPedido key={pedido.id} pedidoId={pedido.id} rol="CLIENTE"/>
    </PageContainer>
  );
}


export default PedidoDetallePage;