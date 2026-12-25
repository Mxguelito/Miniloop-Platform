import { Package, ReceiptText } from "lucide-react";
import type { PedidoDetalle } from "../../services/api";
export const monedaPedido = (valor: number | string) => Number(valor).toLocaleString("es-AR", {style:"currency",currency:"ARS"});
export default function OrderReceipt({pedido,cliente=false}:{pedido:PedidoDetalle;cliente?:boolean}) {
  const unidades=pedido.items.reduce((n,i)=>n+i.cantidad,0);
  const subtotal=pedido.items.reduce((n,i)=>n+Math.round(Number(i.subtotal)*100),0)/100;
  return <section className="order-surface order-receipt">
    <header className="order-section-heading"><span className="order-section-icon"><ReceiptText size={22}/></span><div><h2>{cliente?"Tu compra":"Productos del pedido"}</h2><p>{unidades} {unidades===1?"unidad":"unidades"} · {pedido.items.length} {pedido.items.length===1?"producto":"productos"}</p></div></header>
    <ul className="order-receipt-items">{pedido.items.map(item=><li key={item.id}>
      <span className="order-item-icon"><Package size={21}/></span>
      <div className="order-item-name"><strong>{item.producto.nombre}</strong><small>{item.cantidad} × {monedaPedido(item.precio_unitario)}</small></div>
      <strong className="order-item-amount">{monedaPedido(item.subtotal)}</strong>
    </li>)}</ul>
    <div className="order-receipt-totals">
      {pedido.tipo_entrega==="DELIVERY"&&pedido.costo_envio!=null&&<><div><span>Productos</span><strong>{monedaPedido(subtotal)}</strong></div><div><span>Envío</span><strong>{monedaPedido(pedido.costo_envio)}</strong></div></>}
      <div className="order-receipt-total"><span>Total del pedido</span><strong>{monedaPedido(pedido.total)}</strong></div>
    </div>
  </section>;
}
