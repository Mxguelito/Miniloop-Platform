import { Link } from "react-router-dom";
import { ArrowRight, RotateCcw, Store, Truck } from "lucide-react";
import type { Pedido } from "../../services/api";
import "../../styles/components/recompra.css";
import Card from "../ui/Card";
import StatusBadge from "../ui/StatusBadge";

export default function OrderCard({ pedido }: { pedido: Pedido }) {
  const fecha = new Date(pedido.fecha_creacion).toLocaleDateString("es-AR", {
    day: "2-digit", month: "2-digit", year: "numeric",
  });
  const delivery = pedido.tipo_entrega === "DELIVERY";

  return (
    <Card className="order-card">
      <div className="order-card__header">
        <span className="order-card__number">Pedido #{pedido.id}</span>
        <StatusBadge
          status={pedido.estado}
          label={delivery && pedido.estado === "LISTO" ? "Listo para envío" : undefined}
        />
      </div>
      <div className="order-card__identity">
        <h2 className="order-card__business">{pedido.comercio.nombre}</h2>
        {["RETIRO", "DELIVERY"].includes(pedido.tipo_entrega) && (
          <p className="order-card__method">
            {delivery ? <Truck size={16} aria-hidden="true"/> : <Store size={16} aria-hidden="true"/>}
            {delivery ? "Delivery" : "Retiro en el local"}
          </p>
        )}
      </div>
      <div className="order-card__info">
        <div className="order-card__info-item">
          <span>Total</span>
          <strong>{Number(pedido.total).toLocaleString("es-AR", {style:"currency", currency:"ARS"})}</strong>
        </div>
        <div className="order-card__info-item">
          <span>Fecha</span>
          <strong>{fecha}</strong>
        </div>
      </div>
      <Link className="order-card__link" to={`/mis-pedidos/${pedido.id}`}>
        Ver mi pedido <ArrowRight size={17} aria-hidden="true"/>
      </Link>
      {pedido.estado === "ENTREGADO" && (
        <Link className="recompra-link" to={`/comercios/${pedido.comercio_id}`} state={{repetirPedidoId:pedido.id}}>
          <RotateCcw size={17} aria-hidden="true"/> Repetir compra
        </Link>
      )}
    </Card>
  );
}
