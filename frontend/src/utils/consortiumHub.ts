export type VistaConsorcio = "inicio" | "comunidad" | "economia" | "gestion" | "documentos";
const areas: ReadonlyArray<{id:VistaConsorcio;titulo:string}> = [
  {id:"inicio",titulo:"Inicio"},
  {id:"comunidad",titulo:"Comunidad"},
  {id:"economia",titulo:"Economía"},
  {id:"gestion",titulo:"Gestión"},
  {id:"documentos",titulo:"Documentos"},
];
export function vistasConsorcio(admin:boolean){
  return areas.filter(a=>admin||a.id!=="gestion");
}
export function vistaConsorcio(valor:string|null,admin:boolean):VistaConsorcio{
  return vistasConsorcio(admin).find(a=>a.id===valor)?.id??"inicio";
}
