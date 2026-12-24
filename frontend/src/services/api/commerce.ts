import { API_URL } from "./client";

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
}

export interface ComercioCreate {
  nombre: string;
  categoria: string;
  direccion: string;
  zona_id: number;
}

export async function listarComercios(): Promise<Comercio[]> {
  const response = await fetch(`${API_URL}/comercios`);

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
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const error = await response.json();

    throw new Error(
      error.detail || "Error al obtener tus comercios"
    );
  }

  return response.json();
}

export async function obtenerComercio(
  id: number
): Promise<Comercio> {
  const response = await fetch(`${API_URL}/comercios/${id}`);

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
    const error = await response.json();

    throw new Error(
      error.detail || "Error al crear el comercio"
    );
  }

  return response.json();
}

export interface Producto {
  id: number;
  comercio_id: number;
  nombre: string;
  precio: number;
  stock: number;
  estado: string;
}

export async function listarProductos(
  comercioId: number
): Promise<Producto[]> {
  const token = localStorage.getItem("access_token");

  const response = await fetch(
    `${API_URL}/comercios/${comercioId}/productos`,
    {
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
export interface ProductoCreate {
  nombre: string;
  precio: number;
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
    const error = await response.json();

    throw new Error(
      error.detail || "Error al crear el producto"
    );
  }

  return response.json();
}

export interface ProductoUpdate {
  stock_esperado: number;
  nombre: string;
  precio: number;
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
    const error = await response.json();

    throw new Error(
      error.detail || "Error al actualizar el producto"
    );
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
