import { API_URL, obtenerMensajeError } from "./client";
export type MedioPago = "EFECTIVO" | "TRANSFERENCIA" | "TARJETA" | "OTRO";
export interface VentaItem { producto_id: number; nombre: string; cantidad: number; precio_unitario: string }
export interface Venta { id: number; fecha: string; creado_en: string; medio_pago: MedioPago; total: string; anulado_en: string|null; motivo_anulacion: string|null; items: VentaItem[] }
export interface ResumenVentas { fecha: string; cantidad: number; total_cobrado: string; por_medio: Record<string,string>; ventas: Venta[] }
export interface VentaCreate { operacion_id: string; medio_pago: MedioPago; total_confirmado: string; items: Omit<VentaItem,"nombre">[] }
async function consultar<T>(id:number,suffix:string,method="GET",data?:unknown,signal?:AbortSignal):Promise<T>{
  const token=localStorage.getItem("access_token");
  if(!token)throw new Error("Iniciá sesión nuevamente.");
  const r=await fetch(`${API_URL}/comercios/${id}/ventas-presenciales${suffix}`,{method,signal,cache:"no-store",headers:{Authorization:`Bearer ${token}`,...(data?{"Content-Type":"application/json"}:{})},...(data?{body:JSON.stringify(data)}:{})});
  if(!r.ok)throw new Error(obtenerMensajeError(await r.json().catch(()=>null),"No pudimos completar la operación."));
  return r.json();
}
export const listarVentas=(id:number,fecha:string,signal?:AbortSignal)=>consultar<ResumenVentas>(id,fecha?`?fecha=${encodeURIComponent(fecha)}`:"","GET",undefined,signal);
export const crearVenta=(id:number,data:VentaCreate)=>consultar<Venta>(id,"","POST",data);
export const anularVenta=(id:number,ventaId:number,motivo:string)=>consultar<Venta>(id,`/${ventaId}/anular`,"POST",{motivo});
