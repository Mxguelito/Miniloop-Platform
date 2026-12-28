import { API_URL, obtenerMensajeError } from "./client";

// =========================
// RECAUDACIÓN MENSUAL
// =========================

export interface RecaudacionMensual {
  mes: number;
  anio: number;

  total_liquidado: string;
  total_recaudado: string;
  total_pendiente: string;

  porcentaje_recaudado: string;

  unidades_totales: number;
  unidades_pagadas: number;
  unidades_pendientes: number;
}


// =========================
// HISTORIAL ECONÓMICO
// =========================

export interface HistorialEconomicoMensual {
  mes: number;
  anio: number;

  ingresos: string;
  gastos: string;
  resultado: string;
}


// =========================
// RESUMEN ECONÓMICO
// =========================

export interface ResumenEconomico {
  total_ingresos: string;
  total_gastos: string;
  saldo: string;

  recaudacion: RecaudacionMensual | null;

  historial: HistorialEconomicoMensual[];
}


export async function obtenerResumenEconomico(
  consorcioId: number,
  mes?: number,
  anio?: number,
  signal?: AbortSignal,
  incluirHistorial = true
): Promise<ResumenEconomico> {

  const token = localStorage.getItem(
    "access_token"
  );

  if (!token) {
    throw new Error(
      "Tenés que iniciar sesión"
    );
  }

  const parametros = new URLSearchParams();

  if (mes !== undefined) {
    parametros.set("mes", String(mes));
  }

  if (anio !== undefined) {
    parametros.set("anio", String(anio));
  }

  if (!incluirHistorial) parametros.set("incluir_historial", "false");

  const query = parametros.toString();

  const url =
    `${API_URL}/consorcios/${consorcioId}/resumen-economico` +
    (query ? `?${query}` : "");

  const response = await fetch(
    url,
    {
      signal,
      cache: "no-store",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    const error = await response.json();

    throw new Error(
      obtenerMensajeError(
        error,
        "No pudimos obtener el resumen económico"
      )
    );
  }

  return response.json();
}

// =========================
// INFORME ECONÓMICO PDF
// =========================

export async function descargarInformeEconomico(
  consorcioId: number,
  mes: number,
  anio: number
): Promise<void> {

  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const parametros = new URLSearchParams({
    mes: String(mes),
    anio: String(anio),
  });

  const response = await fetch(
    `${API_URL}/consorcios/${consorcioId}/resumen-economico/pdf?${parametros}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {

    const error = await response.json().catch(() => null);

    throw new Error(
      obtenerMensajeError(
        error,
        "No pudimos descargar el informe económico"
      )
    );
  }

  const archivo = await response.blob();

  const url = URL.createObjectURL(archivo);

  const enlace = document.createElement("a");

  enlace.href = url;

  enlace.download =
    `informe-economico-${consorcioId}-${anio}-${String(mes).padStart(2, "0")}.pdf`;

  document.body.appendChild(enlace);

  enlace.click();
  enlace.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
