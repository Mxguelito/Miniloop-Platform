import {API_URL, obtenerMensajeError} from "./client";

export interface MiValoracion {puntuacion:number|null;puede_valorar:boolean}
export interface ResumenValoracion {promedio:number|null;compras_valoradas:number|null}

async function solicitar<T>(path:string,method:string="GET",signal?:AbortSignal,puntuacion?:number):Promise<T>{
  const token=localStorage.getItem("access_token");
  if(!token)throw new Error("Iniciá sesión nuevamente.");
  const r=await fetch(`${API_URL}${path}`,{method,signal,cache:"no-store",headers:{Authorization:`Bearer ${token}`,...(puntuacion!==undefined?{"Content-Type":"application/json"}:{})},...(puntuacion!==undefined?{body:JSON.stringify({puntuacion})}:{})});
  if(!r.ok)throw new Error(obtenerMensajeError(await r.json().catch(()=>null),"No pudimos consultar la valoración."));
  return r.json();
}
export const obtenerMiValoracion=(pedido:number,signal?:AbortSignal)=>solicitar<MiValoracion>(`/pedidos/${pedido}/valoracion-comercio`,"GET",signal);
export const guardarValoracion=(pedido:number,puntuacion:number)=>solicitar<MiValoracion>(`/pedidos/${pedido}/valoracion-comercio`,"PUT",undefined,puntuacion);
export const quitarValoracion=(pedido:number)=>solicitar<MiValoracion>(`/pedidos/${pedido}/valoracion-comercio`,"DELETE");
export const obtenerValoraciones=(comercio:number,signal?:AbortSignal)=>solicitar<ResumenValoracion>(`/comercios/${comercio}/valoraciones`,"GET",signal);
