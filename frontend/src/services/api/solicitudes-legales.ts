import { API_URL } from "./client";

export type TipoSolicitud = "ACCESO" | "RECTIFICACION" | "SUPRESION" | "BAJA" | "ARREPENTIMIENTO" | "RECLAMO";
export type EstadoSolicitud = "RECIBIDA" | "EN_REVISION" | "CERRADA";
export interface SolicitudResumen {
  id: number;
  referencia: string;
  tipo: TipoSolicitud;
  estado: EstadoSolicitud;
  creado_en: string;
  actualizado_en: string;
}
export interface SolicitudDetalle extends SolicitudResumen {
  contacto: string;
  detalle: string;
}
export interface SolicitudRecepcion {
  referencia: string;
  estado: EstadoSolicitud;
  creado_en: string;
  piloto: true;
}

export async function pilotoLegalDisponible(signal?: AbortSignal): Promise<boolean> {
  const r = await fetch(`${API_URL}/legal/solicitudes/disponibilidad`, {signal, cache: "no-store"});
  if (!r.ok) return false;
  const data: unknown = await r.json();
  return typeof data === "object" && data !== null && "piloto" in data && data.piloto === true;
}

export async function enviarSolicitudLegal(datos: {tipo: TipoSolicitud; contacto: string; detalle: string}, signal?: AbortSignal): Promise<SolicitudRecepcion> {
  const r = await fetch(`${API_URL}/legal/solicitudes`, {
    method: "POST", cache: "no-store", signal,
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify(datos),
  });
  if (r.status === 404) throw new Error("El piloto ya no está habilitado.");
  if (r.status === 422) throw new Error("Revisá el correo ficticio y la descripción.");
  if (!r.ok) throw new Error("No se pudo confirmar el registro. No reenvíes automáticamente.");
  const data: SolicitudRecepcion = await r.json();
  if (data.piloto !== true || data.estado !== "RECIBIDA" || typeof data.referencia !== "string" || !/^[0-9a-f-]{36}$/i.test(data.referencia)) {
    throw new Error("No pudimos verificar el comprobante de prueba.");
  }
  return data;
}

async function admin<T>(ruta: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem("access_token");
  if (!token) throw new Error("Iniciá sesión nuevamente.");
  const r = await fetch(`${API_URL}/admin/plataforma/solicitudes-legales${ruta}`, {
    ...options, cache: "no-store", headers: {Authorization: `Bearer ${token}`, "Content-Type": "application/json"},
  });
  if (r.status === 401 || r.status === 403) throw new Error("No tenés acceso. Revisá tu sesión de Super Admin.");
  if (r.status === 404) throw new Error("El piloto o la solicitud no están disponibles.");
  if (r.status === 409) throw new Error("El estado cambió o la transición no está permitida. Volvé a consultar.");
  if (!r.ok) throw new Error("No se pudo completar la operación.");
  return r.json();
}

export function listarSolicitudesLegales(estado: EstadoSolicitud | "", antesDe: number | null, signal?: AbortSignal) {
  const params = new URLSearchParams({limite: "25"});
  if (estado) params.set("estado", estado);
  if (antesDe !== null) params.set("antes_de", String(antesDe));
  return admin<{items: SolicitudResumen[]; siguiente: number | null}>(`?${params}`, {signal});
}

export function obtenerSolicitudLegal(id: number, signal?: AbortSignal) {
  return admin<SolicitudDetalle>(`/${id}`, {signal});
}

export function cambiarSolicitudLegal(id: number, anterior: EstadoSolicitud, estado: EstadoSolicitud, signal?: AbortSignal) {
  return admin<SolicitudResumen>(`/${id}`, {
    method: "PATCH", signal, body: JSON.stringify({estado_anterior: anterior, estado}),
  });
}
