type ComercioBuscable = { nombre:string; categoria:string; direccion:string; zona_id:number|null };

export function filtrarComercios<T extends ComercioBuscable>(
  comercios:readonly T[], busqueda:string, categoria:string, zona:string,
): T[] {
  const normalizar=(valor:string)=>valor.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("es-AR");
  const termino=normalizar(busqueda.trim());
  return comercios.filter(c=>(!categoria||c.categoria===categoria)&&(!zona||String(c.zona_id)===zona)&&
    [c.nombre,c.categoria,c.direccion].some(v=>normalizar(v).includes(termino)));
}
