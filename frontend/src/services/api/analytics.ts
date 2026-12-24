import { API_URL, obtenerMensajeError } from "./client";

export interface AnalyticsResumen {
  usuarios_total: number;
  comercios_total: number;
  consorcios_total: number;
  pedidos_total: number;
  comercios_activos: number;
  consorcios_activos: number;
  promedio_pedido: number | null;
}

export async function obtenerAnalyticsResumen(mes?: string, signal?: AbortSignal): Promise<AnalyticsResumen> {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/admin/analytics/resumen${mes ? "?mes=" + encodeURIComponent(mes) : ""}`,
    {
      method: "GET",
      signal, cache: "no-store",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    const data = await response.json().catch(() => null);

    throw new Error(
      obtenerMensajeError(
        data,
        "No pudimos cargar las estadísticas"
      )
    );
  }

  return response.json();
}



// =========================
// ANALYTICS - PEDIDOS POR ESTADO
// =========================

export interface PedidoPorEstado {
  estado: string;
  cantidad: number;
  porcentaje: number;
}

export interface PedidosPorEstadoResponse {
  total: number;
  distribucion: PedidoPorEstado[];
}

export async function obtenerPedidosPorEstado(mes?: string, signal?: AbortSignal):
  Promise<PedidosPorEstadoResponse> {

  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/admin/analytics/pedidos-por-estado${mes ? "?mes=" + encodeURIComponent(mes) : ""}`,
    {
      signal, cache: "no-store",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    throw new Error(
      "No pudimos cargar los pedidos por estado"
    );
  }

  return response.json();
}


// =========================
// ANALYTICS - IMPORTES DE PEDIDOS
// =========================


export interface EstadisticasImportes {
  cantidad: number;
  media: number | null;
  mediana: number | null;
  minimo: number | null;
  maximo: number | null;
  desviacion_estandar: number | null;

  // Medidas de posición
  q1: number | null;
  q3: number | null;

  // Medidas de dispersión
  rango: number | null;
  rango_intercuartilico: number | null;
  coeficiente_variacion: number | null;
}


export async function obtenerEstadisticasImportes(mes?: string, signal?: AbortSignal):
  Promise<EstadisticasImportes> {

  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/admin/analytics/pedidos-importes${mes ? "?mes=" + encodeURIComponent(mes) : ""}`,
    {
      signal, cache: "no-store",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    throw new Error(
      "No pudimos cargar las estadísticas económicas"
    );
  }

  return response.json();
}


// =========================
// ANALYTICS - PEDIDOS POR DÍA
// =========================

export interface PedidoPorDia {
  fecha: string;
  cantidad: number;
}

export interface PedidosPorDiaResponse {
  total: number;
  evolucion: PedidoPorDia[];
}

export async function obtenerPedidosPorDia(mes?: string, signal?: AbortSignal):
  Promise<PedidosPorDiaResponse> {

  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/admin/analytics/pedidos-por-dia${mes ? "?mes=" + encodeURIComponent(mes) : ""}`,
    {
      signal, cache: "no-store",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    throw new Error(
      "No pudimos cargar la evolución de pedidos"
    );
  }

  return response.json();
}


// =========================
// ANALYTICS - BOXPLOT
// =========================

export interface PedidosBoxplot {
  cantidad: number;
  q1: number | null;
  mediana: number | null;
  q3: number | null;
  limite_inferior: number | null;
  limite_superior: number | null;
  bigote_inferior: number | null;
  bigote_superior: number | null;
  atipicos: number[];
}

export async function obtenerPedidosBoxplot(mes?: string, signal?: AbortSignal):
  Promise<PedidosBoxplot> {

  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/admin/analytics/pedidos-boxplot${mes ? "?mes=" + encodeURIComponent(mes) : ""}`,
    {
      signal, cache: "no-store",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    throw new Error(
      "No pudimos cargar el diagrama de caja"
    );
  }

  return response.json();
}



// =========================
// ANALYTICS - FRECUENCIAS
// =========================

export interface IntervaloFrecuencia {
  limite_inferior: number;
  limite_superior: number;
  marca_clase: number;
  frecuencia_absoluta: number;
  frecuencia_relativa: number;
  frecuencia_acumulada: number;
  frecuencia_relativa_acumulada: number;
}

export interface PedidosFrecuencias {
  cantidad: number;
  numero_intervalos: number;
  amplitud: number | null;
  intervalos: IntervaloFrecuencia[];
}

export async function obtenerPedidosFrecuencias(mes?: string, signal?: AbortSignal):
  Promise<PedidosFrecuencias> {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/admin/analytics/pedidos-frecuencias${mes ? "?mes=" + encodeURIComponent(mes) : ""}`,
    {
      signal, cache: "no-store",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    throw new Error(
      "No pudimos cargar la distribución de frecuencias"
    );
  }

  return response.json();
}


// =========================
// ANALITICA DE PRODUCTOS
// =========================

export type ProductoVenta = {
  producto_id: number;
  nombre: string;
  comercio_id: number;
  comercio: string;
  stock_actual: number;
  unidades: number;
  importe: number;
  cantidad_pedidos: number;
};

export type ParetoUnidades = ProductoVenta & {
  frecuencia_absoluta: number;
  frecuencia_relativa: number;
  frecuencia_acumulada: number;
  porcentaje_acumulado: number;
};

export type ParetoImportes = {
  producto_id: number;
  nombre: string;
  comercio: string;
  unidades: number;
  importe: number;
  importe_acumulado: number;
  frecuencia_relativa: number;
  porcentaje_acumulado: number;
};

export type ProductosVentas = {
  pedidos_entregados: number;
  total_productos: number;
  total_unidades: number;
  total_importe: number;

  promedio_unidades_por_producto: number | null;

  productos_modales: ProductoVenta[];

  cantidad_productos_prioritarios: number;
  porcentaje_productos_prioritarios: number;
  concentracion_prioritaria: number;

  productos_prioritarios: ParetoUnidades[];

  pareto_unidades: ParetoUnidades[];
  pareto_importes: ParetoImportes[];
};


// =========================
// ANALYTICS - VENTAS POR PRODUCTO
// =========================

export async function obtenerProductosVentas(mes?: string, signal?: AbortSignal):
  Promise<ProductosVentas> {

  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/admin/analytics/productos-ventas${mes ? "?mes=" + encodeURIComponent(mes) : ""}`,
    {
      method: "GET",
      signal, cache: "no-store",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    const data = await response.json().catch(() => null);

    throw new Error(
      obtenerMensajeError(
        data,
        "No pudimos cargar las ventas por producto"
      )
    );
  }

  return response.json();
}
