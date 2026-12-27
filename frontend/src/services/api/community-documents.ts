import { API_URL, obtenerMensajeError } from "./client";
export type CategoriaDocumento = "REGLAMENTO" | "ACTA" | "CIRCULAR" | "OTRO";
export interface Documento { id: number; titulo: string; categoria: CategoriaDocumento; creado_en: string }
async function request(id: number, suffix = "", method = "GET", body?: FormData, signal?: AbortSignal) {
  const token = localStorage.getItem("access_token");
  if (!token) throw new Error("Tenés que iniciar sesión");
  const response = await fetch(`${API_URL}/consorcios/${id}/documentos${suffix}`, { method, body, signal, cache: "no-store", headers: { Authorization: `Bearer ${token}` } });
  if (!response.ok) throw new Error(obtenerMensajeError(await response.json().catch(() => null), "No pudimos gestionar el documento."));
  return response;
}
export async function listarDocumentos(id: number): Promise<Documento[]> { return (await request(id)).json(); }
export async function publicarDocumento(id: number, titulo: string, categoria: CategoriaDocumento, archivo: File): Promise<Documento> {
  const data = new FormData(); data.append("titulo", titulo); data.append("categoria", categoria); data.append("archivo", archivo);
  return (await request(id, "", "POST", data)).json();
}
export async function eliminarDocumento(id: number, documento: number): Promise<void> { await request(id, `/${documento}`, "DELETE"); }
export async function descargarDocumento(id: number, documento: number): Promise<void> {
  const blob = await (await request(id, `/${documento}/archivo`)).blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = `documento-${documento}.pdf`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export interface EventoDocumento {
  id: number; documento_id: number; actor_id: number; accion: "PUBLICADO" | "ELIMINADO"; creado_en: string;
}
export interface HistorialDocumentos { items: EventoDocumento[]; siguiente: number | null }
export async function listarHistorialDocumentos(id: number, antes: number | null, signal: AbortSignal): Promise<HistorialDocumentos> {
  return (await request(id, antes === null ? "/historial" : `/historial?antes=${antes}`, "GET", undefined, signal)).json();
}
