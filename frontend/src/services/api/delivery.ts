import { API_URL, obtenerMensajeError } from "./client";

// =========================
// DELIVERY - REPARTIDOR
// =========================

export interface Repartidor {
  id: number;
  usuario_id: number;
  zona_id: number;
  transporte: string;
  disponibilidad: string;
  estado: string;
}

// =========================
// ESTADÍSTICAS REPARTIDOR
// =========================

export interface EstadisticasRepartidor {
  entregas_completadas: number;
  ganancia_total: number;
  calificacion_promedio: number | null;
  cantidad_calificaciones: number;
  bono_pendiente: number;
}

// =========================
// GANANCIA REPARTIDOR
// =========================

export interface GananciaRepartidor {
  id: number;
  entrega_id: number;
  repartidor_id: number;
  monto: number;
  fecha_creacion: string;
}

// =========================
// INCIDENCIA DELIVERY ADMIN
// =========================

export interface IncidenciaEntrega {
  id: number;
  entrega_id: number;
  usuario_id: number;
  tipo: string;
  descripcion: string | null;
  estado: string;
  resolucion: string | null;
  fecha_creacion: string;
  fecha_resolucion: string | null;
  resuelto_por_id: number | null;
  nota_resolucion: string | null;
}


// =========================
// CALIFICACIÓN REPARTIDOR
// =========================

export interface CalificacionRepartidorCreate {
  puntuacion: number;
  comentario?: string | null;
}

export interface CalificacionRepartidor {
  id: number;
  entrega_id: number;
  repartidor_id: number;
  usuario_id: number;
  puntuacion: number;
  comentario: string | null;
  fecha_creacion: string;
}


// =========================
// OBTENER MI PERFIL DELIVERY
// =========================

export async function obtenerMiPerfilRepartidor(signal?:AbortSignal): Promise<Repartidor | null> {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/repartidores/me`,
    {
      signal,cache:"no-store",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  // El usuario todavía no activó Delivery
  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
  const data = await response.json();

  throw new Error(
    obtenerMensajeError(
      data,
      "No pudimos cargar tu perfil Delivery"
    )
  );
}

  return response.json();
}

// =========================
// DELIVERY - ZONAS
// =========================

export interface Zona {
  id: number;
  nombre: string;
  estado: string;
}

export interface EntregaDisponible {
  id: number;
  pedido_id: number;
  comercio_nombre: string;
  comercio_direccion: string;
  zona_id: number;
  estado: string;
  costo_delivery: number;
  ganancia_repartidor: number;
  cantidad_liberaciones: number;
  fecha_creacion: string;
}

export interface EntregaActiva {
  id: number;
  pedido_id: number;
  comercio_nombre: string;
  comercio_direccion: string;
  repartidor_id: number | null;
  zona_id: number;
  estado: string;
  destino: string;
  pedido_estado?:string|null;
  fecha_llegada_cliente?:string|null;
  costo_delivery: number;
  ganancia_repartidor: number;
  cantidad_liberaciones: number;
  fecha_creacion: string;
}


// =========================
// LISTAR ZONAS ACTIVAS
// =========================

export async function listarZonas(): Promise<Zona[]> {
  const response = await fetch(`${API_URL}/zonas`,{cache:"no-store"});

  if (!response.ok) {
    const error = await response.json();

    throw new Error(
      error.detail || "No pudimos cargar las zonas"
    );
  }

  return response.json();
}


// =========================
// ACTIVAR PERFIL REPARTIDOR
// =========================

export interface ActivarRepartidorData {
  zona_id: number;
  transporte: string;
}


export async function activarRepartidor(
  data: ActivarRepartidorData
): Promise<Repartidor> {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/repartidores/activar`,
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
      error.detail || "No pudimos activar Delivery"
    );
  }

  return response.json();
}

// =========================
// DELIVERY - INICIAR JORNADA
// =========================

export async function iniciarJornadaDelivery(): Promise<Repartidor> {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/repartidores/jornada/iniciar`,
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
      error.detail || "No pudimos iniciar la jornada"
    );
  }

  return response.json();
}


// =========================
// DELIVERY - TERMINAR JORNADA
// =========================

export async function terminarJornadaDelivery(): Promise<Repartidor> {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/repartidores/jornada/terminar`,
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
      error.detail || "No pudimos terminar la jornada"
    );
  }

  return response.json();
}

export async function listarEntregasDisponibles(signal?: AbortSignal):
  Promise<EntregaDisponible[]> {

  const token = localStorage.getItem("access_token");

  const response = await fetch(
    `${API_URL}/entregas/disponibles`,
    {
      signal, cache: "no-store",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    const data = await response.json();

    throw new Error(
      data.detail ??
        "No pudimos cargar las entregas disponibles"
    );
  }

  return response.json();
}

export async function aceptarEntrega(
  entregaId: number
): Promise<EntregaActiva> {

  const token = localStorage.getItem("access_token");

  const response = await fetch(
    `${API_URL}/entregas/${entregaId}/aceptar`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    const data = await response.json();

    throw new Error(
      data.detail ??
        "No pudimos aceptar la entrega"
    );
  }

  return response.json();
}

// =========================
// DELIVERY - ENTREGA ACTIVA
// =========================

export async function obtenerEntregaActiva(signal?:AbortSignal):
  Promise<EntregaActiva | null> {

  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/entregas/activa`,
    {
      signal,cache:"no-store",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    const data = await response.json();

    throw new Error(
      data.detail ??
        "No pudimos cargar tu entrega activa"
    );
  }

  return response.json();
}

export async function obtenerEntregaPorId(
  entregaId: number
): Promise<EntregaActiva> {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/entregas/${entregaId}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    const data = await response.json();

    throw new Error(
      data.detail ??
        "No pudimos obtener la entrega"
    );
  }

  return response.json();
}

// =========================
// DELIVERY - LLEGAR AL COMERCIO
// =========================

export async function llegarAlComercio(
  entregaId: number
): Promise<EntregaActiva> {

  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/entregas/${entregaId}/llegar-comercio`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    const data = await response.json();

    throw new Error(
      data.detail ??
        "No pudimos registrar la llegada al comercio"
    );
  }

  return response.json();
}

// =========================
// DELIVERY - CÓDIGO DE LLEGADA
// =========================

export interface CodigoLlegadaResponse {
  entrega_id: number;
  codigo_llegada: string;
}

export async function obtenerCodigoLlegada(
  entregaId: number
): Promise<CodigoLlegadaResponse> {

  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/entregas/${entregaId}/codigo-llegada`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    const data = await response.json();

    throw new Error(
      data.detail ??
        "No pudimos obtener el código de llegada"
    );
  }

  return response.json();
}

// =========================
// DELIVERY - COMERCIO CONFIRMAR LLEGADA
// =========================

export async function confirmarLlegadaComercio(
  entregaId: number,
  codigo: string
): Promise<EntregaActiva> {

  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/entregas/${entregaId}/confirmar-llegada`,
    {
      method: "PATCH",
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
    const data = await response.json();

    throw new Error(
      data.detail ??
        "No pudimos confirmar la llegada del repartidor"
    );
  }

  return response.json();
}

// =========================
// DELIVERY - CÓDIGO DE RETIRO
// =========================

export interface CodigoRetiroResponse {
  entrega_id: number;
  codigo_retiro: string;
}

export async function obtenerCodigoRetiro(
  entregaId: number
): Promise<CodigoRetiroResponse> {

  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/entregas/${entregaId}/codigo-retiro`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    const data = await response.json();

    throw new Error(
      data.detail ??
        "No pudimos obtener el código de retiro"
    );
  }

  return response.json();
}


// =========================
// DELIVERY - COMERCIO CONFIRMAR RETIRO
// =========================

export async function confirmarRetiroComercio(
  entregaId: number,
  codigo: string
): Promise<EntregaActiva> {

  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/entregas/${entregaId}/confirmar-retiro`,
    {
      method: "PATCH",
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
    const data = await response.json();

    throw new Error(
      data.detail ??
        "No pudimos confirmar el retiro del pedido"
    );
  }

  return response.json();
}


// =========================
// DELIVERY - INICIAR CAMINO
// =========================

export async function iniciarCaminoEntrega(
  entregaId: number
): Promise<EntregaActiva> {

  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/entregas/${entregaId}/iniciar-camino`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    const data = await response.json();

    throw new Error(
      data.detail ??
        "No pudimos iniciar el camino al cliente"
    );
  }

  return response.json();
}

// =========================
// DELIVERY - LLEGAR AL CLIENTE
// =========================

export async function llegarAlCliente(
  entregaId: number
): Promise<EntregaActiva> {

  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/entregas/${entregaId}/llegar-cliente`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    const data = await response.json();

    throw new Error(
      data.detail ??
        "No pudimos registrar la llegada al cliente"
    );
  }

  return response.json();
}

// =========================
// DELIVERY - CÓDIGO FINAL
// =========================

export interface CodigoFinalResponse {
  entrega_id: number;
  codigo_final: string;
}

export async function obtenerCodigoFinal(
  entregaId: number
): Promise<CodigoFinalResponse> {

  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/entregas/${entregaId}/codigo-final`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    const data = await response.json();

    throw new Error(
      data.detail ??
        "No pudimos obtener el código final"
    );
  }

  return response.json();
}


// =========================
// DELIVERY - CONFIRMAR CÓDIGO FINAL
// =========================

export async function confirmarCodigoFinal(
  entregaId: number,
  codigo: string
): Promise<EntregaActiva> {

  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/entregas/${entregaId}/confirmar-final`,
    {
      method: "PATCH",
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
    const data = await response.json();

    throw new Error(
      data.detail ??
        "No pudimos confirmar el código final"
    );
  }

  return response.json();
}


// =========================
// DELIVERY - LIBERAR ENTREGA
// =========================

export async function liberarEntrega(
  entregaId: number,
  motivo: string
): Promise<EntregaActiva> {

  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/entregas/${entregaId}/liberar`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        motivo,
      }),
    }
  );

  if (!response.ok) {
    const data = await response.json();

    throw new Error(
      data.detail ??
        "No pudimos liberar la entrega"
    );
  }

  return response.json();
}

// =========================
// DELIVERY - EXTENDER LLEGADA
// =========================

export async function extenderLlegadaEntrega(
  entregaId: number
): Promise<EntregaActiva> {

  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/entregas/${entregaId}/extender-llegada`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    const data = await response.json();

    throw new Error(
      data.detail ??
        "No pudimos extender el tiempo de llegada"
    );
  }

  return response.json();
}


// =========================
// DELIVERY - CREAR INCIDENCIA
// =========================

export async function crearIncidenciaEntrega(
  entregaId: number,
  tipo: string,
  descripcion: string
) {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/entregas/${entregaId}/incidencias`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        tipo,
        descripcion,
      }),
    }
  );

  if (!response.ok) {
    const data = await response.json();

    throw new Error(
      data.detail ??
        "No pudimos registrar la incidencia"
    );
  }

  return response.json();
}


// =========================
// DELIVERY - INICIAR DEVOLUCIÓN
// =========================

export async function iniciarDevolucionEntrega(
  entregaId: number
): Promise<EntregaActiva> {

  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/entregas/${entregaId}/iniciar-devolucion`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    const data = await response.json();

    throw new Error(
      data.detail ??
        "No pudimos iniciar la devolución"
    );
  }

  return response.json();
}


// =========================
// DELIVERY - LLEGAR DEVOLUCIÓN AL COMERCIO
// =========================

export async function llegarDevolucionComercio(
  entregaId: number
): Promise<EntregaActiva> {

  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/entregas/${entregaId}/llegar-devolucion-comercio`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    const data = await response.json();

    throw new Error(
      data.detail ??
        "No pudimos registrar la llegada al comercio"
    );
  }

  return response.json();
}


// =========================
// DELIVERY - CÓDIGO DE DEVOLUCIÓN
// =========================

export async function obtenerCodigoDevolucion(
  entregaId: number
): Promise<{ codigo_devolucion: string }> {

  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/entregas/${entregaId}/codigo-devolucion`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    const data = await response.json();

    throw new Error(
      data.detail ??
        "No pudimos obtener el código de devolución"
    );
  }

  return response.json();
}


// =========================
// DELIVERY - CONFIRMAR DEVOLUCIÓN
// =========================

export async function confirmarDevolucionComercio(
  entregaId: number,
  codigo: string
): Promise<EntregaActiva> {

  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/entregas/${entregaId}/confirmar-devolucion`,
    {
      method: "PATCH",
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
    const data = await response.json();

    throw new Error(
      data.detail ??
        "No pudimos confirmar la devolución"
    );
  }

  return response.json();
}


// =========================
// DELIVERY - INSPECCIONAR DEVOLUCIÓN
// =========================

export async function inspeccionarDevolucionComercio(
  entregaId: number,
  resultado: "OK" | "PROBLEMA"
): Promise<EntregaActiva> {

  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/entregas/${entregaId}/inspeccionar-devolucion`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        resultado,
      }),
    }
  );

  if (!response.ok) {
    const data = await response.json();

    throw new Error(
      data.detail ??
        "No pudimos inspeccionar la devolución"
    );
  }

  return response.json();
}



// =========================
// DELIVERY - ESTADÍSTICAS REPARTIDOR
// =========================

export async function obtenerEstadisticasRepartidor():
  Promise<EstadisticasRepartidor> {

  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/repartidores/me/estadisticas`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );
if (!response.ok) {
  const data = await response.json();

  throw new Error(
    obtenerMensajeError(
      data,
      "No pudimos obtener tus estadísticas"
    )
  );
}

  return response.json();
}



// =========================
// DELIVERY - MIS GANANCIAS
// =========================

export async function obtenerMisGanancias():
  Promise<GananciaRepartidor[]> {

  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/entregas/mis-ganancias`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    const data = await response.json();

    throw new Error(
      data.detail ??
        "No pudimos obtener tus ganancias"
    );
  }

  return response.json();
}

// =========================
// CLIENTE - CALIFICAR REPARTIDOR
// =========================

export async function calificarRepartidor(
  entregaId: number,
  data: CalificacionRepartidorCreate
): Promise<CalificacionRepartidor> {

  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/calificaciones-repartidores/entregas/${entregaId}`,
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
      error.detail ??
        "No pudimos registrar la calificación"
    );
  }

  return response.json();
}


// =========================
// ADMIN - INCIDENCIAS DELIVERY
// =========================

export async function listarIncidenciasDelivery():
  Promise<IncidenciaEntrega[]> {

  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/entregas/admin/incidencias`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    const data = await response.json();

    throw new Error(
      data.detail ??
        "No pudimos obtener las incidencias"
    );
  }

  return response.json();
}


// =========================
// ADMIN - RESOLVER INCIDENCIA
// =========================

export async function resolverIncidenciaDelivery(
  incidenciaId: number,
  resolucion: string,
  nota: string
): Promise<IncidenciaEntrega> {

  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/entregas/admin/incidencias/${incidenciaId}/resolver`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        resolucion, nota,
      }),
    }
  );

  if (!response.ok) {
    const data = await response.json();

    throw new Error(
      data.detail ??
        "No pudimos resolver la incidencia"
    );
  }

  return response.json();
}


// =========================
// ADMIN - REGENERAR CÓDIGO DELIVERY
// =========================

export async function regenerarCodigoEntregaAdmin(
  entregaId: number, nota: string
): Promise<EntregaActiva> {

  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Tenés que iniciar sesión");
  }

  const response = await fetch(
    `${API_URL}/entregas/admin/entregas/${entregaId}/regenerar-codigo`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`, "Content-Type":"application/json",
      },
      body: JSON.stringify({resolucion:"REGENERAR_CODIGO", nota}),
    }
  );

  if (!response.ok) {
    const data = await response.json();

    throw new Error(
      data.detail ??
        "No pudimos regenerar el código"
    );
  }

  return response.json();
}



 // =========================
 // SUPER ADMIN - ANALYTICS
 // =========================

export async function resolverSinRepartidor(entregaId:number,opcion:"RETIRO"|"CANCELAR"):Promise<EntregaActiva>{
  const token=localStorage.getItem("access_token");
  if(!token)throw new Error("Iniciá sesión nuevamente.");
  const r=await fetch(`${API_URL}/entregas/${entregaId}/resolver-sin-repartidor`,{
    method:"PATCH",cache:"no-store",headers:{Authorization:`Bearer ${token}`,"Content-Type":"application/json"},body:JSON.stringify({opcion})
  });
  if(!r.ok){const data=await r.json().catch(()=>null);throw new Error(typeof data?.detail==="string"?data.detail:"No pudimos actualizar la entrega.");}
  return r.json();
}

export type AccionIncidencia = "REGENERAR_CODIGO" | "DEVOLUCION_OK" | "DEVOLUCION_CON_PERDIDA" | "CERRAR_SIN_ACCION" | "REABRIR_BLOQUEO";
export interface CasoDelivery extends IncidenciaEntrega {
  estado_entrega: string;
  pedido_id: number;
  repartidor_id: number | null;
  comercio: string;
  zona: string;
  acciones: AccionIncidencia[];
}
export interface CasosDelivery {
  total: number; pagina: number; limite: number; abiertos: number; cerrados: number; items: CasoDelivery[];
}
export async function listarCasosDelivery(estado: "ABIERTA" | "CERRADA" | "TODAS", pagina:number, entrega?:number, signal?:AbortSignal):Promise<CasosDelivery>{
  const query=new URLSearchParams({estado,pagina:String(pagina)});
  if(entrega)query.set("entrega_id",String(entrega));
  const token=localStorage.getItem("access_token");
  const r=await fetch(`${API_URL}/entregas/admin/casos?${query}`,{cache:"no-store",signal,headers:{Authorization:`Bearer ${token}`}});
  if(!r.ok)throw new Error(obtenerMensajeError(await r.json().catch(()=>null),"No pudimos cargar los casos"));
  return r.json();
}
