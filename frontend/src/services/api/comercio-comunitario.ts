import { API_URL, obtenerMensajeError } from "./client";
import type { PromocionVisible } from "./promocion-comunitaria";
import type { Comercio } from "./commerce";

export interface ZonaComercial { id: number; nombre: string; estado: string }
export interface ComercioComunitario {
  es_administrador: boolean;
  zona: ZonaComercial | null;
  zonas_disponibles: ZonaComercial[];
  comercios: Comercio[];
  promociones: PromocionVisible[];
}

async function consultar(id: number, signal?: AbortSignal, cambio?: { zona_id: number | null }): Promise<ComercioComunitario> {
  const token = localStorage.getItem("access_token");
  if (!token) throw new Error("Iniciá sesión nuevamente.");
  const response = await fetch(`${API_URL}/consorcios/${id}/comercios${cambio ? "/zona" : ""}`, {
    signal, cache: "no-store", method: cambio ? "PUT" : "GET",
    headers: { Authorization: `Bearer ${token}`, ...(cambio ? { "Content-Type": "application/json" } : {}) },
    ...(cambio ? { body: JSON.stringify(cambio) } : {}),
  });
  if (!response.ok) throw new Error(obtenerMensajeError(await response.json().catch(() => null), "No pudimos consultar los comercios de la comunidad."));
  return response.json();
}

export const listarComerciosComunitarios = (id: number, signal: AbortSignal) => consultar(id, signal);
export const configurarZonaComercial = (id: number, zona_id: number | null) => consultar(id, undefined, { zona_id });
