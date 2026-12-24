import { API_URL, obtenerMensajeError } from "./client";

export interface ControlPlataforma {
  actualizado_en:string; periodo:string;
  usuarios_activos:number; consorcios_activos:number; comercios_activos:number; zonas_activas:number;
  suscripciones_vigentes:number; suscripciones_vencen_7_dias:number;
  pedidos_hoy:number; pedidos_mes:number; pedidos_mes_entregados:number; pedidos_mes_cancelados:number;
  pedidos_abiertos:number; entregas_sin_repartidor:number; incidencias_abiertas:number; comercios_sin_zona_activa:number;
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
