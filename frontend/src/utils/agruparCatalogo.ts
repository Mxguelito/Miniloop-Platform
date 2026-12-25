// Group only the current server page. IDs (not names) identify stores.
export function agruparCatalogo<T extends {comercio_id:number;comercio:string;zona:string}>(productos:readonly T[]) {
  const grupos = new Map<number, {id:number;nombre:string;zona:string;productos:T[]}>();
  for (const p of productos) {
    let grupo = grupos.get(p.comercio_id);
    if (!grupo) {
      grupo = {id:p.comercio_id,nombre:p.comercio,zona:p.zona,productos:[]};
      grupos.set(p.comercio_id, grupo);
    }
    grupo.productos.push(p);
  }
  return [...grupos.values()];
}
