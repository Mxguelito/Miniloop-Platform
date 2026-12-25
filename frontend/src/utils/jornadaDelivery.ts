const fases = [
  {titulo:"Llegar al comercio",estados:["ASIGNADA","EN_COMERCIO"]},
  {titulo:"Retirar pedido",estados:["LLEGADA_CONFIRMADA"]},
  {titulo:"Ir al destino",estados:["RETIRADO","EN_CAMINO"]},
  {titulo:"Entregar",estados:["ESPERANDO_AL_CLIENTE","ENTREGADO"]},
];
export const pasosRepartidor=fases.map(f=>f.titulo);
export function etapaRepartidor(estado:string){return fases.findIndex(f=>f.estados.includes(estado));}
const etiquetas:Record<string,string>={
  ASIGNADA:"Entrega asignada",EN_COMERCIO:"Llegada pendiente de validar",LLEGADA_CONFIRMADA:"Llegada verificada",
  RETIRADO:"Pedido retirado",EN_CAMINO:"En camino",ESPERANDO_AL_CLIENTE:"En destino",ENTREGADO:"Entregado",
  EN_DEVOLUCION:"De regreso al comercio",DEVOLUCION_EN_COMERCIO:"Devolución en el comercio",
  DEVOLUCION_CONFIRMADA:"Pendiente de inspección",DEVOLUCION_CON_PROBLEMA:"Incidencia en devolución",
  DEVUELTO:"Devuelto",CANCELADA:"Cancelada",CONVERTIDA_A_RETIRO:"Convertida a retiro",
  BLOQUEADA_CODIGO_LLEGADA:"Verificación de llegada bloqueada",BLOQUEADA_CODIGO_RETIRO:"Verificación de retiro bloqueada",
  BLOQUEADA_CODIGO_FINAL:"Verificación final bloqueada",BLOQUEADA_CODIGO_DEVOLUCION:"Verificación de devolución bloqueada",
};
export function estadoRepartidor(estado:string){return etiquetas[estado]??"Estado por consultar";}
export function esDevolucionEnCamino(estado:string){return estado==="EN_DEVOLUCION";}
export function puedeMostrarRetiro(estado:string,pedidoEstado?:string|null){return estado==="LLEGADA_CONFIRMADA"&&pedidoEstado==="LISTO";}
export function identidadEntrega(e:{id:number;estado:string;cantidad_liberaciones:number}|null){return e?`${e.id}:${e.estado}:${e.cantidad_liberaciones}`:"";}
