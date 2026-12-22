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
    {error && <p role="alert">{error}</p>}
  </section>;
}
