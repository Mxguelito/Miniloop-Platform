import { API_URL } from "./client";
import { documentoPilotoValido, reciboCoincide } from "../../utils/contratoPiloto";

export interface DocumentoPiloto {
  version: string;
  titulo: string;
  texto: string;
  sha256: string;
}
export interface ReciboPiloto extends DocumentoPiloto {
  referencia: string;
  consorcio_id: number;
  usuario_id: number;
  creado_en: string;
  piloto: true;
}
export interface EstadoContratoPiloto {
  piloto: true;
  documento: DocumentoPiloto;
  aceptacion: ReciboPiloto | null;
}

async function consultar(consorcioId: number, signal: AbortSignal, params?: DocumentoPiloto) {
  const token = localStorage.getItem("access_token");
  if (!token) return null;
  const respuesta = await fetch(`${API_URL}/consorcios/${consorcioId}/contrato-piloto`, {
    method: params ? "POST" : "GET",
    signal, cache: "no-store",
    headers: {Authorization: `Bearer ${token}`, "Content-Type": "application/json"},
    ...(params ? {body: JSON.stringify({version: params.version, sha256: params.sha256, acepto_simulacion: true})} : {}),
  });
  if (respuesta.status === 404 && !params) return null;
  if (respuesta.status === 403 && !params) return null;
  if (respuesta.status === 409) throw new Error("La versión cambió o el registro no pudo verificarse. Volvé a consultar.");
  if (!respuesta.ok) throw new Error("No pudimos confirmar la operación de prueba.");
  return respuesta.json();
}

export async function obtenerContratoPiloto(id: number, signal: AbortSignal): Promise<EstadoContratoPiloto | null> {
  const r = await consultar(id, signal);
  if (r === null) return null;
  if (r.piloto !== true || !documentoPilotoValido(r.documento)) {
    throw new Error("El documento de prueba no es válido.");
  }
  if (r.aceptacion !== null && !reciboCoincide(r.aceptacion, id, r.documento)) {
    throw new Error("El registro de aceptación no coincide con el documento.");
  }
  return r;
}

export async function confirmarContratoPiloto(id: number, doc: DocumentoPiloto, signal: AbortSignal): Promise<ReciboPiloto> {
  const r = await consultar(id, signal, doc);
  if (!reciboCoincide(r, id, doc)) {
    throw new Error("El comprobante no coincide con el documento de prueba.");
  }
  return r;
}
