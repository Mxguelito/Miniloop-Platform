import { API_URL } from "./client";

// =========================
// PEDIDOS
// =========================

export interface PedidoItemCreate {
  producto_id: number;
  cantidad: number;
  precio_unitario?: string;
}

export interface PedidoCreate {
  operacion_id?: string;
  items: PedidoItemCreate[];
  tipo_entrega: "RETIRO" | "DELIVERY";
destino: string | null;
  costo_delivery_esperado?: string;
  zona_destino_id?: number;
}


// =========================
// DATOS RELACIONADOS
// =========================

export interface UsuarioPedido {
  id: number;
  nombre: string;
}

export interface ComercioPedido {
  id: number;
  nombre: string;
}

export interface ProductoPedido {
  id: number;
  nombre: string;
}


// =========================
// ITEM DEL PEDIDO
// =========================

export interface PedidoItem {
  id: number;
  producto_id: number;
  cantidad: number;
  precio_unitario: number;
  subtotal: number;
  producto: ProductoPedido;
}


// =========================
// PEDIDO
// =========================

export interface Pedido {
  id: number;

  usuario_id: number;
  comercio_id: number;

  usuario: UsuarioPedido;
  comercio: ComercioPedido;

  estado: string;
  tipo_entrega: string;
  entrega_id: number | null;
  total: number;
  fecha_creacion: string;
}


// =========================
// DETALLE DEL PEDIDO
// =========================

export interface PedidoDetalle extends Pedido {
  items: PedidoItem[];
  estado_entrega?: string | null;
  costo_envio?: number | string | null;
}


export interface PedidoEstadoUpdate {
  estado: string;
}


// =========================
// CREAR PEDIDO
// =========================

export async function crearPedido(
  comercioId: number,
  data: PedidoCreate
): Promise<Pedido> {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/comercios/${comercioId}/pedidos`,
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
      error.detail || "Error al crear el pedido"
    );
  }

  return response.json();
}


// =========================
// CLIENTE - MIS PEDIDOS
// =========================

export async function listarMisPedidos(): Promise<Pedido[]> {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/pedidos/mios`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    const error = await response.json();

    throw new Error(
      error.detail || "Error al obtener tus pedidos"
    );
  }

  return response.json();
}


// =========================
// COMERCIO - PEDIDOS RECIBIDOS
// =========================

export async function listarPedidosComercio(
  comercioId: number
): Promise<Pedido[]> {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/comercios/${comercioId}/pedidos`,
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
      error.detail || "Error al obtener los pedidos"
    );
  }

  return response.json();
}


// =========================
// COMERCIO - CAMBIAR ESTADO
// =========================

export async function cambiarEstadoPedido(
  pedidoId: number,
  estado: string
): Promise<Pedido> {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/pedidos/${pedidoId}/estado`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        estado,
      }),
    }
  );

  if (!response.ok) {
    const error = await response.json();

    throw new Error(
      error.detail ||
      "Error al cambiar el estado del pedido"
    );
  }

  return response.json();
}


// =========================
// CLIENTE - CANCELAR PEDIDO
// =========================

export async function cancelarPedido(
  pedidoId: number
): Promise<Pedido> {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/pedidos/${pedidoId}/cancelar`,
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
      error.detail || "Error al cancelar el pedido"
    );
  }

  return response.json();
}


// =========================
// CLIENTE - DETALLE PEDIDO
// =========================

export async function obtenerPedido(
  pedidoId: number, signal?: AbortSignal
): Promise<PedidoDetalle> {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/pedidos/${pedidoId}`,
    {
      signal, cache: "no-store",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    const error = await response.json();

    throw new Error(
      error.detail || "Error al obtener el pedido"
    );
  }

  return response.json();
}


// =========================
// COMERCIO - DETALLE PEDIDO
// =========================

export async function obtenerPedidoComercio(
  comercioId: number,
  pedidoId: number
): Promise<PedidoDetalle> {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/comercios/${comercioId}/pedidos/${pedidoId}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    const error = await response.json();

    throw new Error(
      error.detail || "Error al obtener el pedido"
    );
  }

  return response.json();
}


export interface ResumenLogrosCompras {
  compras_entregadas:number;
  comercios_distintos:number;
  retiros:number;
  delivery:number;
}

export async function obtenerMisLogrosCompras(signal?:AbortSignal):Promise<ResumenLogrosCompras>{
  const token=localStorage.getItem("access_token");
  if(!token)throw new Error("Tenés que iniciar sesión");
  const response=await fetch(`${API_URL}/pedidos/mios/logros`,{
    signal,cache:"no-store",headers:{Authorization:`Bearer ${token}`}
  });
  if(!response.ok)throw new Error("No pudimos consultar tus logros de compras.");
  return response.json();
}
