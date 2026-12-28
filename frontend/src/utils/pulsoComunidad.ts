import type { ResumenEconomico, RecaudacionMensual } from "../services/api/economic-summary";

// Los importes llegan como decimales del servidor. Un dato ausente no es cero.
export function importePulso(valor: unknown): number | null {
  if (typeof valor !== "string" && typeof valor !== "number") return null;
  if (!/^-?\d+(\.\d{1,2})?$/.test(String(valor))) return null;
  const n = Number(valor);
  return Number.isFinite(n) && Math.abs(n) <= Number.MAX_SAFE_INTEGER / 100 ? n : null;
}

export function formatoPulso(valor: number) {
  return new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" }).format(valor);
}

export function movimientosPulso(resumen: ResumenEconomico | null) {
  if (!resumen) return null;
  const ingresos = importePulso(resumen.total_ingresos);
  const gastos = importePulso(resumen.total_gastos);
  const saldo = importePulso(resumen.saldo);
  if (ingresos === null || gastos === null || saldo === null || ingresos < 0 || gastos < 0) return null;
  const maximo = Math.max(ingresos, gastos);
  return {
    ingresos, gastos, saldo,
    ingresoBarra: maximo > 0 ? ingresos / maximo * 100 : 0,
    gastoBarra: maximo > 0 ? gastos / maximo * 100 : 0,
    sinMovimientos: maximo === 0 && saldo === 0,
  };
}

export function recaudacionPulso(recaudacion: RecaudacionMensual | null) {
  if (!recaudacion) return null;
  const liquidado = importePulso(recaudacion.total_liquidado);
  const recaudado = importePulso(recaudacion.total_recaudado);
  const pendiente = importePulso(recaudacion.total_pendiente);
  const porcentaje = importePulso(recaudacion.porcentaje_recaudado);
  if (liquidado === null || recaudado === null || pendiente === null || porcentaje === null ||
      liquidado < 0 || recaudado < 0 || porcentaje < 0 ||
      !Number.isInteger(recaudacion.mes) || recaudacion.mes < 1 || recaudacion.mes > 12 ||
      !Number.isInteger(recaudacion.anio) || recaudacion.anio < 1 || recaudacion.anio > 9999) return null;
  return {
    liquidado, recaudado, pendiente, porcentaje,
    tieneMeta: liquidado > 0,
    arco: liquidado > 0 ? Math.min(100, porcentaje) : 0,
    periodo: new Intl.DateTimeFormat("es-AR", {month:"long"}).format(new Date(2000, recaudacion.mes - 1, 15)) + " " + recaudacion.anio,
  };
}
