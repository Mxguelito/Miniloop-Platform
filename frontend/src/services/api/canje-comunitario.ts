import { API_URL, obtenerMensajeError } from "./client";

async function post<T>(path: string, data: object): Promise<T> {
  const token = localStorage.getItem("access_token");
  if (!token) throw new Error("Iniciá sesión nuevamente.");
  const r = await fetch(`${API_URL}${path}`, {
    method: "POST", cache: "no-store",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!r.ok) throw new Error(obtenerMensajeError(await r.json().catch(()=>null), "No pudimos gestionar el beneficio."));
  return r.json();
}
export interface CanjeCliente { codigo: string; canjeado: boolean }
export interface CanjeComercio { titulo: string; canjeado: boolean }
export const solicitarBeneficio = (consorcio: number, comercio: number, version: number) =>
  post<CanjeCliente>(`/consorcios/${consorcio}/comercios/${comercio}/beneficio`, {version});
export const validarBeneficio = (comercio: number, codigo: string) =>
  post<CanjeComercio>(`/comercios/${comercio}/beneficio/validar`, {codigo});
export const canjearBeneficio = (comercio: number, codigo: string) =>
  post<CanjeComercio>(`/comercios/${comercio}/beneficio/canjear`, {codigo});
