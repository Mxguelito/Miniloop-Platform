const fases = [
  {titulo:"Llegar al comercio",estados:["ASIGNADA","EN_COMERCIO"]},
  {titulo:"Retirar pedido",estados:["LLEGADA_CONFIRMADA"]},
  {titulo:"Ir al destino",estados:["RETIRADO","EN_CAMINO"]},
  {titulo:"Entregar",estados:["ESPERANDO_AL_CLIENTE","ENTREGADO"]},
];
export const pasosRepartidor=fases.map(f=>f.titulo);
export function etapaRepartidor(estado:string){return fases.findIndex(f=>f.estados.includes(estado));}
const etiquetas:Record<string,string>={
  ASIGNADA:"Entrega asignada",EN_COMERCIO:"Llegada pendiente de validar",LLEGADA_CONFIRMADA:"Llegada verificada",
  RETIRADO:"Pedido retirado",EN_CAMINO:"En camino",ESPERANDO_AL_CLIENTE:"En destino",ENTREGADO:"Entregado",
  EN_DEVOLUCION:"De regreso al comercio",DEVOLUCION_EN_COMERCIO:"Devolución en el comercio",
  DEVOLUCION_CONFIRMADA:"Pendiente de inspección",DEVOLUCION_CON_PROBLEMA:"Incidencia en devolución",
  DEVUELTO:"Devuelto",CANCELADA:"Cancelada",CONVERTIDA_A_RETIRO:"Convertida a retiro",
  BLOQUEADA_CODIGO_LLEGADA:"Verificación de llegada bloqueada",BLOQUEADA_CODIGO_RETIRO:"Verificación de retiro bloqueada",
  BLOQUEADA_CODIGO_FINAL:"Verificación final bloqueada",BLOQUEADA_CODIGO_DEVOLUCION:"Verificación de devolución bloqueada",
};
export function estadoRepartidor(estado:string){return etiquetas[estado]??"Estado por consultar";}
export function esDevolucionEnCamino(estado:string){return estado==="EN_DEVOLUCION";}
export function puedeMostrarRetiro(estado:string,pedidoEstado?:string|null){return estado==="LLEGADA_CONFIRMADA"&&pedidoEstado==="LISTO";}
export function identidadEntrega(e:{id:number;estado:string;cantidad_liberaciones:number}|null){return e?`${e.id}:${e.estado}:${e.cantidad_liberaciones}`:"";}

// Four distinct server-confirmed milestones, not an estimate of distance, time or money.
export const hitosPulso = ["Llegada validada","Pedido retirado","En destino","Entrega confirmada"] as const;
export function pulsoEntrega(estado:string):number|null{
  switch(estado){
    case "ASIGNADA":case "EN_COMERCIO":return 0;
    case "LLEGADA_CONFIRMADA":return 1;
    case "RETIRADO":case "EN_CAMINO":return 2;
    case "ESPERANDO_AL_CLIENTE":return 3;
    case "ENTREGADO":return 4;
    default:return null;
  }
}

// Cosmetic lifetime milestones only. Never count a booking, elapsed time or projected payment.
export const reconocimientosPulso=[
  {desde:0,nombre:"Sin insignia"},
  {desde:1,nombre:"Chispa"},
  {desde:5,nombre:"Órbita"},
  {desde:20,nombre:"Constelación"},
  {desde:50,nombre:"Galaxia"},
] as const;
export function trayectoriaPulso(total:number){
  if(!Number.isSafeInteger(total)||total<0)return null;
  let nivel=0;
  for(let i=1;i<reconocimientosPulso.length;i++)if(total>=reconocimientosPulso[i].desde)nivel=i;
  const actual=reconocimientosPulso[nivel],siguiente=reconocimientosPulso[nivel+1];
  return {nombre:actual.nombre,total,siguiente:siguiente?.nombre??null,meta:siguiente?.desde??null};
}
