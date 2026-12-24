import { API_URL, obtenerMensajeError } from "./client";

export interface PromocionVisible {
  comercio_id: number;
  titulo: string;
  condiciones: string;
  desde: string;
  hasta: string;
  minimo_pedidos: number;
  version: number;
  pedidos_entregados_propios?: number | null;
}
export interface PromocionComunitaria extends PromocionVisible { publicada: boolean }
export type PromocionCreate = Omit<PromocionVisible, "comercio_id" | "version" | "pedidos_entregados_propios">;

async function consultar(id: number, method: "GET" | "PUT" | "PATCH", data?: PromocionCreate, signal?: AbortSignal): Promise<PromocionComunitaria | null> {
  const token = localStorage.getItem("access_token");
  if (!token) throw new Error("Iniciá sesión nuevamente.");
  const r = await fetch(`${API_URL}/comercios/${id}/promocion-comunitaria${method === "PATCH" ? "/pausar" : ""}`, {
    method, signal, cache: "no-store",
    headers: { Authorization: `Bearer ${token}`, ...(data ? { "Content-Type": "application/json" } : {}) },
    ...(data ? { body: JSON.stringify(data) } : {}),
  });
  if (!r.ok) throw new Error(obtenerMensajeError(await r.json().catch(() => null), "No pudimos gestionar la promoción."));
  return r.json();
}

export const obtenerPromocion = (id: number, signal: AbortSignal) => consultar(id, "GET", undefined, signal);
export const publicarPromocion = (id: number, data: PromocionCreate) => consultar(id, "PUT", data);
export const pausarPromocion = (id: number) => consultar(id, "PATCH");
