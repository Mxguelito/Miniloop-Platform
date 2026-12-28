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
export function activityInMerchantHeader(path:string) {
  return /^\/comercios(?:\/\d+)?\/?$/.test(path) || /^\/mis-pedidos(?:\/\d+)?\/?$/.test(path) || /^\/mis-comercios\/\d+(?:\/(ventas|promocion|resumen|productos|pedidos(?:\/\d+)?))?\/?$/.test(path);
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

export type ActivityFilter = ActivityArea | "todo";
export function filterActivity<T extends {area: ActivityArea}>(items: T[], filter: ActivityFilter): T[] {
  return items.filter(item => filter === "todo" || item.area === filter);
}

// Keep operational tasks distinct from read receipts; neither replaces the other.
export function initialActivityView(actions: number, unread: number) {
  return actions === 0 && unread > 0 ? "history" : "current";
}
export function operationalActivity(items: ActivityItem[], seen: Set<string>, filter: ActivityFilter) {
  return filterActivity(items, filter).sort((a,b) =>
    Number(b.accion)-Number(a.accion) ||
    Number(!seen.has(activityKey(b)))-Number(!seen.has(activityKey(a))));
}

// Presentation only: operational flags continue to come from authorized API data.
export type InboxView = "actions" | "current" | "history";
export function initialInboxView(actions: number, unread: number): InboxView {
  return actions > 0 ? "actions" : unread > 0 ? "history" : "current";
}
export function inboxItems(items: ActivityItem[], seen: Set<string>, filter: ActivityFilter, view: Exclude<InboxView,"history">) {
  return operationalActivity(items,seen,filter).filter(i=>view==="actions"?i.accion:!i.accion);
}
export function historyItems(items: NotificationItem[],filter: ActivityFilter,unreadOnly: boolean){
  return filterActivity(items,filter).filter(i=>!unreadOnly||!i.leida);
}
type NoticeTone="success"|"warning"|"danger"|"info"|"neutral";
const statuses:Record<string,{text:string;tone:NoticeTone}>={
  PENDIENTE:{text:"Pendiente",tone:"warning"},
  PREPARANDO:{text:"En preparación",tone:"info"},
  LISTO:{text:"Listo para entregar",tone:"info"},
  ENTREGADO:{text:"Entregado",tone:"success"},
  CANCELADO:{text:"Cancelado",tone:"neutral"},
  CANCELADA:{text:"Cancelada",tone:"neutral"},
  ASIGNADA:{text:"Entrega asignada",tone:"info"},
  EN_COMERCIO:{text:"En el comercio",tone:"info"},
  LLEGADA_CONFIRMADA:{text:"Llegada confirmada",tone:"info"},
  RETIRADO:{text:"Pedido retirado",tone:"info"},
  EN_CAMINO:{text:"En camino",tone:"info"},
  ESPERANDO_AL_CLIENTE:{text:"Esperando al cliente",tone:"warning"},
  EN_DEVOLUCION:{text:"En devolución",tone:"warning"},
  DEVOLUCION_EN_COMERCIO:{text:"Devolución en el comercio",tone:"warning"},
  DEVOLUCION_CONFIRMADA:{text:"Devolución confirmada",tone:"info"},
  DEVOLUCION_CON_PROBLEMA:{text:"Incidencia en devolución",tone:"danger"},
  DEVUELTO:{text:"Devuelto",tone:"neutral"},
  CONVERTIDA_A_RETIRO:{text:"Convertida a retiro",tone:"info"},
  BLOQUEADA_CODIGO_LLEGADA:{text:"Verificación de llegada bloqueada",tone:"danger"},
  BLOQUEADA_CODIGO_RETIRO:{text:"Verificación de retiro bloqueada",tone:"danger"},
  BLOQUEADA_CODIGO_FINAL:{text:"Verificación final bloqueada",tone:"danger"},
  BLOQUEADA_CODIGO_DEVOLUCION:{text:"Verificación de devolución bloqueada",tone:"danger"},
  PAGADA:{text:"Pagada",tone:"success"},
  VENCIDA:{text:"Vencida",tone:"warning"},
  RESUELTA:{text:"Resuelta",tone:"success"},
  EN_REVISION:{text:"En revisión",tone:"info"},
  REGISTRADA:{text:"Registrada",tone:"success"},
  ANULADA:{text:"Anulada",tone:"neutral"},
};
const normalise=(s:string)=>s.trim().normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase().replace(/\s+/g,"_");
export function activityPresentation(item: Pick<ActivityItem,"titulo"|"detalle"|"area"|"ruta">){
  const raw=item.detalle.trim();
  const prefix=raw.match(/^Estado(?: de entrega)?:\s*(.+)$/i);
  const state=normalise(prefix?.[1]??raw);
  // Unknown values are preserved verbatim rather than guessed.
  let status=statuses[state];
  if(state==="PENDIENTE" && prefix && item.area==="comercio" && /^Pedido #\d+$/.test(item.titulo)){
    status={text:"Pendiente de confirmación",tone:"warning"};
  }
  let title=item.titulo;
  if(item.area==="delivery"&&item.titulo==="Tu entrega"&&status){
    title=state==="ENTREGADO"?"Entrega completada":state==="ESPERANDO_AL_CLIENTE"?"Esperando al cliente":state==="EN_CAMINO"?"Entrega en camino":status.text;
  }else if(item.area==="comercio"&&/^Pedido #\d+$/.test(item.titulo)){
    title=item.titulo.replace("Pedido ","Pedido recibido ");
  }
  const route=item.ruta.split("?")[0];
  const action=route.startsWith("/admin/")?"Revisar caso":route==="/delivery"?"Ir a Delivery":route.includes("/comunicados")?"Ver comunicados":route.includes("/solicitudes")?"Ver solicitudes":route.includes("/mis-expensas")?"Ver mis expensas":route.includes("/cuentas-corrientes")?"Ver cuentas":route.includes("/ventas")?"Ver ventas":route.includes("/pedidos")||route.includes("/mis-pedidos")?"Ver pedido":"Ver detalle";
  return {title,detail:status?"":raw,status,action};
}
const dayFormatter=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Argentina/Buenos_Aires",year:"numeric",month:"2-digit",day:"2-digit"});
const dateFormatter=new Intl.DateTimeFormat("es-AR",{timeZone:"America/Argentina/Buenos_Aires",day:"numeric",month:"long",year:"numeric"});
const timeFormatter=new Intl.DateTimeFormat("es-AR",{timeZone:"America/Argentina/Buenos_Aires",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
export function activityDate(value:string,now=new Date()){
  const date=new Date(value);
  if(!Number.isFinite(date.getTime()))return {key:"unknown",label:"Fecha no disponible",time:""};
  const key=dayFormatter.format(date);
  const today=dayFormatter.format(now);
  const yesterday=dayFormatter.format(new Date(now.getTime()-86400000));
  return {key,label:key===today?"Hoy":key===yesterday?"Ayer":dateFormatter.format(date),time:timeFormatter.format(date)};
}
