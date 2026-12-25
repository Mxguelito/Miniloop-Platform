import { API_URL, obtenerMensajeError } from "./client";
export type RolReclamo="CLIENTE"|"COMERCIO";
export type EstadoReclamo="ABIERTA"|"EN_REVISION"|"RESUELTA";
export interface Reclamo {
  id:number;pedido_id:number;rol_reportante:RolReclamo;motivo:string;descripcion:string;
  estado:EstadoReclamo;creado_en:string;revisado_en:string|null;resuelto_en:string|null;respuesta:string|null;
}
export interface ReclamoAdmin extends Reclamo {
  reportante_id:number;revisado_por_id:number|null;resuelto_por_id:number|null;estado_pedido:string;comercio:string;
}
export const motivos:Record<RolReclamo,Record<string,string>>={
  CLIENTE:{PEDIDO_INCORRECTO:"Pedido incorrecto",PEDIDO_INCOMPLETO:"Faltan productos",PRODUCTO_DANADO:"Producto dañado",PEDIDO_NO_RECIBIDO:"No recibí mi pedido",PROBLEMA_CON_PAGO:"Problema con el pago",OTRO:"Otro problema"},
  COMERCIO:{PROBLEMA_CON_PEDIDO:"Problema con el pedido",PROBLEMA_CON_CLIENTE:"Problema con el cliente",PROBLEMA_CON_DELIVERY:"Problema con la entrega",PROBLEMA_CON_PAGO:"Problema con el pago",OTRO:"Otro problema"}
};
export const estados:Record<EstadoReclamo,string>={ABIERTA:"Recibido",EN_REVISION:"En revisión",RESUELTA:"Resuelto"};
export const fechaReclamo=(v:string)=>new Date(v).toLocaleString("es-AR",{dateStyle:"short",timeStyle:"short",timeZone:"America/Argentina/Buenos_Aires"});
async function api<T>(ruta:string,method="GET",data?:unknown,signal?:AbortSignal):Promise<T>{
 const token=localStorage.getItem("access_token");
 if(!token)throw new Error("Iniciá sesión nuevamente.");
 const r=await fetch(API_URL+ruta,{method,cache:"no-store",signal,headers:{Authorization:`Bearer ${token}`, "Content-Type":"application/json"},body:data===undefined?undefined:JSON.stringify(data)});
 if(!r.ok)throw new Error(obtenerMensajeError(await r.json().catch(()=>null),"No pudimos completar la consulta."));
 return r.json();
}
export const misReclamos=(id:number,rol:RolReclamo,pagina:number,signal?:AbortSignal)=>api<{items:Reclamo[];total:number;activo:boolean}>(`/pedidos/${id}/reclamos?rol=${rol}&pagina=${pagina}`,"GET",undefined,signal);
export const crearReclamo=(id:number,rol:RolReclamo,motivo:string,descripcion:string)=>api<Reclamo>(`/pedidos/${id}/reclamos`,"POST",{rol,motivo,descripcion});
export const reclamosAdmin=(estado:string,pagina:number,pedido:number|undefined,signal?:AbortSignal)=>api<{items:ReclamoAdmin[];total:number;conteos:Partial<Record<EstadoReclamo,number>>}>(`/admin/soporte?estado=${estado}&pagina=${pagina}${pedido?"&pedido_id="+pedido:""}`,"GET",undefined,signal);
export const actualizarReclamo=(id:number,accion:"REVISAR"|"RESOLVER",respuesta?:string)=>api<Reclamo>(`/admin/soporte/${id}`,"PATCH",{accion,respuesta});
