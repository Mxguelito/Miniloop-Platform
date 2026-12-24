import { useState } from "react";
import Button from "../ui/Button";
import { solicitarBeneficio, type CanjeCliente } from "../../services/api/canje-comunitario";
import type { PromocionVisible } from "../../services/api/promocion-comunitaria";

export default function BeneficioFidelidad({ consorcio, promocion }: { consorcio: number; promocion: PromocionVisible }) {
  const [canje, setCanje] = useState<CanjeCliente | null>(null);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);
  const minimo = promocion.minimo_pedidos;
  if (!minimo) return null;
  const pedidos = promocion.pedidos_entregados_propios ?? 0;
  const faltan = Math.max(0, minimo - pedidos);
  async function solicitar() {
    setCargando(true); setError(""); setCanje(null);
    try { setCanje(await solicitarBeneficio(consorcio, promocion.comercio_id, promocion.version)); }
    catch(e) { setError(e instanceof Error ? e.message : "No pudimos obtener el código."); }
    finally { setCargando(false); }
  }
  return <div className="fidelidad-progreso">
    <strong>Beneficio de fidelidad</strong>
    <span>{Math.min(pedidos,minimo)} de {minimo} pedidos entregados en este comercio</span>
    <progress aria-label="Progreso del beneficio" value={Math.min(pedidos,minimo)} max={minimo}/>
    {faltan > 0 ? <small>Te faltan {faltan} {faltan===1 ? "pedido entregado" : "pedidos entregados"}.</small> :
      <Button variant="secondary" type="button" disabled={cargando} onClick={()=>void solicitar()}>{cargando?"Consultando...":"Consultar mi código"}</Button>}
    {canje && (canje.canjeado ? <p role="status">Beneficio ya canjeado.</p> : <label>Compartilo solo con el comercio para canjearlo una vez.
      <input aria-label="Código de beneficio" readOnly value={canje.codigo} onFocus={e=>e.target.select()}/>
    </label>)}
    {error && <small role="alert">{error}</small>}
  </div>;
}
