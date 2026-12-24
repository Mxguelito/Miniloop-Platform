/** Inventory refresh is separate from order creation; a failed read must never imply a failed purchase. */
export async function refrescarCatalogo<T extends {estado:string}>(
  cargar:()=>Promise<T[]>,
): Promise<{ok:true;productos:T[]}|{ok:false}> {
  try {
    const productos=await cargar();
    return {ok:true,productos:productos.filter(p=>p.estado==="ACTIVO")};
  } catch {
    return {ok:false};
  }
}
