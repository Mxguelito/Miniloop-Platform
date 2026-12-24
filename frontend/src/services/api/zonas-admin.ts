import { API_URL, obtenerMensajeError } from "./client";
import type { Zona } from "./delivery";

async function solicitar<T>(method:"GET"|"POST", nombre?:string): Promise<T> {
  const token=localStorage.getItem("access_token");
  if(!token)throw new Error("Iniciá sesión nuevamente.");
  const r=await fetch(`${API_URL}/zonas/admin`,{
    method,cache:"no-store",headers:{Authorization:`Bearer ${token}`,"Content-Type":"application/json"},
    ...(method==="POST"?{body:JSON.stringify({nombre})}:{})
  });
  if(!r.ok)throw new Error(obtenerMensajeError(await r.json().catch(()=>null),"No pudimos gestionar las zonas."));
  return r.json();
}
export const listarZonasAdmin=()=>solicitar<Zona[]>("GET");
export const crearZonaAdmin=(nombre:string)=>solicitar<Zona>("POST",nombre);
