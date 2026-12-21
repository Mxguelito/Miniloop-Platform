import { API_URL } from "./client";
import type { Expensa } from "./fees";

// =========================
// LIQUIDACIONES
// =========================

export interface Liquidacion {
  id: number;
  consorcio_id: number;
  mes: number;
  anio: number;
  total_gastos: number;
  fecha_generacion: string;
  estado: string;
}

export interface LiquidacionCreate {
  mes: number;
  anio: number;
}


// =========================
// GENERAR LIQUIDACIÓN
// =========================

export async function generarLiquidacion(
  consorcioId: number,
  data: LiquidacionCreate
): Promise<Liquidacion> {

  const token = localStorage.getItem(
    "access_token"
  );

  if (!token) {
    throw new Error(
      "Tenés que iniciar sesión"
    );
  }

  const response = await fetch(
    `${API_URL}/consorcios/${consorcioId}/liquidaciones`,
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
      error.detail ||
      "No pudimos generar la liquidación"
    );
  }

  return response.json();
}

// =========================
// LISTAR LIQUIDACIONES
// =========================

export async function listarLiquidaciones(
  consorcioId: number
): Promise<Liquidacion[]> {

  const token = localStorage.getItem(
    "access_token"
  );

  if (!token) {
    throw new Error(
      "Tenés que iniciar sesión"
    );
  }

  const response = await fetch(
    `${API_URL}/consorcios/${consorcioId}/liquidaciones`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    const error = await response.json();

    throw new Error(
      error.detail ||
      "No pudimos obtener las liquidaciones"
    );
  }

  return response.json();
}

export interface LiquidacionDetalle {
  id: number;
  consorcio_id: number;
  mes: number;
  anio: number;
  total_gastos: number;
  fecha_generacion: string;
  estado: string;
  expensas: Expensa[];
}


// =========================
// OBTENER DETALLE LIQUIDACIÓN
// =========================

export async function obtenerDetalleLiquidacion(
  consorcioId: number,
  liquidacionId: number
): Promise<LiquidacionDetalle> {

  const token = localStorage.getItem(
    "access_token"
  );

  if (!token) {
    throw new Error(
      "Tenés que iniciar sesión"
    );
  }

  const response = await fetch(
    `${API_URL}/consorcios/${consorcioId}/liquidaciones/${liquidacionId}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    const error = await response.json();

    throw new Error(
      error.detail ||
      "No pudimos obtener la liquidación"
    );
  }

  return response.json();
}
