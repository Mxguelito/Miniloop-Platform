import { useEffect, useState } from "react";
import { Upload, Download, FileCheck, RefreshCw } from "lucide-react";
import { cargarEvidencia, descargarEvidencia, listarEvidencias, revisarEvidencia } from "../../services/api/payment-evidence";
import type { EvidenciaPago } from "../../services/api/payment-evidence";
import "../../styles/components/payment-evidence.css";

type Props = { consorcio: number; expensa: number; pagada: boolean; admin?: boolean; onApproved?: () => Promise<void> };

export default function PaymentEvidence({ consorcio, expensa, pagada, admin = false, onApproved }: Props) {
  const [items, setItems] = useState<EvidenciaPago[]>([]);
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [motivo, setMotivo] = useState("");
  const [rechazar, setRechazar] = useState(false);
  const [historial, setHistorial] = useState(false);
  useEffect(() => {
    let active = true;
    listarEvidencias(consorcio, expensa).then(data => {
      if (active) { setItems(data); setLoaded(true); }
    }).catch(err => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [consorcio, expensa]);
  const actual = items[0];
  const pendiente = actual?.estado === "EN_REVISION";
  async function run(action: () => Promise<void>) {
    setBusy(true); setError("");
    try { await action(); }
    catch (err) { setError(err instanceof Error ? err.message : "No pudimos completar la operación."); }
    finally { setBusy(false); }
  }
  async function refresh() {
    setItems(await listarEvidencias(consorcio, expensa)); setLoaded(true);
  }
  async function review(aprobar: boolean) {
    if (!actual) return;
    if (aprobar && !window.confirm("¿Confirmás que verificaste el ingreso del importe completo en la cuenta del consorcio?")) return;
    await run(async () => {
      const result = await revisarEvidencia(consorcio, expensa, actual.id, aprobar, motivo);
      setItems(old => old.map(item => item.id === result.id ? result : item));
      setRechazar(false); setMotivo("");
      if (aprobar) await onApproved?.();
    });
  }
  return <section className={`payment-evidence ${loaded && !actual && admin && !error ? "payment-evidence--empty" : ""}`}>
    <div className="payment-evidence__heading"><FileCheck size={18}/> <strong>Comprobante</strong>
      <button type="button" aria-label="Actualizar comprobantes" disabled={busy} onClick={() => void run(refresh)}><RefreshCw size={16}/></button>
    </div>
    {error && <p role="alert" className="payment-evidence__error">{error}</p>}
    {!loaded && !error && <p>Cargando comprobantes...</p>}
    {actual && <>
      <p className={`payment-evidence__status payment-evidence__status--${actual.estado.toLowerCase()}`}>{pendiente ? "En revisión" : actual.estado === "APROBADO" ? "Aprobado" : "Rechazado"}</p>
      {actual.motivo_rechazo && <p>Motivo: {actual.motivo_rechazo}</p>}
      <button className="payment-evidence__download" type="button" disabled={busy} onClick={() => void run(() => descargarEvidencia(consorcio, expensa, actual))}><Download size={15}/> Descargar</button>
    </>}
    {loaded && !admin && !pagada && !pendiente && <label className="payment-evidence__upload">
      <Upload size={17}/> {busy ? "Procesando..." : "Cargar comprobante"}
      <input type="file" aria-label="Cargar comprobante" accept=".pdf,.jpg,.jpeg,.png" disabled={busy} onChange={event => {
        const file = event.target.files?.[0]; event.target.value = "";
        if (!file) return;
        void run(async () => {
          if (file.size > 5 * 1024 * 1024) throw new Error("El archivo supera los 5 MB.");
          const result = await cargarEvidencia(consorcio, expensa, file);
          setItems(old => [result, ...old]);
        });
      }}/>
    </label>}
    {!admin && !pagada && <small>{pendiente ? "El administrador verificará tu transferencia." : "PDF, JPG o PNG · hasta 5 MB"}</small>}
    {admin && !pagada && pendiente && <div className="payment-evidence__actions">
      <button type="button" className="payment-evidence__approve" disabled={busy} onClick={() => void review(true)}>Aprobar pago</button>
      <button type="button" disabled={busy} onClick={() => setRechazar(!rechazar)}>Rechazar</button>
      {rechazar && <div className="payment-evidence__reason">
        <textarea aria-label="Motivo del rechazo" placeholder="Motivo del rechazo" maxLength={500} value={motivo} onChange={e => setMotivo(e.target.value)}/>
        <button type="button" disabled={busy || !motivo.trim()} onClick={() => void review(false)}>Confirmar rechazo</button>
      </div>}
    </div>}
    {items.length > 1 && <button type="button" onClick={() => setHistorial(!historial)}>{historial ? "Ocultar historial" : "Ver historial"}</button>}
    {historial && items.slice(1).map(item => <div key={item.id} className="payment-evidence__history">
      <small>{new Date(item.creado_en).toLocaleDateString("es-AR")} · {item.estado === "EN_REVISION" ? "En revisión" : item.estado === "APROBADO" ? "Aprobado" : "Rechazado"} {item.motivo_rechazo}</small>
      <button type="button" disabled={busy} onClick={() => void run(() => descargarEvidencia(consorcio, expensa, item))}><Download size={15}/> Archivo</button>
    </div>)}
    {loaded && admin && !actual && <small>Sin archivo adjunto</small>}
  </section>;
}
