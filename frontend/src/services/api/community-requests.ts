import { API_URL, obtenerMensajeError } from "./client";
export type CategoriaSolicitud = "MANTENIMIENTO" | "LIMPIEZA" | "SEGURIDAD" | "OTRO";
export type EstadoSolicitud = "PENDIENTE" | "EN_PROCESO" | "RESUELTA";
export interface SolicitudCreate { titulo: string; descripcion: string; categoria: CategoriaSolicitud }
export interface Solicitud extends SolicitudCreate { id: number; usuario_id: number; estado: EstadoSolicitud; respuesta: string | null; creado_en: string; actualizado_en: string }
async function request<T>(id: number, suffix = "", method = "GET", body?: unknown): Promise<T> {
  const token = localStorage.getItem("access_token");
  if (!token) throw new Error("Tenés que iniciar sesión");
  const response = await fetch(`${API_URL}/consorcios/${id}/solicitudes${suffix}`, { method, cache: "no-store", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  if (!response.ok) throw new Error(obtenerMensajeError(await response.json().catch(() => null), "No pudimos gestionar la solicitud."));
  return response.json();
}
export const listarSolicitudes = (id: number) => request<Solicitud[]>(id);
export const crearSolicitud = (id: number, data: SolicitudCreate) => request<Solicitud>(id, "", "POST", data);
export const actualizarSolicitud = (id: number, solicitud: number, estado: EstadoSolicitud, respuesta: string) => request<Solicitud>(id, `/${solicitud}`, "PATCH", { estado, respuesta });
