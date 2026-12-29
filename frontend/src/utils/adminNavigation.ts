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
 if(["POR_VENCER","PENDIENTE_PAGO","PENDIENTE","ABIERTA","SIN_ASIGNAR","SIN_REPARTIDOR","SIN_ZONA_ACTIVA","PENDIENTES"].includes(value))return "warning";
 if(["BLOQUEADO","BLOQUEADA","CUENTA_INACTIVA","VENCIDA","RECHAZADA","RECHAZADO","ERROR"].includes(value))return "danger";
 if(["EN_REVISION","PROGRAMADA","EN_PREPARACION","EN_CAMINO","CONFIRMADO","CONFIRMADA"].includes(value))return "info";
 return "neutral";
}
export function directoryPage(value:string,total:number,limit:number):number|null{
 const page=Number(value);
 return /^\d+$/.test(value)&&Number.isSafeInteger(page)&&page>=1&&page<=Math.min(100000,Math.max(1,Math.ceil(total/limit)))?page:null;
}

export type AdminTheme = "platform"|"community"|"commerce"|"delivery"|"orders"|"finance"|"legal"|"support";
export function adminThemeFor(actual:string):AdminTheme{
 if(["consorcios","clientes"].includes(actual))return "community";
 if(["comercios","zonas"].includes(actual))return "commerce";
 if(["entregas","repartidores","incidencias"].includes(actual))return "delivery";
 if(actual==="pedidos")return "orders";
 if(["comercial","contratos","propuesta","suscripciones","cobros"].includes(actual))return "finance";
 if(["seguridad","auditoria","legal","centro-legal"].includes(actual))return "legal";
 if(["soporte","atencion"].includes(actual))return "support";
 if(actual==="operaciones")return "commerce";
 return "platform";
}
export function adminExactId(value:string):number|undefined{
 const m=value.trim().match(/^#([0-9]+)$/);
 if(!m)return undefined;
 const id=Number(m[1]);
 return Number.isSafeInteger(id)&&id>0&&id<=2147483647?id:undefined;
}

// An event's identity is based on the recorded action, never on the actor's current role.
export function adminAuditCategory(action:string):{theme:AdminTheme;label:string}{
 if(action==="ACCESO_CONFIRMADO"||action==="SESIONES_REVOCADAS")return {theme:"legal",label:"Seguridad de cuenta"};
 if(action.startsWith("USUARIO_"))return {theme:"platform",label:"Perfil de cuenta"};
 if(action.startsWith("LEGAL_"))return {theme:"legal",label:"Solicitud legal"};
 if(action.startsWith("PEDIDO_"))return {theme:"orders",label:"Pedido"};
 if(action.startsWith("VENTA_PRESENCIAL_"))return {theme:"commerce",label:"Venta presencial"};
 if(/^(COMERCIO_|PRODUCTO_)/.test(action))return {theme:"commerce",label:"Comercio"};
 if(action.startsWith("DELIVERY_"))return {theme:"delivery",label:"Delivery"};
 if(action.startsWith("SOPORTE_"))return {theme:"support",label:"Atención"};
 if(action.startsWith("ZONA_"))return {theme:"commerce",label:"Zona comercial"};
 if(action.startsWith("CONSORCIO_"))return {theme:"community",label:"Consorcio"};
 if(action==="INGRESO_MANUAL_REGISTRADO"||action==="GASTO_REGISTRADO")return {theme:"community",label:"Economía del consorcio"};
 if(action.startsWith("PROYECTO_"))return {theme:"community",label:"Proyecto comunitario"};
 if(action.startsWith("PROPUESTA_"))return {theme:"finance",label:"Propuesta comercial"};
 if(/^(EXPENSA_|COBRO_|COMPROBANTE_|VENCIMIENTO_|RECARGO_|LIQUIDACION_)/.test(action))return {theme:"community",label:"Gestión de consorcio"};
 if(/^(INVITACION_|MIEMBRO_|UNIDAD_|DOCUMENTO_)/.test(action))return {theme:"community",label:"Comunidad"};
 return {theme:"platform",label:"Operación registrada"};
}
