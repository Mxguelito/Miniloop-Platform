import { useEffect, useState } from "react";
import { Download, LockKeyhole } from "lucide-react";
import { obtenerConsorcio } from "../../services/api";
import { API_URL, obtenerMensajeError } from "../../services/api/client";
import "../../styles/components/liquidation-closure.css";

export default function LiquidationClosure({ consorcioId, liquidacionId, estado, mes, anio, onClosed }: {
  consorcioId: number; liquidacionId: number; estado: string; mes: number; anio: number; onClosed: () => void;
}) {
  const [admin, setAdmin] = useState(false);
  const [observaciones, setObservaciones] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    setAdmin(false);
    obtenerConsorcio(consorcioId).then(c => { if (active) setAdmin(c.rol === "ADMINISTRADOR"); })
      .catch(() => { if (active) setError("No pudimos verificar tus permisos."); });
    return () => { active = false; };
  }, [consorcioId]);
  const cerrado = estado === "CERRADA";
  const [notas, setNotas] = useState<{numero: number; texto: string; fecha: string}[]>([]);
  const [nota, setNota] = useState("");
  const notasUrl = `${API_URL}/consorcios/${consorcioId}/liquidaciones/${liquidacionId}/aclaraciones`;
  useEffect(() => {
    if (!cerrado) return;
    let active = true;
    fetch(notasUrl, {cache: "no-store", headers: {Authorization: `Bearer ${localStorage.getItem("access_token")}`}})
      .then(async r => {if (!r.ok) throw new Error("No pudimos cargar las aclaraciones."); return r.json();})
      .then(data => {if (active) setNotas(data);})
      .catch(e => {if (active) setError(e.message);});
    return () => {active = false;};
  }, [cerrado, notasUrl]);
  async function agregarNota() {
    if (busy || !nota.trim() || !window.confirm("¿Publicar esta aclaración permanente?")) return;
    setBusy(true); setError("");
    try {
      const r = await fetch(notasUrl, {method: "POST", cache: "no-store", headers: {Authorization: `Bearer ${localStorage.getItem("access_token")}`, "Content-Type": "application/json"}, body: JSON.stringify({texto: nota.trim()})});
      const data = await r.json();
      if (!r.ok) throw new Error(obtenerMensajeError(data, "No se pudo publicar."));
      setNotas(prev => [...prev, data]); setNota("");
    } catch (e) {setError(e instanceof Error ? e.message : "Error inesperado.");}
    finally {setBusy(false);}
  }
  const [archivos, setArchivos] = useState<{id: number; origen: string; origen_id: number}[]>([]);
  const [archivosError, setArchivosError] = useState("");
  const [archivosLoading, setArchivosLoading] = useState(true);
  const archivosUrl = notasUrl.replace(/aclaraciones$/, "archivos");
  useEffect(() => {
    if (!cerrado) return;
    let active = true;
    setArchivosLoading(true);
    fetch(archivosUrl, {cache: "no-store", headers: {Authorization: `Bearer ${localStorage.getItem("access_token")}`}})
      .then(async r => {if (!r.ok) throw new Error("No pudimos cargar los respaldos."); return r.json();})
      .then(data => {if (active) setArchivos(data);})
      .catch(e => {if (active) setArchivosError(e.message);})
      .finally(() => {if (active) setArchivosLoading(false);});
    return () => {active = false;};
  }, [cerrado, archivosUrl]);
  async function descargarArchivo(archivoId: number) {
    if (busy) return;
    setBusy(true); setArchivosError("");
    try {
      const r = await fetch(`${archivosUrl}/${archivoId}`, {cache: "no-store", headers: {Authorization: `Bearer ${localStorage.getItem("access_token")}`}});
      if (!r.ok) throw new Error("No se pudo descargar el respaldo.");
      const nombre = r.headers.get("Content-Disposition")?.match(/filename="([^"]+)"/)?.[1];
      const blob = await r.blob();
      const bytes = new Uint8Array(await blob.slice(0, 8).arrayBuffer());
      const ext = bytes[0] === 37 && bytes[1] === 80 ? "pdf" : bytes[0] === 255 && bytes[1] === 216 ? "jpg" : bytes[0] === 137 && bytes[1] === 80 ? "png" : "bin";
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a"); a.href = url; a.download = nombre || `respaldo-${archivoId}.${ext}`;
      document.body.appendChild(a); a.click(); a.remove(); window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch(e) {setArchivosError(e instanceof Error ? e.message : "Error inesperado.");}
    finally {setBusy(false);}
  }
  const terminado = new Date() >= new Date(anio, mes, 1);
  async function ejecutar(descarga: boolean) {
    if (busy) return;
    if (!descarga && !window.confirm("¿Cerrar definitivamente este período? Se conservará una copia histórica.")) return;
    setBusy(true); setError("");
    try {
      const token = localStorage.getItem("access_token");
      if (!token) throw new Error("Tenés que iniciar sesión.");
      const response = await fetch(`${API_URL}/consorcios/${consorcioId}/liquidaciones/${liquidacionId}/${descarga ? "pdf" : "cierre"}`, {
        method: descarga ? "GET" : "POST", cache: "no-store",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        ...(descarga ? {} : { body: JSON.stringify({ observaciones }) }),
      });
      if (!response.ok) throw new Error(obtenerMensajeError(await response.json().catch(() => null), "No se pudo completar la operación."));
      if (descarga) {
        const url = URL.createObjectURL(await response.blob());
        const a = document.createElement("a");
        a.href = url; a.download = `MiniLoop-Liquidacion-${anio}-${String(mes).padStart(2, "0")}.pdf`;
        document.body.appendChild(a); a.click(); a.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      } else onClosed();
    } catch (e) { setError(e instanceof Error ? e.message : "Error inesperado."); }
    finally { setBusy(false); }
  }
  return <section className="liquidation-closure">
    <div className="liquidation-closure__heading"><LockKeyhole size={24}/><div>
      <h2>Rendición de cuentas integral</h2>
      <p>{cerrado ? "Registro histórico cerrado. Descargá la información conservada al cierre." : "Conservá los ingresos, egresos, expensas y deudas de este período."}</p>
    </div></div>
    {cerrado ? <button disabled={busy} onClick={() => void ejecutar(true)}><Download size={18}/>{busy ? "Preparando PDF..." : "Descargar liquidación integral"}</button>
      : admin ? <><label htmlFor="closure-notes">Observaciones administrativas</label>
        <textarea id="closure-notes" maxLength={3000} value={observaciones} onChange={e => setObservaciones(e.target.value)} disabled={busy || !terminado} placeholder="Explicaciones del período (opcional)"/>
        <button disabled={busy || !terminado} onClick={() => void ejecutar(false)}><LockKeyhole size={18}/>{busy ? "Guardando cierre..." : "Cerrar período"}</button>
        {!terminado && <p>El cierre estará disponible cuando termine el mes.</p>}</> : <p>La administración todavía no cerró este período.</p>}
    {cerrado && <div className="liquidation-closure__notes">
      <h3>Documentación respaldatoria</h3>
      <p>Copias conservadas al cerrar el período, según tus permisos.</p>
      {archivosLoading ? <p>Cargando respaldos...</p> : !archivosError && archivos.length === 0 && <p>No hay archivos archivados.</p>}
      {archivos.map(a => <article key={a.id}><strong>Comprobante de {a.origen === "GASTO" ? "gasto" : "expensa"} N.º {a.origen_id}</strong><button disabled={busy} onClick={() => void descargarArchivo(a.id)}><Download size={16}/> Descargar respaldo</button></article>)}
      {archivosError && <p role="alert">{archivosError}</p>}
    </div>}
    {cerrado && <div className="liquidation-closure__notes">
      <h3>Aclaraciones posteriores al cierre</h3>
      <p>Estas notas no modifican los importes históricos.</p>
      {notas.length === 0 && <p>Sin aclaraciones registradas.</p>}
      {notas.map(n => <article key={n.numero}><strong>Aclaración N.º {n.numero}</strong><small>{new Date(n.fecha).toLocaleString("es-AR")}</small><p>{n.texto}</p></article>)}
      {admin && <><label htmlFor="closure-clarification">Nueva aclaración</label><textarea id="closure-clarification" value={nota} maxLength={3000} onChange={e => setNota(e.target.value)} disabled={busy}/><button disabled={busy || !nota.trim()} onClick={() => void agregarNota()}>Publicar aclaración</button></>}
    </div>}
    {error && <p role="alert">{error}</p>}
  </section>;
}
