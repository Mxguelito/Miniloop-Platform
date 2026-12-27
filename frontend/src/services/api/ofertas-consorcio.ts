import { API_URL, obtenerMensajeError } from "./client";
export type EstadoOferta = "ENVIADA"|"ACEPTADA"|"RECHAZADA"|"RETIRADA";
export interface Oferta {
  id:number; referencia:string; consorcio_id:number; destinatario_id:number; emisor_id:number;
  monto_ars:number; texto:string; sha256:string; estado:EstadoOferta; creado_en:string; vence_en:string;
  resuelto_en:string|null; resuelto_por:number|null; simulacion:true; vencida:boolean;
}
export interface Destinatario {consorcio_id:number;consorcio:string;usuario_id:number;usuario:string}
export interface PaginaOfertas {items:Oferta[];siguiente:number|null}
export class OfertasNoDisponibles extends Error {}
async function solicitar<T>(ruta:string, signal:AbortSignal, body?:object):Promise<T>{
  const token=localStorage.getItem("access_token");
  if(!token)throw new Error("Iniciá sesión nuevamente.");
  const r=await fetch(API_URL+ruta,{signal,cache:"no-store",method:body?"POST":"GET",
    headers:{Authorization:`Bearer ${token}`,...(body?{"Content-Type":"application/json"}:{})},body:body?JSON.stringify(body):undefined});
  if(r.status===404 && !body)throw new OfertasNoDisponibles("Contratación comercial aún no habilitada.");
  if(!r.ok)throw new Error(obtenerMensajeError(await r.json().catch(()=>null),"No pudimos completar la operación."));
  return r.json();
}
export function listarOfertas(consorcioId:number|null,antes:number|null,signal:AbortSignal){
  const base=consorcioId===null?"/admin/contratos":`/consorcios/${consorcioId}/contratos`;
  return solicitar<PaginaOfertas>(base+(antes===null?"":`?antes=${antes}`),signal);
}
export function listarDestinatarios(signal:AbortSignal,id?:number){
  return solicitar<{items:Destinatario[];limitado:boolean}>("/admin/contratos/destinatarios"+(id?`?consorcio_id=${id}`:""),signal);
}
export function enviarOferta(d:Destinatario,monto:number,signal:AbortSignal){
  return solicitar<Oferta>("/admin/contratos",signal,{consorcio_id:d.consorcio_id,destinatario_id:d.usuario_id,monto_ars:monto,simulacion:true});
}
export function retirarOferta(id:number,signal:AbortSignal){
  return solicitar<Oferta>(`/admin/contratos/${id}/retirar`,signal,{});
}
export function responderOferta(o:Oferta,accion:"ACEPTADA"|"RECHAZADA",signal:AbortSignal){
  return solicitar<Oferta>(`/consorcios/${o.consorcio_id}/contratos/${o.id}/resolver`,signal,{accion,sha256:o.sha256,simulacion:true});
}
