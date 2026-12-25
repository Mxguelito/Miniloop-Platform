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
import { RotateCcw } from "lucide-react";
import { etapasDelivery, etapaDelivery } from "../../utils/seguimientoDelivery";
import "../../styles/components/recompra.css";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import LoadingState from "../../components/ui/LoadingState";
import PageContainer from "../../components/ui/PageContainer";
import StatusBadge from "../../components/ui/StatusBadge";

import "../../styles/components/catalogo-cliente.css";
import miniloopOrderStore from "../../assets/orders/miniloop-order-store.webp";


function PedidoDetallePage() {

  const { id } = useParams();
  return <DetallePedido key={id} id={Number(id)}/>;
}
function DetallePedido({id}:{id:number}) {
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

  const seguimientoActivo=pedido?.tipo_entrega==="DELIVERY"&&Boolean(pedido.entrega_id)&&!["ENTREGADO","CANCELADO"].includes(pedido.estado);
  useEffect(()=>{
    if(!seguimientoActivo||actualizando||resolviendo||cancelando)return;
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
  },[id,seguimientoActivo,actualizando,resolviendo,cancelando]);


  // =========================
  // CANCELAR
  // =========================

  const handleCancelarPedido =
    async () => {

      if (!pedido) {
        return;
      }

      const confirmar =
        window.confirm(
          "¿Querés cancelar este pedido?"
        );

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
  const etapaActual=etapaDelivery(pedido.estado_entrega);
  const monto=(v:number|string)=>Number(v).toLocaleString("es-AR",{style:"currency",currency:"ARS"});
  async function refrescar() {
    if(actualizando||resolviendo)return;
    setActualizando(true);try{await cargarPedido()}finally{setActualizando(false)}
  }
  async function resolver(opcion:"RETIRO"|"CANCELAR") {
    if(!pedido?.entrega_id||resolviendo)return;
    if(!window.confirm(opcion==="RETIRO"?"¿Cambiar el pedido a retiro en el local? Se descontará el costo de envío.":"¿Cancelar este pedido sin repartidor?"))return;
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
    <PageContainer>

      <Link
        className="back-link"
        to="/mis-pedidos"
      >
        ← Volver a mis pedidos
      </Link>


      {/* =====================
          HEADER
      ===================== */}

      <section className="customer-order-header">

        <div>

          <span className="customer-order-header__eyebrow">
            Detalle de compra
          </span>

          <h1>
            Pedido #{pedido.id}
          </h1>

          <p>
            {fecha}
          </p>

        </div>


        <StatusBadge
          status={pedido.estado}
        />

      </section>


      {pedido.estado==="ENTREGADO"&&<ValorarCompra pedidoId={pedido.id}/>}
      {pedido.estado==="ENTREGADO"&&<section className="recompra-panel recompra-acceso"><div><h2>¿Querés volver a comprar?</h2><p>Revisá disponibilidad y precios actuales antes de confirmar.</p></div><Link className="recompra-link" to={`/comercios/${pedido.comercio_id}`} state={{repetirPedidoId:pedido.id}}><RotateCcw size={18}/> Repetir compra</Link></section>}
      {/* =====================
          COMERCIO
      ===================== */}

      <Card className="customer-order-store">

      <div className="customer-order-store__icon">
  <img
    src={miniloopOrderStore}
    alt=""
    className="customer-order-store__image"
    aria-hidden="true"
  />
</div>
        <div>

          <span>
            Comercio
          </span>

          <h2>
            {pedido.comercio.nombre}
          </h2>

          <p>
            Tu pedido fue realizado correctamente.
          </p>

        </div>

      </Card>


      {/* =====================
          PRODUCTOS
      ===================== */}

      <Card className="order-detail-card">

        <div className="order-detail-card__header">

          <div>

            <span className="order-detail-card__eyebrow">
              Detalle
            </span>

            <h2>
              Tu compra
            </h2>

          </div>


          <span className="order-detail-card__count">

            {pedido.items.length}{" "}

            {pedido.items.length === 1
              ? "producto"
              : "productos"}

          </span>

        </div>


        <div className="order-detail__items">

          {pedido.items.map((item) => (

            <div
              className="order-detail__item"
              key={item.id}
            >

              <div className="order-detail__product">

                <div className="order-detail__product-icon">
                  📦
                </div>


                <div className="order-detail__item-info">

                  <strong>
                    {item.producto.nombre}
                  </strong>

                  <span>
                    {item.cantidad}
                    {" × $"}

                    {Number(
                      item.precio_unitario
                    ).toLocaleString(
                      "es-AR",
                      {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      }
                    )}
                  </span>

                </div>

              </div>


              <strong className="order-detail__subtotal">

                $

                {Number(
                  item.subtotal
                ).toLocaleString(
                  "es-AR",
                  {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  }
                )}

              </strong>

            </div>

          ))}

        </div>


        {pedido.tipo_entrega==="DELIVERY"&&pedido.costo_envio!=null&&<div className="catalogo-cotizacion">
          <div><span>Productos</span><strong>{monto(pedido.items.reduce((n,i)=>n+Math.round(Number(i.subtotal)*100),0)/100)}</strong></div>
          <div><span>Costo de envío registrado</span><strong>{monto(pedido.costo_envio)}</strong></div>
        </div>}
        <div className="order-detail__total">

          <div>

            <strong>
              Total del pedido
            </strong>

            <span>
              Importe total de la compra
            </span>

          </div>


          <strong className="order-detail__total-price">

            $

            {Number(
              pedido.total
            ).toLocaleString(
              "es-AR",
              {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              }
            )}

          </strong>

        </div>

      </Card>

      {/* =====================
    CÓDIGO FINAL DELIVERY
===================== */}

{pedido.tipo_entrega==="DELIVERY"&&pedido.entrega_id&&<Card className="customer-order-delivery-code">
  <h2>Seguimiento del envío</h2>
  <p className="seguimiento-estado" role="status">{etiquetasEntrega[pedido.estado_entrega??""] || (pedido.estado_entrega ? pedido.estado_entrega.replaceAll("_"," ").toLowerCase() : "Estado no disponible")}</p>
  {etapaActual>=0&&<ol className="seguimiento-etapas" aria-label="Etapas de envío">{etapasDelivery.map((e,i)=><li className={i<etapaActual?"seguimiento-hecho":i===etapaActual?"seguimiento-actual":""} key={e.titulo} aria-current={i===etapaActual?"step":undefined}><span aria-hidden="true">{i<etapaActual?"✓":i+1}</span>{e.titulo}</li>)}</ol>}
  {ultimaConsulta&&<small className="seguimiento-consulta">Última consulta: {ultimaConsulta.toLocaleTimeString("es-AR",{hour:"2-digit",minute:"2-digit",second:"2-digit"})}{seguimientoActivo?" · actualización automática cada 15 s con la pantalla visible":""}.</small>}
  {seguimientoInterrumpido&&<p role="status" className="recompra-alerta">No pudimos actualizar el envío. Mostramos el último estado conocido; reintentaremos cuando haya conexión.</p>}
  {pedido.estado_entrega==="SIN_REPARTIDOR"&&pedido.estado!=="CANCELADO"&&<>
    <p>Podés retirar tu pedido en el comercio sin costo de envío o cancelarlo.</p>
    <Button disabled={resolviendo||actualizando||cancelando} onClick={()=>void resolver("RETIRO")}>Retirar en el local</Button>
    <Button variant="secondary" disabled={resolviendo||actualizando||cancelando} onClick={()=>void resolver("CANCELAR")}>Cancelar pedido</Button>
  </>}
  <Button variant="secondary" disabled={actualizando||resolviendo||cancelando} onClick={()=>void refrescar()}>{actualizando?"Actualizando...":"Actualizar estado"}</Button>
</Card>}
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

        <h2>
          Código final
        </h2>

        {!codigoFinal ? (
          <Button
            onClick={handleObtenerCodigoFinal}
          >
            MOSTRAR CÓDIGO FINAL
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
          la experiencia de MiniLoop.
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

          <div className="order-cancel-card__icon">
            !
          </div>


          <div className="order-cancel-card__content">

            <div>

              <span className="order-cancel-card__eyebrow">
                Gestión del pedido
              </span>

              <h2>
                ¿Necesitás cancelar?
              </h2>

              <p>
                Podés cancelar el pedido mientras
                todavía se encuentra en preparación.
              </p>

            </div>


            <Button
              variant="danger"
              disabled={cancelando||resolviendo||actualizando}
              onClick={
                handleCancelarPedido
              }
            >

              {cancelando
                ? "Cancelando..."
                : "Cancelar pedido"}

            </Button>

          </div>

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