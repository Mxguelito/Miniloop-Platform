import type { ResumenLogrosCompras } from "../services/api/orders";

export const definicionesLogrosCompras=[
  {id:"primer-pedido",nombre:"Primera compra",descripcion:"Un pedido entregado",campo:"compras_entregadas",meta:1},
  {id:"retiro",nombre:"Encuentro local",descripcion:"Un pedido retirado en comercio",campo:"retiros",meta:1},
  {id:"delivery",nombre:"Conexión Delivery",descripcion:"Un pedido recibido a domicilio",campo:"delivery",meta:1},
  {id:"red",nombre:"Red local",descripcion:"Compras entregadas en dos comercios distintos",campo:"comercios_distintos",meta:2},
] as const;

export function logrosCompras(datos:ResumenLogrosCompras){
  // Invalid or partial responses are unavailable, not a collection of locked badges.
  if(!datos||typeof datos!=="object")return null;
  const {compras_entregadas:total,comercios_distintos:comercios,retiros,delivery}=datos;
  if(![total,comercios,retiros,delivery].every(n=>Number.isSafeInteger(n)&&n>=0)
    ||comercios>total||retiros+delivery>total)return null;
  return definicionesLogrosCompras.map(d=>({...d,obtenido:datos[d.campo]>=d.meta}));
}
