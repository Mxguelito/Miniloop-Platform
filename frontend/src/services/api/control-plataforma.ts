import { API_URL, obtenerMensajeError } from "./client";

export interface ControlPlataforma {
  actualizado_en:string; periodo:string;
  usuarios_activos:number; consorcios_activos:number; comercios_activos:number; zonas_activas:number;
  suscripciones_vigentes:number; suscripciones_vencen_7_dias:number;
  pedidos_hoy:number; pedidos_mes:number; pedidos_mes_entregados:number; pedidos_mes_cancelados:number;
  pedidos_abiertos:number; entregas_sin_repartidor:number; incidencias_abiertas:number; reclamos_pendientes:number; comercios_sin_zona_activa:number;
  cobros_suscripcion_mes:{moneda:string;cantidad:number;importe:string}[];
  cobertura:{zona_id:number;nombre:string;comercios:number;consorcios:number;repartidores:number}[];
}
export async function obtenerControlPlataforma(signal?:AbortSignal):Promise<ControlPlataforma> {
  const token=localStorage.getItem("access_token");
  if(!token)throw new Error("Iniciá sesión nuevamente.");
  const r=await fetch(`${API_URL}/admin/plataforma/resumen`,{signal,cache:"no-store",headers:{Authorization:`Bearer ${token}`}});
  if(!r.ok)throw new Error(obtenerMensajeError(await r.json().catch(()=>null),"No pudimos cargar el centro de control."));
  return r.json();
}

export type Area = "usuarios"|"consorcios"|"comercios"|"repartidores"|"pedidos"|"entregas"|"suscripciones"|"cobros";
export type Registro = Record<string, string | number | boolean | null>;
export interface Directorio {
  total:number; pagina:number; limite:number; estados:{estado:string;cantidad:number}[]; registros:Registro[];
}
export interface ResumenPeriodo {
  mes:string; pedidos:number; entregados:number; cancelados:number;
  importe_pedidos_entregados:string; ticket_entregado:string|null;
  estados_pedidos:Record<string,number>; estados_entregas:Record<string,number>;
  incidencias_creadas:number; cobros:{moneda:string;cantidad:number;importe:string}[];
}
async function consultar<T>(ruta:string, signal?:AbortSignal):Promise<T>{
  const token=localStorage.getItem("access_token");
  if(!token)throw new Error("Iniciá sesión nuevamente.");
  const r=await fetch(`${API_URL}/admin/plataforma/${ruta}`,{signal,cache:"no-store",headers:{Authorization:`Bearer ${token}`}});
  if(!r.ok)throw new Error(obtenerMensajeError(await r.json().catch(()=>null),"No pudimos consultar los registros."));
  return r.json();
}
export function obtenerDirectorio(area:Area, filtro:{mes?:string;estado:string;q:string;pagina:number},signal?:AbortSignal){
  const p=new URLSearchParams({q:filtro.q,pagina:String(filtro.pagina),limite:"25"});
  if(filtro.mes)p.set("mes",filtro.mes);
  if(filtro.estado)p.set("estado",filtro.estado);
  return consultar<Directorio>(`registros/${area}?${p}`,signal);
}
export function obtenerResumenPeriodo(mes:string,signal?:AbortSignal){
  return consultar<ResumenPeriodo>(`periodo?mes=${encodeURIComponent(mes)}`,signal);
}
