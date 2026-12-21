import { API_URL } from "./client";

// =========================
// UNIDADES
// =========================

export interface Unidad {
  id: number;
  consorcio_id: number;
  identificador: string;
  metros_cuadrados: number | null;
}

export interface UnidadCreate {
  identificador: string;
  metros_cuadrados: number | null;
}


// =========================
// CREAR UNIDAD
// =========================

export async function crearUnidad(
  consorcioId: number,
  data: UnidadCreate
): Promise<Unidad> {

  const token = localStorage.getItem(
    "access_token"
  );

  if (!token) {
    throw new Error(
      "Tenés que iniciar sesión"
    );
  }

  const response = await fetch(
    `${API_URL}/consorcios/${consorcioId}/unidades`,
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
      "No pudimos crear la unidad"
    );
  }

  return response.json();
}



// =========================
// LISTAR UNIDADES
// =========================

export async function listarUnidades(
  consorcioId: number
): Promise<Unidad[]> {

  const token = localStorage.getItem(
    "access_token"
  );

  if (!token) {
    throw new Error(
      "Tenés que iniciar sesión"
    );
  }

  const response = await fetch(
    `${API_URL}/consorcios/${consorcioId}/unidades`,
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
      "No pudimos obtener las unidades"
    );
  }

  return response.json();
}
