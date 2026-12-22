import { API_URL, obtenerMensajeError } from "./client";

export interface EvidenciaPago {
  id: number;
  estado: string;
  creado_en: string;
  motivo_rechazo: string | null;
  tipo_archivo: string;
}

async function request(consorcio: number, expensa: number, suffix = "", init: RequestInit = {}) {
  const token = localStorage.getItem("access_token");
  if (!token) throw new Error("Tenés que iniciar sesión");
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(`${API_URL}/consorcios/${consorcio}/expensas/${expensa}/evidencias${suffix}`, {
    ...init, headers, cache: "no-store",
  });
  if (!response.ok) throw new Error(obtenerMensajeError(await response.json().catch(() => null), "No pudimos gestionar el comprobante."));
  return response;
}

export async function listarEvidencias(c: number, e: number): Promise<EvidenciaPago[]> {
  return (await request(c, e)).json();
}

export async function cargarEvidencia(c: number, e: number, archivo: File): Promise<EvidenciaPago> {
  const body = new FormData();
  body.append("archivo", archivo);
  return (await request(c, e, "", { method: "POST", body })).json();
}

export async function revisarEvidencia(c: number, e: number, id: number, aprobar: boolean, motivo?: string): Promise<EvidenciaPago> {
  return (await request(c, e, `/${id}/revision`, {
    method: "PATCH", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ aprobar, motivo }),
  })).json();
}

export async function descargarEvidencia(c: number, e: number, evidencia: EvidenciaPago) {
  const response = await request(c, e, `/${evidencia.id}/archivo`);
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = `transferencia-${evidencia.id}.${evidencia.tipo_archivo === "application/pdf" ? "pdf" : "jpg"}`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
