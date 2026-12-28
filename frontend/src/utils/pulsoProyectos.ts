import type {Proyecto,AccionProyecto} from "../services/api/community-projects";
import {importePulso} from "./pulsoComunidad.ts";
export const hitosProyecto=["Plan definido","Trabajo iniciado","Trabajo terminado","Revisión y cierre"] as const;
export function progresoProyecto(p:Pick<Proyecto,"etapa"|"cancelado">){
  if(!Number.isInteger(p.etapa)||p.etapa<0||p.etapa>hitosProyecto.length||typeof p.cancelado!=="boolean")return null;
  return {completados:p.etapa,total:hitosProyecto.length,porcentaje:p.etapa/hitosProyecto.length*100,
    estado:p.cancelado?"Cancelado":p.etapa===4?"Finalizado":p.etapa===0?"En planificación":"En curso"};
}
export function presupuestoProyecto(p:Pick<Proyecto,"presupuesto"|"gastos_registrados">){
  const gastos=importePulso(p.gastos_registrados);
  const presupuesto=p.presupuesto===null?null:importePulso(p.presupuesto);
  if(gastos===null||gastos<0||(p.presupuesto!==null&&(presupuesto===null||presupuesto<=0)))return null;
  return {gastos,presupuesto,porcentaje:presupuesto===null?null:gastos/presupuesto*100,
    excedido:presupuesto!==null&&gastos>presupuesto};
}
export function accionesProyecto(p:Pick<Proyecto,"etapa"|"cancelado">):AccionProyecto[]{
  if(!progresoProyecto(p))return [];
  if(p.cancelado)return ["REABRIR"];
  return [...(p.etapa<4?["AVANZAR" as const,"CANCELAR" as const]:[]),...(p.etapa>0?["RETROCEDER" as const]:[])];
}
