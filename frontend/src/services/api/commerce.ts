import { API_URL, obtenerMensajeError } from "./client";

// =========================
// COMERCIOS
// =========================

export interface Comercio {
  id: number;
  nombre: string;
  categoria: string;
  direccion: string;
  zona_id: number | null;
  estado: string;
  disponibilidad_pedidos: string;
  foto_perfil_version?: string | null;
}

export interface ComercioCreate {
  nombre: string;
  categoria: string;
  direccion: string;
  zona_id: number;
}

export async function listarComercios(): Promise<Comercio[]> {
  const response = await fetch(`${API_URL}/comercios`, { cache: "no-store" });

  if (!response.ok) {
    throw new Error("Error al obtener los comercios");
  }

  return response.json();
}

export async function listarMisComercios(): Promise<Comercio[]> {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(`${API_URL}/comercios/mios`, {
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(obtenerMensajeError(error, "Error al obtener tus comercios"));
  }

  return response.json();
}

export async function obtenerComercio(
  id: number
): Promise<Comercio> {
  const response = await fetch(`${API_URL}/comercios/${id}`, {cache:"no-store"});

  if (!response.ok) {
    const error = await response.json();

    throw new Error(
      error.detail || "Error al obtener el comercio"
    );
  }

  return response.json();
}

export async function crearComercio(
  data: ComercioCreate
): Promise<Comercio> {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(`${API_URL}/comercios`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(obtenerMensajeError(error, "Error al crear el comercio"));
  }

  return response.json();
}

export interface DetallesProducto {
  categoria_producto?: string | null;
  presentacion?: string | null;
  descripcion?: string | null;
}

export interface Producto extends DetallesProducto {
  id: number;
  comercio_id: number;
  nombre: string;
  precio: number | string;
  stock: number;
  estado: string;
  foto_version?: string | null;
}

export async function listarProductos(
  comercioId: number
): Promise<Producto[]> {
  const token = localStorage.getItem("access_token");

  const response = await fetch(
    `${API_URL}/comercios/${comercioId}/productos`,
    {
      cache: "no-store",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    const error = await response.json();

    throw new Error(
      error.detail || "Error al obtener los productos"
    );
  }

  return response.json();
}
export interface ProductoCreate extends DetallesProducto {
  nombre: string;
  precio: string | number;
  stock: number;
}

export async function crearProducto(
  comercioId: number,
  data: ProductoCreate
): Promise<Producto> {
  const token = localStorage.getItem("access_token");

  const response = await fetch(
    `${API_URL}/comercios/${comercioId}/productos`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    }
  );

  if (!response.ok) {
    const error = await response.json().catch(()=>null);
    throw new Error(obtenerMensajeError(error,"Error al crear el producto"));
  }

  return response.json();
}

export interface ProductoUpdate extends DetallesProducto {
  stock_esperado: number;
  nombre: string;
  precio: string | number;
  stock: number;
}

export async function actualizarProducto(
  comercioId: number,
  productoId: number,
  data: ProductoUpdate
): Promise<Producto> {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/comercios/${comercioId}/productos/${productoId}`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    }
  );

  if (!response.ok) {
    const error = await response.json().catch(()=>null);
    throw new Error(obtenerMensajeError(error,"Error al actualizar el producto"));
  }

  return response.json();
}

export async function desactivarProducto(
  comercioId: number,
  productoId: number
): Promise<Producto> {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/comercios/${comercioId}/productos/${productoId}/desactivar`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    const error = await response.json();

    throw new Error(
      error.detail || "Error al desactivar el producto"
    );
  }

  return response.json();
}

// =========================
// COMERCIO - DISPONIBILIDAD PEDIDOS
// =========================

export async function actualizarDisponibilidadPedidos(
  comercioId: number,
  disponibilidadPedidos:
    | "RECIBIENDO_PEDIDOS"
    | "PAUSADO"
): Promise<Comercio> {

  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/comercios/${comercioId}/disponibilidad-pedidos`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        disponibilidad_pedidos:
          disponibilidadPedidos,
      }),
    }
  );

  if (!response.ok) {
    const data = await response.json();

    throw new Error(
      data.detail ??
        "No pudimos actualizar la disponibilidad"
    );
  }

  return response.json();
}

export function urlFotoProducto(comercioId:number, productoId:number, version?:string|null):string|null {
  return version ? `${API_URL}/comercios/${comercioId}/productos/${productoId}/foto?v=${encodeURIComponent(version)}` : null;
}
async function cambiarFotoProducto(comercioId:number,productoId:number,archivo?:File):Promise<Producto>{
  const token=localStorage.getItem("access_token");
  if(!token)throw new Error("Iniciá sesión nuevamente.");
  const body=archivo?new FormData():undefined;
  if(archivo)body?.append("archivo",archivo);
  const r=await fetch(`${API_URL}/comercios/${comercioId}/productos/${productoId}/foto`,{
    method:archivo?"PUT":"DELETE",headers:{Authorization:`Bearer ${token}`},body,cache:"no-store",
  });
  if(!r.ok)throw new Error(obtenerMensajeError(await r.json().catch(()=>null),"No pudimos guardar la foto."));
  return r.json();
}
export const subirFotoProducto=(comercioId:number,productoId:number,archivo:File)=>cambiarFotoProducto(comercioId,productoId,archivo);
export const eliminarFotoProducto=(comercioId:number,productoId:number)=>cambiarFotoProducto(comercioId,productoId);


export const urlFotoComercio=(id:number,version?:string|null)=>version?`${API_URL}/comercios/${id}/foto-perfil?v=${encodeURIComponent(version)}`:null;
export async function cambiarFotoComercio(id:number,archivo?:File):Promise<Comercio>{
  const token=localStorage.getItem("access_token");
  if(!token)throw new Error("Iniciá sesión nuevamente.");
  const body=archivo?new FormData():undefined;
  if(archivo)body?.append("archivo",archivo);
  const r=await fetch(`${API_URL}/comercios/${id}/foto-perfil`,{method:archivo?"PUT":"DELETE",headers:{Authorization:`Bearer ${token}`},body,cache:"no-store"});
  if(!r.ok)throw new Error(obtenerMensajeError(await r.json().catch(()=>null),"No pudimos guardar la foto del comercio."));
  return r.json();
}
