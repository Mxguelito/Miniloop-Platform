import { API_URL } from "./client";

// =========================
// CONSORCIOS
// =========================


export interface Consorcio {
  id: number;
  nombre: string;
  direccion: string;
  estado: string;
  rol?: string | null;
  suscripcion_vigente?: boolean | null;
}


export interface ConsorcioCreate {
  nombre: string;
  direccion: string;
  plan_codigo?: string;
  zona_id?: number | null;
}


// =========================
// CREAR CONSORCIO
// =========================

export async function crearConsorcio(
  data: ConsorcioCreate
): Promise<Consorcio> {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/consorcios`,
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
      error.detail || "Error al crear el consorcio"
    );
  }

  return response.json();
}

// =========================
// LISTAR MIS CONSORCIOS
// =========================

export async function listarMisConsorcios(): Promise<Consorcio[]> {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/consorcios/mios`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    const error = await response.json();

    throw new Error(
      error.detail || "Error al cargar tus consorcios"
    );
  }

  return response.json();
}

// =========================
// OBTENER CONSORCIO
// =========================

export async function obtenerConsorcio(
  id: number
): Promise<Consorcio> {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/consorcios/${id}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    const error = await response.json();

    throw new Error(
      error.detail || "Error al cargar el consorcio"
    );
  }

  return response.json();
}

// =========================
// INVITACIONES CONSORCIO
// =========================

export interface InvitacionConsorcio {
  id: number;
  consorcio_id: number;
  creada_por: number;
  codigo: string;
  estado: string;
  fecha_creacion: string;
}


// =========================
// GENERAR INVITACIÓN
// =========================

export async function generarInvitacionConsorcio(
  consorcioId: number
): Promise<InvitacionConsorcio> {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/consorcios/${consorcioId}/invitaciones`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    const error = await response.json();

    throw new Error(
      error.detail || "Error al generar la invitación"
    );
  }

  return response.json();
}

// =========================
// UNIRSE A CONSORCIO
// =========================

export async function unirseAConsorcio(
  codigo: string
): Promise<Consorcio> {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/consorcios/unirse`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        codigo,
      }),
    }
  );

  if (!response.ok) {
    const error = await response.json();

    throw new Error(
      error.detail || "No se pudo usar la invitación"
    );
  }

  return response.json();
}

// =========================
// MIEMBROS CONSORCIO
// =========================

export interface MiembroConsorcio {
  avatar?: string | null;
  id: number;
  nombre: string;
  email: string;
  rol: string;
  unidad_id: number | null;
}


// =========================
// LISTAR MIEMBROS
// =========================

export async function listarMiembrosConsorcio(
  consorcioId: number
): Promise<MiembroConsorcio[]> {

  const token = localStorage.getItem(
    "access_token"
  );

  if (!token) {
    throw new Error(
      "Tenés que iniciar sesión"
    );
  }

  const response = await fetch(
    `${API_URL}/consorcios/${consorcioId}/miembros`,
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
      "Error al cargar los miembros"
    );
  }

  return response.json();
}


// =========================
// ASIGNAR UNIDAD A MIEMBRO
// =========================

export async function asignarUnidadMiembro(
  consorcioId: number,
  usuarioId: number,
  unidadId: number
) {

  const token = localStorage.getItem(
    "access_token"
  );

  if (!token) {
    throw new Error(
      "Tenés que iniciar sesión"
    );
  }

  const response = await fetch(
    `${API_URL}/consorcios/${consorcioId}/miembros/${usuarioId}/unidad?unidad_id=${unidadId}`,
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
      "No pudimos asignar la unidad"
    );
  }

  return response.json();
}




export type CategoriaComunicado = 'GENERAL' | 'MANTENIMIENTO' | 'ASAMBLEA' | 'SEGURIDAD' | 'EXPENSAS';

export interface Comunicado {
  categoria?: CategoriaComunicado;
  importante?: boolean;
  id: number;
  consorcio_id: number;
  autor_id: number;
  titulo: string;
  mensaje: string;
  fecha_creacion: string;
}

export interface ComunicadoCreate {
  categoria?: CategoriaComunicado;
  importante?: boolean;
  titulo: string;
  mensaje: string;
}

// =========================
// LISTAR COMUNICADOS
// =========================

export async function listarComunicados(
  consorcioId: number
): Promise<Comunicado[]> {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/consorcios/${consorcioId}/comunicados`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    const error = await response.json();

    throw new Error(
      error.detail || "Error al cargar los comunicados"
    );
  }

  return response.json();
}


// =========================
// PUBLICAR COMUNICADO
// =========================

export async function crearComunicado(
  consorcioId: number,
  data: ComunicadoCreate
): Promise<Comunicado> {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/consorcios/${consorcioId}/comunicados`,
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
      error.detail || "Error al publicar el comunicado"
    );
  }

  return response.json();
}



async function requestLecturas(consorcioId: number, suffix: string, method: string) {
  const token = localStorage.getItem("access_token");
  if (!token) throw new Error("Tenés que iniciar sesión");
  const response = await fetch(`${API_URL}/consorcios/${consorcioId}/comunicados/${suffix}`, { method, cache: "no-store", headers: { Authorization: `Bearer ${token}` } });
  if (!response.ok) throw new Error("No pudimos actualizar las lecturas.");
  return response.json();
}
export async function listarLecturasComunicados(id: number): Promise<number[]> { return requestLecturas(id, "lecturas", "GET"); }
export async function confirmarLecturaComunicado(id: number, comunicado: number): Promise<void> { await requestLecturas(id, `${comunicado}/lectura`, "PUT"); }

export async function gestionarComunicado(consorcioId: number, comunicadoId: number, data?: {titulo: string; mensaje: string; categoria: CategoriaComunicado; importante: boolean}): Promise<Comunicado | null> {
  const token = localStorage.getItem("access_token");
  if (!token) throw new Error("Tenés que iniciar sesión");
  const response = await fetch(`${API_URL}/consorcios/${consorcioId}/comunicados/${comunicadoId}`, {
    method: data ? "PUT" : "DELETE", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: data ? JSON.stringify(data) : undefined
  });
  if (!response.ok) throw new Error("No pudimos gestionar el comunicado.");
  return data ? response.json() : null;
}

export async function listarEstadisticasComunicados(id: number): Promise<Record<string, number>> { return requestLecturas(id, "estadisticas", "GET"); }
