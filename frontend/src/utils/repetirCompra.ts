import type { PedidoDetalle } from "../services/api/orders";
import type { Producto } from "../services/api/commerce";

export interface LineaRecompra {
  id:number;
  nombre:string;
  solicitada:number;
  cantidad:number;
  producto:Producto|null;
  precioAnterior:number;
  cambioPrecio:boolean;
}

// Es solo una propuesta de carrito: la API de creación vuelve a validar precio y stock.
export function prepararRecompra(pedido:PedidoDetalle, comercioId:number, productos:Producto[]):LineaRecompra[] {
  if(pedido.comercio_id!==comercioId||pedido.estado!=="ENTREGADO")return [];
  const disponibles=new Map(productos.filter(p=>p.comercio_id===comercioId&&p.estado==="ACTIVO").map(p=>[p.id,p]));
  const lineas=new Map<number,LineaRecompra>();
  for(const item of pedido.items){
    const previo=lineas.get(item.producto_id);
    const producto=disponibles.get(item.producto_id)??null;
    const solicitada=(previo?.solicitada??0)+item.cantidad;
    const precioAnterior=Number(item.precio_unitario);
    lineas.set(item.producto_id,{id:item.producto_id,nombre:producto?.nombre??item.producto.nombre,producto,
      solicitada,cantidad:producto?Math.min(solicitada,Math.max(0,producto.stock),100000):0,precioAnterior,
      cambioPrecio:Boolean(producto&&(previo?.cambioPrecio||Number(producto.precio)!==precioAnterior))});
  }
  return [...lineas.values()];
}
