import { API_URL, obtenerMensajeError } from "./client";

export type OrdenCatalogo = "nombre" | "precio_asc" | "precio_desc";
export interface ProductoCatalogo { producto_id:number; nombre:string; precio:string; comercio_id:number; comercio:string; categoria:string; zona:string; categoria_producto?:string|null; presentacion?:string|null; descripcion?:string|null; foto_version?:string|null; comercio_foto_version?:string|null; favorito:boolean; disponible:boolean }
export interface CatalogoCliente { productos:ProductoCatalogo[]; pagina:number; hay_mas:boolean; categorias:string[] }
export interface CotizacionDelivery { disponible:boolean; costo:string; zona:string|null; zona_id:number|null; motivo:string|null }
async function get<T>(path:string, signal?:AbortSignal):Promise<T> {
  const token=localStorage.getItem("access_token");
  if(!token)throw new Error("Iniciá sesión nuevamente.");
  const r=await fetch(`${API_URL}${path}`,{signal,cache:"no-store",headers:{Authorization:`Bearer ${token}`}});
  if(!r.ok)throw new Error(obtenerMensajeError(await r.json().catch(()=>null),"No pudimos consultar la información."));
  return r.json();
}
export function buscarCatalogo(texto:string, orden:OrdenCatalogo, pagina:number, zona:string, consorcio?:number, signal?:AbortSignal, categoria?:string, favoritos=false) {
  const params=new URLSearchParams({texto,orden,pagina:String(pagina)});
  if(zona&&!consorcio)params.set("zona_id",zona);
  if(categoria)params.set("categoria",categoria);
  if(favoritos)params.set("favoritos","true");
  return get<CatalogoCliente>(`${consorcio? `/consorcios/${consorcio}`:""}/catalogo/productos?${params}`,signal);
}
export const cotizarDelivery=(comercio:number,signal?:AbortSignal)=>get<CotizacionDelivery>(`/comercios/${comercio}/cotizacion-delivery`,signal);

async function cambiar<T>(path:string,method:"PUT"|"DELETE"):Promise<T>{
  const token=localStorage.getItem("access_token");
  if(!token)throw new Error("Iniciá sesión nuevamente.");
  const r=await fetch(`${API_URL}${path}`,{method,headers:{Authorization:`Bearer ${token}`},cache:"no-store"});
  if(!r.ok)throw new Error(obtenerMensajeError(await r.json().catch(()=>null),"No pudimos actualizar tus favoritos."));
  return r.json();
}
export const cambiarFavorito=(id:number,guardar:boolean)=>cambiar<{favorito:boolean}>(`/catalogo/favoritos/${id}`,guardar?"PUT":"DELETE");
export const limpiarFavoritosInactivos=()=>cambiar<{eliminados:number}>("/catalogo/favoritos/inactivos","DELETE");
