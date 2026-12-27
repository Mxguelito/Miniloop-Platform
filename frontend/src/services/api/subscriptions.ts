import { API_URL, obtenerMensajeError } from "./client";

// =========================
// PLANES COMERCIALES
// =========================

export interface Plan {
  id: number;
  codigo: string;
  nombre: string;
  precio_mensual: string;
  moneda: string;
  limite_unidades: number;
  activo: boolean;
}

export async function listarPlanes(): Promise<Plan[]> {
  const response = await fetch(`${API_URL}/planes`);

  if (!response.ok) {
    const error = await response.json().catch(() => null);

    throw new Error(
      obtenerMensajeError(
        error,
        "No se pudieron obtener los planes"
      )
    );
  }

  return response.json();
}

export async function obtenerPlan(
  codigo: string
): Promise<Plan> {
  const response = await fetch(
    `${API_URL}/planes/${encodeURIComponent(codigo)}`
  );

  if (!response.ok) {
    const error = await response.json().catch(() => null);

    throw new Error(
      obtenerMensajeError(
        error,
        "No se pudo obtener el plan"
      )
    );
  }

  return response.json();
}




// =========================
// SUSCRIPCIONES
// =========================

export interface CheckoutSuscripcion {
  url_checkout: string;
}

export async function iniciarCheckoutSuscripcion(
  consorcioId: number
): Promise<CheckoutSuscripcion> {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/consorcios/${consorcioId}/suscripcion/checkout`,
    {
      method: "POST",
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
        "No se pudo iniciar la contratación"
      )
    );
  }

  return response.json();
}



// =========================
// CONSULTAR SUSCRIPCION
// =========================

export interface Suscripcion {
  id: number;
  consorcio_id: number;
  plan_id: number;
  plan_nombre: string;
  estado: string;
  precio_contratado: string;
  moneda: string;
  limite_unidades: number;
  fecha_creacion: string;
  fecha_inicio: string | null;
  fecha_vencimiento: string | null;
  vigente: boolean;
  renovacion_automatica: boolean;
  contratacion_disponible?: boolean;
  simulacion_disponible?: boolean;
}

export async function obtenerSuscripcion(
  consorcioId: number
): Promise<Suscripcion> {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/consorcios/${consorcioId}/suscripcion`,
    {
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
        "Error al consultar la suscripción"
      )
    );
  }

  return response.json();
}

// =========================
// HISTORIAL DE COBROS
// =========================

export interface CobroSuscripcion {
  id: number;
  monto: string;
  moneda: string;
  fecha_aprobacion: string;
}

export async function listarCobrosSuscripcion(
  consorcioId: number
): Promise<CobroSuscripcion[]> {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/consorcios/${consorcioId}/suscripcion/cobros`,
    {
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
        "Error al consultar el historial de cobros"
      )
    );
  }

  return response.json();
}

// =========================
// CANCELAR RENOVACION AUTOMATICA
// =========================

export interface CancelarRenovacionResponse {
  suscripcion_id: number;
  estado: string;
  renovacion_automatica: boolean;
  fecha_vencimiento: string | null;
}

export async function cancelarRenovacionSuscripcion(
  consorcioId: number
): Promise<CancelarRenovacionResponse> {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/consorcios/${consorcioId}/suscripcion/cancelar-renovacion`,
    {
      method: "POST",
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
        "No se pudo cancelar la renovación automática."
      )
    );
  }

  return response.json();
}










export async function verificarPagoSuscripcion(
  consorcioId: number
): Promise<{ verificado: boolean }> {
  const token = localStorage.getItem("access_token");
  if (!token) throw new Error("Tenés que iniciar sesión");
  const response = await fetch(
    `${API_URL}/consorcios/${consorcioId}/suscripcion/verificar-pago`,
    { method: "POST", headers: { Authorization: `Bearer ${token}` } }
  );
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(obtenerMensajeError(error, "No se pudo verificar el pago."));
  }
  return response.json();
}


export async function simularPagoSuscripcion(consorcioId: number): Promise<Suscripcion> {
  const token = localStorage.getItem("access_token");
  if (!token) throw new Error("Tenés que iniciar sesión");
  const response = await fetch(
    `${API_URL}/consorcios/${consorcioId}/suscripcion/simular-pago`,
    { method: "POST", headers: { Authorization: `Bearer ${token}` } }
  );
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(obtenerMensajeError(error, "No se pudo simular el pago."));
  }
  return response.json();
}
