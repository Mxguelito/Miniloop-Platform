/** Store availability is independent from catalog stock and the number of open orders. */
export function estadoComercio(c:{estado:string;disponibilidad_pedidos:string}){
  const activo=c.estado==="ACTIVO";
  const recibe=activo&&c.disponibilidad_pedidos==="RECIBIENDO_PEDIDOS";
  return {activo,recibe,etiqueta:!activo?"Comercio no activo":recibe?"Recibe pedidos":"Pedidos pausados"};
}
