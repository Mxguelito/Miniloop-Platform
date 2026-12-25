import { Clock, RefreshCw } from "lucide-react";
import { estadoSeguimiento, horaSeguimiento } from "../../utils/estadoSeguimiento";

export default function OrderSyncStatus({ fecha, activo, interrumpido, actualizando }: {
  fecha: Date;
  activo: boolean;
  interrumpido: boolean;
  actualizando: boolean;
}) {
  const estado = estadoSeguimiento(activo, interrumpido, actualizando);
  return (
    <div className="order-refresh-note" data-sync={estado.tono}>
      <span className="order-sync-label">
        {actualizando ? <RefreshCw size={14} aria-hidden="true"/> : <span className="order-sync-dot" aria-hidden="true"/>}
        <span>{estado.texto}</span>
      </span>
      <span className="order-sync-time" title="Hora de la última consulta exitosa">
        <Clock size={13} aria-hidden="true"/>
        <time dateTime={fecha.toISOString()} aria-label={`Última actualización: ${horaSeguimiento(fecha)}`}>{horaSeguimiento(fecha)}</time>
      </span>
    </div>
  );
}
