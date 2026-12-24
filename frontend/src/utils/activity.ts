export type ActivityArea = "comercio" | "pedidos" | "consorcio" | "delivery";
export type ActivityItem = {
  area: ActivityArea; clave: string; version: string; titulo: string; detalle: string;
  ruta: string; accion: boolean; seguimiento?: boolean; contexto: number | null;
};
export type ActivitySnapshot = {usuario_id: number; items: ActivityItem[]; limitados: ActivityArea[]; vistos: string[]};
export type NotificationItem = {id:number; area:ActivityArea; titulo:string; detalle:string; ruta:string; creada_en:string; leida:boolean};
export type NotificationHistory = {items:NotificationItem[]; siguiente:number|null; sin_leer:number};
export const activityKey = (item: ActivityItem) => JSON.stringify([item.clave,item.version]);
export const unseen = (items: ActivityItem[], seen: Set<string>) => items.filter(i=>!seen.has(activityKey(i)));
export const changed = (items: ActivityItem[], previous: Set<string>) => items.filter(i=>!previous.has(activityKey(i)));
export function countArea(items: ActivityItem[], seen: Set<string>, area: ActivityArea, context?:number) {
  return items.filter(i=>i.area===area&&(context===undefined||i.contexto===context)&&(i.accion||i.seguimiento||!seen.has(activityKey(i)))).length;
}
export function worldForPath(path: string) {
  if(/^\/consorcios(?:\/|$)/.test(path))return "consorcio";
  if(/^\/mis-pedidos(?:\/|$)/.test(path))return "pedidos";
  if(/^\/(?:comercios|mis-comercios)(?:\/|$)/.test(path))return "comercio";
  if(/^\/delivery(?:\/|$)/.test(path))return "delivery";
  if(/^\/admin(?:\/|$)/.test(path))return "admin";
  return "inicio";
}

// Distinguish a newly received sale from an order status or a delivery update.
export function isIncomingSale(item: NotificationItem) {
  return item.area==="comercio" && /^Pedido #\d+$/.test(item.titulo) && item.detalle==="Estado: PENDIENTE";
}
