/** The merchant list cannot bypass the Delivery handoff verification. */
export const ESTADOS_ABIERTOS = ["PENDIENTE", "PREPARANDO", "LISTO"] as const;
export const UMBRAL_STOCK_BAJO = 5; // Default used by resumen_comercial backend.
export type PedidoOperativo = {id:number;estado:string;tipo_entrega:string;fecha_creacion:string;usuario:{nombre:string}};
export type FiltroPedido = "ABIERTOS"|"PENDIENTE"|"PREPARANDO"|"LISTO"|"HISTORIAL"|"TODOS";
export function esPedidoAbierto(estado:string) { return ESTADOS_ABIERTOS.some(e=>e===estado); }
export function siguienteAccionPedido(p:{estado:string;tipo_entrega:string}, estadoEntrega?:string|null) {
  if(p.estado==="PENDIENTE")return {estado:"PREPARANDO",texto:"Empezar a preparar"};
  if(p.estado==="PREPARANDO"&&(p.tipo_entrega==="RETIRO"||(p.tipo_entrega==="DELIVERY"&&estadoEntrega==="LLEGADA_CONFIRMADA")))return {estado:"LISTO",texto:"Marcar como listo"};
  if(p.estado==="LISTO"&&p.tipo_entrega==="RETIRO")return {estado:"ENTREGADO",texto:"Confirmar entrega"};
  return null;
}
export function filtrarPedidos<T extends PedidoOperativo>(pedidos:T[], filtro:FiltroPedido, busqueda:string):T[]{
  const q=busqueda.trim().toLocaleLowerCase("es-AR").replace(/^#/,"");
  const fecha=(p:T)=>Date.parse(p.fecha_creacion)||0;
  return pedidos.filter(p=>(filtro==="TODOS"||(filtro==="ABIERTOS"&&esPedidoAbierto(p.estado))||(filtro==="HISTORIAL"&&["ENTREGADO","CANCELADO"].includes(p.estado))||p.estado===filtro)&&(!q||String(p.id)===q||p.usuario.nombre.toLocaleLowerCase("es-AR").includes(q)))
    .sort((a,b)=>Number(esPedidoAbierto(b.estado))-Number(esPedidoAbierto(a.estado))||(esPedidoAbierto(a.estado)?fecha(a)-fecha(b):fecha(b)-fecha(a))||a.id-b.id);
}
export type FiltroStock="TODOS"|"ALERTAS"|"AGOTADO"|"BAJO";
export function estadoStock(p:{estado:string;stock:number}) {
  if(p.estado!=="ACTIVO")return "INACTIVO";
  return p.stock<=0?"AGOTADO":p.stock<=UMBRAL_STOCK_BAJO?"BAJO":"DISPONIBLE";
}
export function coincideStock(p:{estado:string;stock:number},filtro:FiltroStock){
  const e=estadoStock(p);
  return filtro==="TODOS"||filtro===e||(filtro==="ALERTAS"&&(e==="AGOTADO"||e==="BAJO"));
}
