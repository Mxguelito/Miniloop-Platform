import { API_URL } from "./client";

// =========================
// EXPENSAS
// =========================

export interface Expensa {
  id: number;

  liquidacion_id: number | null;

  unidad_id: number;
  unidad_identificador: string;



  mes: number | null;
  anio: number | null;

  monto: number;
  estado: string;

  fecha_pago: string | null;
  capital_pagado?: string | number | null;
  capital_pendiente?: string | number | null;
  fecha_vencimiento?: string | null;
}


// =========================
// COMPROBANTE DE PAGO
// =========================

export interface ComprobantePago {
  comprobante_id: string;

  expensa_id: number;

  consorcio_id: number;
  consorcio_nombre: string;

  unidad_id: number;
  unidad_identificador: string;

  mes: number;
  anio: number;

  monto: number;

  fecha_pago: string;

  estado: string;
}

// =========================
// CREAR EXPENSA
// =========================

export interface ExpensaCreate {
  unidad_id: number;
  mes: number;
  anio: number;
  monto: number;
}


export async function crearExpensa(
  consorcioId: number,
  data: ExpensaCreate
): Promise<Expensa> {

  const token = localStorage.getItem(
    "access_token"
  );

  if (!token) {
    throw new Error(
      "Tenés que iniciar sesión"
    );
  }

  const response = await fetch(
    `${API_URL}/consorcios/${consorcioId}/expensas`,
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
      "No pudimos crear la expensa"
    );
  }

  return response.json();
}

// =========================
// LISTAR MIS EXPENSAS
// =========================

export async function listarMisExpensas(
  consorcioId: number
): Promise<Expensa[]> {

  const response = await fetch(
    `${API_URL}/consorcios/${consorcioId}/expensas/mias`,
    {
      headers: {
        Authorization: `Bearer ${localStorage.getItem(
          "access_token"
        )}`,
      },
    }
  );

  if (!response.ok) {

    const error = await response.json();

    throw new Error(
      error.detail ||
      "No se pudieron cargar tus expensas"
    );
  }

  return response.json();
}

// =========================
// LISTAR EXPENSAS POR PERÍODO
// =========================

export async function listarExpensas(
  consorcioId: number,
  mes: number,
  anio: number
): Promise<Expensa[]> {

  const token = localStorage.getItem(
    "access_token"
  );

  if (!token) {
    throw new Error(
      "Tenés que iniciar sesión"
    );
  }

  const response = await fetch(
    `${API_URL}/consorcios/${consorcioId}/expensas?mes=${mes}&anio=${anio}`,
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
      "No pudimos obtener las expensas"
    );
  }

  return response.json();
}
// =========================
// REGISTRAR PAGO DE EXPENSA
// =========================

export async function pagarExpensa(
  consorcioId: number,
  expensaId: number
): Promise<Expensa> {

  const token = localStorage.getItem(
    "access_token"
  );

  if (!token) {
    throw new Error(
      "Tenés que iniciar sesión"
    );
  }

  const response = await fetch(
    `${API_URL}/consorcios/${consorcioId}/expensas/${expensaId}/pagar`,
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
      error.detail ||
      "No pudimos registrar el pago"
    );
  }

  return response.json();
}

// =========================
// OBTENER COMPROBANTE DE PAGO
// =========================

export async function obtenerComprobantePago(
  consorcioId: number,
  expensaId: number
): Promise<ComprobantePago> {

  const token = localStorage.getItem(
    "access_token"
  );

  if (!token) {
    throw new Error(
      "Tenés que iniciar sesión"
    );
  }

  const response = await fetch(
    `${API_URL}/consorcios/${consorcioId}/expensas/${expensaId}/comprobante`,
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
      "No pudimos obtener el comprobante"
    );
  }

  return response.json();
}

// =========================
// DESCARGAR COMPROBANTE PDF
// =========================

export async function descargarComprobantePagoPdf(
  consorcioId: number,
  expensaId: number
): Promise<void> {

  const token = localStorage.getItem(
    "access_token"
  );

  if (!token) {
    throw new Error(
      "Tenés que iniciar sesión"
    );
  }

  const response = await fetch(
    `${API_URL}/consorcios/${consorcioId}/expensas/${expensaId}/comprobante/pdf`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {

    let mensaje =
      "No pudimos descargar el comprobante";

    try {
      const error = await response.json();

      mensaje =
        error.detail || mensaje;

    } catch {
      // La respuesta no era JSON
    }

    throw new Error(mensaje);
  }

  const blob = await response.blob();

  const url =
    window.URL.createObjectURL(blob);

  const enlace =
    document.createElement("a");

  enlace.href = url;

  enlace.download =
    `comprobante-expensa-${expensaId}.pdf`;

  document.body.appendChild(enlace);

  enlace.click();

  enlace.remove();

  window.URL.revokeObjectURL(url);
}
