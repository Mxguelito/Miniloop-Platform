import { API_URL } from "./client";

// =========================
// INGRESOS CONSORCIO
// =========================


export interface Ingreso {
  id: number;
  consorcio_id: number;
  concepto: string;
  monto: number | string;
  fecha: string;
}

export interface IngresoAgrupado {
  tipo: "EXPENSA" | "MANUAL";
  concepto: string;
  monto: number | string;
}

export interface IngresosListado {
  vista: "DETALLADA" | "AGRUPADA";
  total: number | string;
  movimientos: Ingreso[];
  resumen: IngresoAgrupado[];
}


export interface IngresoCreate {
  concepto: string;
  monto: number;
  fecha: string;
}


// =========================
// REGISTRAR INGRESO
// =========================

export async function crearIngreso(
  consorcioId: number,
  data: IngresoCreate
): Promise<Ingreso> {

  const token = localStorage.getItem(
    "access_token"
  );

  if (!token) {
    throw new Error(
      "Tenés que iniciar sesión"
    );
  }

  const response = await fetch(
    `${API_URL}/consorcios/${consorcioId}/ingresos`,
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
      "Error al registrar el ingreso"
    );
  }

  return response.json();
}


// =========================
// LISTAR INGRESOS
// =========================


export async function listarIngresos(
  consorcioId: number
): Promise<IngresosListado> {

  const token = localStorage.getItem(
    "access_token"
  );

  if (!token) {
    throw new Error(
      "Tenés que iniciar sesión"
    );
  }

  const response = await fetch(
    `${API_URL}/consorcios/${consorcioId}/ingresos`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    const error = await response.json();

    throw new Error(
      error.detail || "No se pudieron obtener los ingresos"
    );
  }

  return response.json();
}
