import { API_URL, obtenerMensajeError } from "./client";

export interface ResumenComercial {
  desde: string; hasta: string;
  ventas_presenciales: number; ventas_anuladas: number;
  cobros_presenciales: string; ticket_promedio: string; por_medio: Record<string,string>;
  cobros_por_dia: {fecha:string;cantidad:number;total:string}[];
  productos_mas_vendidos: {producto_id:number;nombre:string;unidades:number;total:string}[];
  pedidos_creados:number; pedidos_entregados:number; pedidos_cancelados:number;
  clientes_atendidos:number; clientes_recurrentes:number; productos_mas_pedidos:{producto_id:number;nombre:string;unidades:number;total:string}[]; importe_pedidos_entregados:string; pedidos_abiertos:number;
  productos_activos:number; productos_agotados:number; productos_stock_bajo:number; umbral_stock:number;
  alertas_stock:{producto_id:number;nombre:string;stock:number}[];
}

export async function obtenerResumenComercial(id:number, filtros?:{desde?:string;hasta?:string;umbral_stock:number}, signal?:AbortSignal):Promise<ResumenComercial>{
  const token=localStorage.getItem("access_token");
  if(!token)throw new Error("Iniciá sesión nuevamente.");
  const params=new URLSearchParams();
  if(filtros?.desde)params.set("desde",filtros.desde);
  if(filtros?.hasta)params.set("hasta",filtros.hasta);
  if(filtros)params.set("umbral_stock",String(filtros.umbral_stock));
  const r=await fetch(`${API_URL}/comercios/${id}/resumen-comercial?${params}`,{signal,cache:"no-store",headers:{Authorization:`Bearer ${token}`}});
  if(!r.ok)throw new Error(obtenerMensajeError(await r.json().catch(()=>null),"No pudimos consultar el resumen comercial."));
  return r.json();
}
