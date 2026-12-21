import { API_URL, obtenerMensajeError } from "./client";

// =========================
// GASTOS CONSORCIO
// =========================

export interface Gasto {
  id: number;
  consorcio_id: number;
  concepto: string;
  monto: number;
  fecha: string;
  tiene_comprobante: boolean;
}

export interface GastoCreate {
  concepto: string;
  monto: number;
  fecha: string;
}


// =========================
// REGISTRAR GASTO
// =========================

export async function crearGasto(
  consorcioId: number,
  data: GastoCreate
): Promise<Gasto> {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/consorcios/${consorcioId}/gastos`,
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
      error.detail || "Error al registrar el gasto"
    );
  }

  return response.json();
}


// =========================
// GASTOS
// =========================

export async function listarGastos(
  consorcioId: number
): Promise<Gasto[]> {

  const token = localStorage.getItem(
    "access_token"
  );

  const response = await fetch(
    `${API_URL}/consorcios/${consorcioId}/gastos`,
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
      "No pudimos obtener los gastos"
    );
  }

  return response.json();
}

// =========================
// COMPROBANTES DE GASTOS
// =========================

export interface ComprobanteGasto {
  id: number;
  gasto_id: number;
  nombre_archivo: string;
  tipo_contenido: string;
  mensaje: string;
}

// =========================
// ADJUNTAR COMPROBANTE
// =========================

export async function adjuntarComprobanteGasto(
  consorcioId: number,
  gastoId: number,
  archivo: File
): Promise<ComprobanteGasto> {

  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const formData = new FormData();

  formData.append("archivo", archivo);

  const response = await fetch(
    `${API_URL}/consorcios/${consorcioId}/gastos/${gastoId}/comprobante`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    }
  );

  if (!response.ok) {

    const error = await response.json().catch(() => null);

    throw new Error(
      obtenerMensajeError(
        error,
        "Error al adjuntar el comprobante"
      )
    );
  }

  return response.json();
}

// =========================
// DESCARGAR COMPROBANTE
// =========================

export async function descargarComprobanteGasto(
  consorcioId: number,
  gastoId: number
): Promise<void> {

  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/consorcios/${consorcioId}/gastos/${gastoId}/comprobante`,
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
        "Error al descargar el comprobante"
      )
    );
  }

  const archivo = await response.blob();

  const extensiones: Record<string, string> = {
    "application/pdf": "pdf",
    "image/jpeg": "jpg",
    "image/png": "png",
  };

  const extension = extensiones[archivo.type] || "bin";

  const url = URL.createObjectURL(archivo);

  const enlace = document.createElement("a");

  enlace.href = url;
  enlace.download = `comprobante-gasto-${gastoId}.${extension}`;

  document.body.appendChild(enlace);

  enlace.click();
  enlace.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
