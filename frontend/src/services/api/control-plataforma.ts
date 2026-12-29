import { API_URL, obtenerMensajeError } from "./client";

export interface ControlPlataforma {
  actualizado_en:string; periodo:string;
  usuarios_activos:number; consorcios_activos:number; comercios_activos:number; zonas_activas:number;
  suscripciones_vigentes:number; suscripciones_vencen_7_dias:number;
  pedidos_hoy:number; pedidos_mes:number; pedidos_mes_entregados:number; pedidos_mes_cancelados:number;
  pedidos_abiertos:number; entregas_sin_repartidor:number; incidencias_abiertas:number; reclamos_pendientes:number; comercios_sin_zona_activa:number; consorcios_sin_zona_activa?:number;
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
export function obtenerDirectorio(area:Area, filtro:{mes?:string;estado:string;q:string;pagina:number;registro_id?:number;perfil?:string;zona_id?:number;sin_zona_activa?:boolean},signal?:AbortSignal){
  const p=new URLSearchParams({q:filtro.q,pagina:String(filtro.pagina),limite:"25"});
  if(filtro.mes)p.set("mes",filtro.mes);
  if(filtro.estado)p.set("estado",filtro.estado);
  if(filtro.perfil)p.set("perfil",filtro.perfil);
  if(filtro.zona_id)p.set("zona_id",String(filtro.zona_id));
  if(filtro.sin_zona_activa)p.set("sin_zona_activa","true");
  if(filtro.registro_id)p.set("registro_id",String(filtro.registro_id));
  return consultar<Directorio>(`registros/${area}?${p}`,signal);
}
export function obtenerResumenPeriodo(mes:string,signal?:AbortSignal){
  return consultar<ResumenPeriodo>(`periodo?mes=${encodeURIComponent(mes)}`,signal);
}

export type TipoOperacion="CONFIRMACION"|"PEDIDO_ANTIGUO"|"SIN_REPARTIDOR"|"LLEGADA_COMERCIO"|"ESPERA_CLIENTE"|"RECLAMO_ANTIGUO"|"INCIDENCIAS"|"COMERCIO_SIN_ZONA"|"COMERCIO_SIN_CATALOGO";
export interface Operacion {id:number;pedido_id:number|null;entrega_id?:number;comercio_id:number;comercio:string;zona_id:number|null;zona:string|null;estado:string;desde:string|null;minutos:number|null;detalle:string|null}
export interface Operaciones {actualizado_en:string;tipo:TipoOperacion;total:number;pagina:number;limite:number;categorias:{tipo:TipoOperacion;titulo:string;criterio:string;cantidad:number}[];items:Operacion[]}
export interface Calidad {actualizado_en:string;mes:string;pedidos:number;entregados:number;cancelados:number;pedidos_con_reclamo:number;motivos:{motivo:string;cantidad:number}[];zonas:{id:number;nombre:string;estado:string;disponibles:number;buscando:number;sin_repartidor:number}[]}
export function obtenerOperaciones(tipo:TipoOperacion,pagina:number,zona:number|undefined,signal?:AbortSignal){
  const p=new URLSearchParams({tipo,pagina:String(pagina),limite:"25"});
  if(zona)p.set("zona_id",String(zona));
  return consultar<Operaciones>(`operaciones?${p}`,signal);
}
export function obtenerCalidad(signal?:AbortSignal){return consultar<Calidad>("calidad",signal)}

export interface EventoAuditoria {
  id:number; actor_id:number; accion:string; objeto_tipo:string; objeto_id:number; consorcio_id:number|null; creado_en:string; actor_nombre_actual?:string|null; actor_rol_global_actual?:string|null; actor_rol_global_evento?:string|null; actor_rol_consorcio_evento?:string|null;
}
export async function obtenerAuditoria(accion:string, antesDe:number|null, signal?:AbortSignal, filtros:{consorcio?:number;actor?:number;local?:boolean;rolEvento?:string;objetoTipo?:string;objetoId?:number}={}) {
  const q=new URLSearchParams({limite:"25"});
  if(accion)q.set("accion",accion);
  if(antesDe!==null)q.set("antes_de",String(antesDe));
  if(filtros.objetoTipo&&!filtros.local)q.set("objeto_tipo",filtros.objetoTipo);
  if(filtros.objetoId&&!filtros.local)q.set("objeto_id",String(filtros.objetoId));
  if(filtros.actor)q.set("actor_id",String(filtros.actor));
  if(filtros.rolEvento&&!filtros.local)q.set("rol_evento",filtros.rolEvento);
  if(filtros.consorcio&&!filtros.local)q.set("consorcio_id",String(filtros.consorcio));
  if(filtros.local){
    const token=localStorage.getItem("access_token");
    if(!token)throw new Error("Iniciá sesión nuevamente.");
    const r=await fetch(`${API_URL}/consorcios/${filtros.consorcio}/auditoria?${q}`,{signal,cache:"no-store",headers:{Authorization:`Bearer ${token}`}});
    if(!r.ok)throw new Error(obtenerMensajeError(await r.json().catch(()=>null),"No pudimos consultar el registro."));
    return r.json() as Promise<{items:EventoAuditoria[];siguiente:number|null}>;
  }
  return consultar<{items:EventoAuditoria[];siguiente:number|null}>(`auditoria?${q}`,signal);
}


export type MetricaSeguridad = "accesos_confirmados" | "sesiones_revocadas" | "login_401" | "login_403" | "login_429" | "api_401" | "api_403" | "api_429";
export type PuntoSeguridad = {hora:string} & Record<MetricaSeguridad,number>;
export interface MonitoreoSeguridad {
  alertas:{codigo:string;titulo:string;hora:string;cantidad:number;umbral:number;horas_con_senal:number}[];
  horas:24|168; actualizado_en:string; serie:PuntoSeguridad[]; totales:Record<MetricaSeguridad,number>;
}
export function obtenerMonitoreoSeguridad(horas:24|168,signal?:AbortSignal){
  return consultar<MonitoreoSeguridad>(`monitoreo-seguridad?horas=${horas}`,signal);
}

export async function exportarAuditoria(ids:number[]){
  const token=localStorage.getItem("access_token");
  if(!token)throw new Error("Iniciá sesión nuevamente.");
  const r=await fetch(`${API_URL}/admin/plataforma/auditoria/exportar`,{method:"POST",cache:"no-store",headers:{Authorization:`Bearer ${token}`,"Content-Type":"application/json"},body:JSON.stringify({ids})});
  if(!r.ok)throw new Error(obtenerMensajeError(await r.json().catch(()=>null),"No pudimos exportar los eventos."));
  return r.json() as Promise<{contenido:string;sha256:string}>;
}


export interface MonitorRendimiento {
  alcance: "PROCESO"; inicio: string; actualizado_en: string; segundos_proceso: number;
  solicitudes: number; errores: number; lentas: number; promedio_ms: number | null;
  serie: {minuto:string; observado:boolean; solicitudes:number|null; errores:number|null; promedio_ms:number|null}[];
}
export function obtenerMonitorRendimiento(signal?:AbortSignal){
  return consultar<MonitorRendimiento>("monitoreo-rendimiento",signal);
}
