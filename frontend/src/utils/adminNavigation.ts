export const adminGroups = [
 {id:"resumen",label:"Resumen",links:[{id:"inicio",label:"Centro de control",path:"/admin"},{id:"estadisticas",label:"Estadísticas",path:"/admin/estadisticas"}]},
 {id:"clientes",label:"Clientes",links:[{id:"consorcios",label:"Consorcios",path:"/admin/gestion/consorcios"},{id:"usuarios",label:"Usuarios",path:"/admin/gestion/usuarios"}]},
 {id:"comercial",label:"Comercial",links:[{id:"contratos",label:"Contratos",path:"/admin/contratos"},{id:"propuesta",label:"Propuesta comercial",path:"/admin/propuesta-comercial"},{id:"suscripciones",label:"Suscripciones",path:"/admin/gestion/suscripciones"},{id:"cobros",label:"Cobros propios",path:"/admin/gestion/cobros"}]},
 {id:"operaciones",label:"Operaciones",links:[{id:"operaciones",label:"Torre de control",path:"/admin/operaciones"},{id:"comercios",label:"Comercios",path:"/admin/gestion/comercios"},{id:"pedidos",label:"Pedidos",path:"/admin/gestion/pedidos"},{id:"entregas",label:"Entregas",path:"/admin/gestion/entregas"},{id:"repartidores",label:"Repartidores",path:"/admin/gestion/repartidores"},{id:"zonas",label:"Zonas",path:"/admin/zonas"}]},
 {id:"atencion",label:"Atención",links:[{id:"soporte",label:"Reclamos de compras",path:"/admin/soporte"},{id:"incidencias",label:"Incidencias de delivery",path:"/admin/delivery"}]},
 {id:"seguridad",label:"Legal y seguridad",links:[{id:"auditoria",label:"Auditoría",path:"/admin/auditoria"},{id:"legal",label:"Solicitudes legales",path:"/admin/solicitudes-legales"},{id:"centro-legal",label:"Centro legal público",path:"/legal"}]},
] as const;
export function adminGroupFor(actual:string){
 return adminGroups.find(g=>g.links.some(l=>l.id===actual))??adminGroups[0];
}
export function adminStatusTone(value:string):"success"|"warning"|"danger"|"info"|"neutral" {
 if(["ACTIVO","ACTIVA","VIGENTE","ENTREGADO","ENTREGADA","RESUELTA","CERRADA","DISPONIBLE","ACEPTADA","APROBADO"].includes(value))return "success";
 if(["POR_VENCER","PENDIENTE","ABIERTA","SIN_ASIGNAR","SIN_REPARTIDOR","SIN_ZONA_ACTIVA","PENDIENTES"].includes(value))return "warning";
 if(["BLOQUEADO","BLOQUEADA","VENCIDA","RECHAZADA","RECHAZADO","ERROR"].includes(value))return "danger";
 if(["EN_REVISION","PROGRAMADA","EN_PREPARACION","EN_CAMINO","CONFIRMADO","CONFIRMADA"].includes(value))return "info";
 return "neutral";
}
export function directoryPage(value:string,total:number,limit:number):number|null{
 const page=Number(value);
 return /^\d+$/.test(value)&&Number.isSafeInteger(page)&&page>=1&&page<=Math.min(100000,Math.max(1,Math.ceil(total/limit)))?page:null;
}
