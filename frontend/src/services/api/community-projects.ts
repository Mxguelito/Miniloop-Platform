import { API_URL, obtenerMensajeError } from "./client";
export type Proyecto = {id:number;titulo:string;descripcion:string;presupuesto:string|null;etapa:number;cancelado:boolean;version:number;creado_en:string;gastos_registrados:string;cantidad_gastos:number};
export type GastoProyecto = {id:number;concepto:string;monto:string;fecha:string};
export type EventoProyecto = {id:number;accion:string;etapa:number;nota:string;gasto_id:number|null;actor_id:number|null;actor_nombre_actual:string|null;creado_en:string};
export type AccionProyecto = "AVANZAR"|"RETROCEDER"|"CANCELAR"|"REABRIR";
export type Pagina<T> = {items:T[];siguiente:number|null};
type Listado = Pagina<Proyecto> & {es_administrador:boolean};
type Nuevo = {titulo:string;descripcion:string;presupuesto:string|null};
async function api<T>(cid:number,ruta="",op:RequestInit={}):Promise<T>{
  const token=localStorage.getItem("access_token");
  if(!token)throw new Error("Iniciá sesión nuevamente.");
  const res=await fetch(`${API_URL}/consorcios/${cid}/proyectos${ruta}`,{
    ...op,cache:"no-store",headers:{Authorization:`Bearer ${token}`,...(op.body?{"Content-Type":"application/json"}:{})},
  });
  if(!res.ok)throw new Error(obtenerMensajeError(await res.json().catch(()=>null),"No pudimos completar la consulta."));
  if(localStorage.getItem("access_token")!==token)throw new Error("La sesión cambió.");
  return res.json();
}
function query(antes?:number|null,buscar?:string){
  const q=new URLSearchParams();
  if(antes)q.set("antes_de",String(antes));
  if(buscar)q.set("buscar",buscar);
  return q.size?"?"+q:"";
}
export const listarProyectos=(cid:number,antes?:number|null,signal?:AbortSignal)=>api<Listado>(cid,query(antes),{signal});
export const detalleProyecto=(cid:number,pid:number,signal?:AbortSignal)=>api<Proyecto>(cid,`/${pid}`,{signal});
export const crearProyecto=(cid:number,datos:Nuevo)=>api<Proyecto>(cid,"",{method:"POST",body:JSON.stringify(datos)});
export const cambiarProyecto=(cid:number,pid:number,accion:AccionProyecto,version:number,nota:string)=>api<Proyecto>(cid,`/${pid}/etapa`,{method:"PATCH",body:JSON.stringify({accion,version,nota})});
export const gastosProyecto=(cid:number,pid:number,antes?:number|null,signal?:AbortSignal)=>api<Pagina<GastoProyecto>>(cid,`/${pid}/gastos`+query(antes),{signal});
export const gastosDisponiblesProyecto=(cid:number,pid:number,buscar:string,antes?:number|null,signal?:AbortSignal)=>api<Pagina<GastoProyecto>>(cid,`/${pid}/gastos-disponibles`+query(antes,buscar),{signal});
export const vincularGastoProyecto=(cid:number,pid:number,gasto_id:number,nota:string,quitar=false)=>api<Proyecto>(cid,`/${pid}/gastos/${quitar?"desvincular":"vincular"}`,{method:"POST",body:JSON.stringify({gasto_id,nota})});
export const historialProyecto=(cid:number,pid:number,antes?:number|null,signal?:AbortSignal)=>api<Pagina<EventoProyecto>>(cid,`/${pid}/historial`+query(antes),{signal});
