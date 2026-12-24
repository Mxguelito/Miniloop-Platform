export const etapasDelivery = [
  {titulo:"Preparación y asignación",estados:["PENDIENTE"]},
  {titulo:"Retiro en el comercio",estados:["ASIGNADA","EN_COMERCIO","LLEGADA_CONFIRMADA"]},
  {titulo:"Envío en curso",estados:["RETIRADO","EN_CAMINO","ESPERANDO_AL_CLIENTE"]},
  {titulo:"Entregado",estados:["ENTREGADO"]},
];

// Los estados de cancelación, devolución, bloqueo o desconocidos no se interpretan como progreso normal.
export function etapaDelivery(estado?:string|null):number {
  return etapasDelivery.findIndex(e=>e.estados.includes(estado??""));
}
