import { API_URL, obtenerMensajeError } from "./client";

export interface UnidadCuenta {
  unidad_id: number;
  identificador: string;
  miembros: string[];
  total_emitido: string;
  total_pagado: string;
  saldo_pendiente: string;
  expensas_pendientes: number;
  capital_vencido: string; recargos_pendientes: string; saldo_total: string;
}
export interface CuentasCorrientes {
  es_administrador: boolean;
  unidades: UnidadCuenta[];
  total_pendiente: string;
  total_pagado: string;
  unidades_con_deuda: number;
  total_vencido: string; total_recargos: string; saldo_total: string;
}
export interface MovimientoExpensa {
  id: number;
  mes: number | null;
  anio: number | null;
  monto: string;
  estado: string;
  fecha_pago: string | null;
  fecha_vencimiento: string | null; capital_pagado: string; capital_pendiente: string;
}
export interface CuentaDetalle extends UnidadCuenta {
  expensas: MovimientoExpensa[];
  recargos: Recargo[]; pagos: Pago[];
}

async function consultar<T>(id: number, suffix: string, signal: AbortSignal): Promise<T> {
  const token = localStorage.getItem("access_token");
  if (!token) throw new Error("Iniciá sesión nuevamente.");
  const response = await fetch(`${API_URL}/consorcios/${id}/cuentas-corrientes${suffix}`, {
    signal, cache: "no-store", headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) throw new Error(obtenerMensajeError(await response.json().catch(() => null), "No pudimos cargar la cuenta corriente."));
  return response.json();
}

export const listarCuentasCorrientes = (id: number, signal: AbortSignal) =>
  consultar<CuentasCorrientes>(id, "", signal);
export const obtenerCuentaCorriente = (id: number, unidad: number, signal: AbortSignal) =>
  consultar<CuentaDetalle>(id, `/${unidad}`, signal);

export interface Recargo {id:number; expensa_id:number; tipo:string; periodo:string; base:string; porcentaje:string; monto:string; monto_pagado:string; motivo:string; fecha:string; anulado_en:string|null; motivo_anulacion:string|null}
export interface Pago {id:number; expensa_id:number|null; recargo_id:number|null; fecha:string; monto:string}
export interface VistaRecargo {total:string; cantidad:number; periodo:string; omitidas_por_recargo:number; huella_previa:string; detalle:{expensa_id:number;unidad_id:number;base:string;monto:string;mes:number|null;anio:number|null}[]}
export interface DatosRecargo {unidades:number[]; tipo:"INTERES"|"MULTA"; porcentaje:string; motivo:string; total_confirmado?:string; huella_previa?:string}
async function operar<T>(id:number,suffix:string,data:unknown):Promise<T>{
 const token=localStorage.getItem("access_token");
 if(!token)throw new Error("Iniciá sesión nuevamente.");
 const response=await fetch(`${API_URL}/consorcios/${id}/cuentas-corrientes/${suffix}`,{method:"POST",cache:"no-store",headers:{Authorization:`Bearer ${token}`,"Content-Type":"application/json"},body:JSON.stringify(data)});
 if(!response.ok)throw new Error(obtenerMensajeError(await response.json().catch(()=>null),"No pudimos completar la operación."));
 return response.json();
}
export const fijarVencimiento=(id:number,data:{mes:number;anio:number;fecha:string})=>operar<{actualizadas:number}>(id,"vencimientos",data);
export const vistaRecargos=(id:number,data:DatosRecargo)=>operar<VistaRecargo>(id,"recargos/vista-previa",data);
export const aplicarRecargos=(id:number,data:DatosRecargo)=>operar<VistaRecargo>(id,"recargos",data);
export const registrarCobro=(id:number,tipo:"expensas"|"recargos",objeto:number,importe:string,operacion_id:string)=>operar<{ingreso_id:number}>(id,`${tipo}/${objeto}/pagos`,{importe,operacion_id});
export const anularRecargo=(id:number,recargo:number,motivo:string)=>operar(id,`recargos/${recargo}/anular`,{motivo});
export async function descargarCuenta(id:number,unidad:number){
 const token=localStorage.getItem("access_token");
 if(!token)throw new Error("Iniciá sesión nuevamente.");
 const response=await fetch(`${API_URL}/consorcios/${id}/cuentas-corrientes/${unidad}/pdf`,{cache:"no-store",headers:{Authorization:`Bearer ${token}`}});
 if(!response.ok)throw new Error(obtenerMensajeError(await response.json().catch(()=>null),"No pudimos descargar el PDF."));
 const url=URL.createObjectURL(await response.blob());
 const a=document.createElement("a");a.href=url;a.download=`cuenta-unidad-${unidad}.pdf`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}

export interface PeriodosSinVencimiento {
  periodos:{mes:number;anio:number;cantidad:number}[];
  sin_periodo:number;
}
export const obtenerPeriodosSinVencimiento=(id:number,signal:AbortSignal)=>
  consultar<PeriodosSinVencimiento>(id,"/vencimientos-pendientes",signal);
